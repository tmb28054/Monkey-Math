import { DatabaseSync } from 'node:sqlite';

import { generateQuestion, seededRng } from '../src/engine';
import { Db, SqlValue } from '../src/store/db';
import { BACKGROUND_END_MS, ActivityTimer, MAX_GAP_MS, SessionManager } from '../src/store/session';
import { Store, StoreError } from '../src/store/store';
import { Api, Backoff, BATCH_SIZE, UploadBody, syncOnce } from '../src/sync/sync';

/** A real SQLite database (in memory) behind the app's Db interface. */
function memoryDb(): Db {
  const sqlite = new DatabaseSync(':memory:');
  let depth = 0;
  return {
    async exec(sql: string) {
      sqlite.exec(sql);
    },
    async run(sql: string, params: SqlValue[] = []) {
      sqlite.prepare(sql).run(...params);
    },
    async all<T>(sql: string, params: SqlValue[] = []) {
      return sqlite.prepare(sql).all(...params) as unknown as T[];
    },
    async transaction<T>(fn: () => Promise<T>) {
      if (depth > 0) {
        return fn();
      }
      depth += 1;
      sqlite.exec('BEGIN');
      try {
        const result = await fn();
        sqlite.exec('COMMIT');
        return result;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      } finally {
        depth -= 1;
      }
    },
  };
}

interface Harness {
  store: Store;
  db: Db;
  time: { now: number };
  sessions: SessionManager;
}

async function harness(): Promise<Harness> {
  const db = memoryDb();
  const time = { now: 1_800_000_000_000 };
  let n = 0;
  const newId = () => `id-${++n}`;
  const store = new Store(db, () => time.now, newId);
  await store.init();
  return { store, db, time, sessions: new SessionManager(store, newId) };
}

async function answerCorrect(h: Harness, profileId: string, level: number, times: number) {
  const q = generateQuestion(level, seededRng(level));
  let last = { correctCount: 0, completedNow: false };
  for (let i = 0; i < times; i += 1) {
    h.time.now += 1000;
    last = await h.store.recordAnswer(profileId, 'sess', q, true, 1500);
  }
  return last;
}

describe('profiles', () => {
  it('creates, lists and hides profiles', async () => {
    const h = await harness();
    const a = await h.store.createProfile('  Bobo ', 'monkey-1');
    await h.store.createProfile('Zuri', 'monkey-2');
    expect((await h.store.listProfiles()).map((p) => p.nickname)).toEqual(['Bobo', 'Zuri']);
    await h.store.deleteProfile(a.id);
    expect((await h.store.listProfiles()).map((p) => p.nickname)).toEqual(['Zuri']);
    expect((await h.store.profileForUpload(a.id))?.nickname).toBe('Bobo');
  });

  it('rejects empty, long, and duplicate names', async () => {
    const h = await harness();
    await h.store.createProfile('Bobo', 'm');
    await expect(h.store.createProfile('   ', 'm')).rejects.toBeInstanceOf(StoreError);
    await expect(h.store.createProfile('x'.repeat(21), 'm')).rejects.toBeInstanceOf(StoreError);
    await expect(h.store.createProfile('bobo', 'm')).rejects.toThrow('already used');
  });

  it('allows a name again after the old profile is hidden', async () => {
    const h = await harness();
    const a = await h.store.createProfile('Bobo', 'm');
    await h.store.deleteProfile(a.id);
    await expect(h.store.createProfile('Bobo', 'm')).resolves.toBeDefined();
  });

  it('keeps one install id', async () => {
    const h = await harness();
    expect(await h.store.installId()).toBe(await h.store.installId());
  });
});

describe('level progress', () => {
  it('starts with level 1 unlocked', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const states = await h.store.levelStates(p.id);
    expect(states).toHaveLength(17);
    expect(Store.unlockedLevel(states)).toBe(1);
  });

  it('completes a level at 11 correct answers and unlocks the next', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    expect((await answerCorrect(h, p.id, 1, 10)).completedNow).toBe(false);
    const eleventh = await answerCorrect(h, p.id, 1, 1);
    expect(eleventh).toEqual({ correctCount: 11, completedNow: true });
    expect(Store.unlockedLevel(await h.store.levelStates(p.id))).toBe(2);
    expect((await answerCorrect(h, p.id, 1, 1)).completedNow).toBe(false);
    const events = (await h.store.pendingEvents(100)).map((e) => e.payload.type);
    expect(events.filter((t) => t === 'level_complete')).toHaveLength(1);
  });

  it('wrong answers do not reset or advance the count', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const q = generateQuestion(1, seededRng(2));
    await h.store.recordAnswer(p.id, 's', q, true, 100);
    const wrong = await h.store.recordAnswer(p.id, 's', q, false, 100);
    expect(wrong.correctCount).toBe(1);
    const [level1] = await h.store.levelStates(p.id);
    expect(level1).toMatchObject({ correctCount: 1, answers: 2, completed: false });
  });

  it('keeps progress per profile', async () => {
    const h = await harness();
    const a = await h.store.createProfile('A', 'm');
    const b = await h.store.createProfile('B', 'm');
    await answerCorrect(h, a.id, 1, 11);
    expect(Store.unlockedLevel(await h.store.levelStates(a.id))).toBe(2);
    expect(Store.unlockedLevel(await h.store.levelStates(b.id))).toBe(1);
  });

  it('caps the unlocked level at 17', () => {
    const states = Array.from({ length: 17 }, (_, i) => ({
      level: i + 1,
      correctCount: 11,
      answers: 11,
      completed: true,
    }));
    expect(Store.unlockedLevel(states)).toBe(17);
  });

  it('stops unlocking at the first incomplete level', () => {
    const states = Array.from({ length: 17 }, (_, i) => ({
      level: i + 1,
      correctCount: 0,
      answers: 0,
      completed: i === 0 || i === 2,
    }));
    expect(Store.unlockedLevel(states)).toBe(2);
  });

  it('queues answer events that match the API format', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const q = generateQuestion(4, seededRng(9));
    await h.store.recordAnswer(p.id, 'sess-1', q, false, 4321.7);
    const [event] = await h.store.pendingEvents(10);
    expect(event?.payload).toMatchObject({
      type: 'answer',
      sessionId: 'sess-1',
      level: 4,
      key: q.key,
      correct: false,
      ms: 4322,
    });
    expect(event?.payload.eventId).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
    expect(typeof event?.payload.ts).toBe('number');
  });

  it('does not store a half-written answer when the transaction fails', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const q = generateQuestion(1, seededRng(2));
    const realRun = h.db.run.bind(h.db);
    let calls = 0;
    h.db.run = async (sql: string, params?: SqlValue[]) => {
      calls += 1;
      if (calls === 2) {
        throw new Error('disk full');
      }
      return realRun(sql, params);
    };
    await expect(h.store.recordAnswer(p.id, 's', q, true, 10)).rejects.toThrow('disk full');
    expect((await h.store.levelStates(p.id))[0]?.answers).toBe(0);
    expect(await h.store.pendingCount()).toBe(0);
  });
});

describe('activity timer', () => {
  it('adds gaps and caps long idle periods', () => {
    const t = new ActivityTimer(0);
    t.touch(10_000);
    t.touch(20_000);
    expect(t.activeMs).toBe(20_000);
    t.touch(20_000 + 10 * 60_000);
    expect(t.activeMs).toBe(20_000 + MAX_GAP_MS);
  });

  it('ignores time going backwards', () => {
    const t = new ActivityTimer(5_000);
    t.touch(1_000);
    expect(t.activeMs).toBe(0);
    expect(t.lastActivity).toBe(5_000);
  });
});

describe('sessions', () => {
  it('writes start and end events with active seconds', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const t0 = h.time.now;
    const sid = await h.sessions.start(p.id, t0);
    await h.sessions.touch(t0 + 30_000);
    await h.sessions.touch(t0 + 60_000);
    await h.sessions.end();
    const events = (await h.store.pendingEvents(100)).map((e) => e.payload);
    expect(events[0]).toMatchObject({ type: 'session_start', sessionId: sid, ts: t0 });
    expect(events[1]).toMatchObject({
      type: 'session_end',
      sessionId: sid,
      ts: t0 + 60_000,
      activeSeconds: 60,
    });
    expect(h.sessions.sessionId).toBeNull();
    expect(await h.store.getKv('open_session')).toBeNull();
  });

  it('starting a new session closes the old one', async () => {
    const h = await harness();
    const a = await h.store.createProfile('A', 'm');
    const b = await h.store.createProfile('B', 'm');
    await h.sessions.start(a.id, h.time.now);
    await h.sessions.start(b.id, h.time.now + 1000);
    const types = (await h.store.pendingEvents(100)).map((e) => e.payload.type);
    expect(types).toEqual(['session_start', 'session_end', 'session_start']);
  });

  it('ending with no session does nothing', async () => {
    const h = await harness();
    await h.sessions.end();
    expect(await h.store.pendingCount()).toBe(0);
  });

  it('ends the session after more than 60 seconds in the background', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const t0 = h.time.now;
    await h.sessions.start(p.id, t0);
    await h.sessions.onBackground(t0 + 20_000);
    expect(await h.sessions.onForeground(t0 + 20_000 + BACKGROUND_END_MS + 1)).toBe(true);
    const end = (await h.store.pendingEvents(100)).map((e) => e.payload).find((e) => e.type === 'session_end');
    expect(end).toMatchObject({ activeSeconds: 20, ts: t0 + 20_000 });
    expect(h.sessions.sessionId).toBeNull();
  });

  it('keeps the session after a short trip to the background and skips the away time', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const t0 = h.time.now;
    await h.sessions.start(p.id, t0);
    await h.sessions.onBackground(t0 + 10_000);
    expect(await h.sessions.onForeground(t0 + 40_000)).toBe(false);
    await h.sessions.touch(t0 + 45_000);
    await h.sessions.end();
    const end = (await h.store.pendingEvents(100)).map((e) => e.payload).find((e) => e.type === 'session_end');
    expect(end?.activeSeconds).toBe(15);
  });

  it('recovers a session left open by a killed app', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const t0 = h.time.now;
    const sid = await h.sessions.start(p.id, t0);
    await h.sessions.touch(t0 + 45_000);
    await h.sessions.onBackground(t0 + 45_000); // forces a write of the open record
    const fresh = new SessionManager(h.store, () => 'new');
    await fresh.recoverDangling();
    const end = (await h.store.pendingEvents(100)).map((e) => e.payload).filter((e) => e.type === 'session_end');
    expect(end).toHaveLength(1);
    expect(end[0]).toMatchObject({ sessionId: sid, activeSeconds: 45, ts: t0 + 45_000 });
    await fresh.recoverDangling();
    expect((await h.store.pendingEvents(100)).filter((e) => e.payload.type === 'session_end')).toHaveLength(1);
  });

  it('survives a damaged open-session record', async () => {
    const h = await harness();
    await h.store.setKv('open_session', '{not json');
    await h.sessions.recoverDangling();
    expect(await h.store.getKv('open_session')).toBeNull();
  });
});

describe('sync', () => {
  function fakeApi(responses: Array<number | Error>): { api: Api; bodies: UploadBody[] } {
    const bodies: UploadBody[] = [];
    let i = 0;
    return {
      bodies,
      api: {
        async postEvents(body) {
          bodies.push(body);
          const next = responses[Math.min(i, responses.length - 1)] as number | Error;
          i += 1;
          if (next instanceof Error) {
            throw next;
          }
          return { status: next };
        },
      },
    };
  }

  async function withEvents(count: number, profiles = 1) {
    const h = await harness();
    const ids: string[] = [];
    for (let p = 0; p < profiles; p += 1) {
      ids.push((await h.store.createProfile(`Kid${p}`, 'm')).id);
    }
    const q = generateQuestion(1, seededRng(1));
    for (let i = 0; i < count; i += 1) {
      await h.store.recordAnswer(ids[i % profiles] as string, 's', q, false, 100);
    }
    return { h, ids };
  }

  it('is disabled without an API', async () => {
    const { h } = await withEvents(2);
    expect((await syncOnce(h.store, null)).status).toBe('disabled');
    expect(await h.store.pendingCount()).toBe(2);
  });

  it('uploads and marks events sent', async () => {
    const { h } = await withEvents(3);
    const { api, bodies } = fakeApi([200]);
    const result = await syncOnce(h.store, api);
    expect(result).toEqual({ status: 'ok', sent: 3, dropped: 0 });
    expect(await h.store.pendingCount()).toBe(0);
    expect(bodies).toHaveLength(1);
    expect(bodies[0]?.profile.nickname).toBe('Kid0');
    expect(bodies[0]?.installId).toBe(await h.store.installId());
    expect(bodies[0]?.events).toHaveLength(3);
  });

  it('sends one request per profile', async () => {
    const { h } = await withEvents(4, 2);
    const { api, bodies } = fakeApi([200]);
    await syncOnce(h.store, api);
    expect(bodies.map((b) => b.profile.nickname)).toEqual(['Kid0', 'Kid1']);
    expect(bodies.every((b) => b.events.length === 2)).toBe(true);
  });

  it('splits large queues into batches of 100', async () => {
    const { h } = await withEvents(BATCH_SIZE + 20);
    const { api, bodies } = fakeApi([200]);
    const result = await syncOnce(h.store, api);
    expect(result.sent).toBe(BATCH_SIZE + 20);
    expect(bodies.map((b) => b.events.length)).toEqual([BATCH_SIZE, 20]);
  });

  it('keeps events when offline, then sends them later', async () => {
    const { h } = await withEvents(3);
    const offline = fakeApi([new Error('Network request failed')]);
    expect((await syncOnce(h.store, offline.api)).status).toBe('retry');
    expect(await h.store.pendingCount()).toBe(3);
    const online = fakeApi([200]);
    expect((await syncOnce(h.store, online.api)).sent).toBe(3);
  });

  it.each([429, 500, 502, 503])('retries on %i', async (status) => {
    const { h } = await withEvents(2);
    const result = await syncOnce(h.store, fakeApi([status]).api);
    expect(result.status).toBe('retry');
    expect(await h.store.pendingCount()).toBe(2);
  });

  it.each([401, 403])('stops and keeps events when the key is refused (%i)', async (status) => {
    const { h } = await withEvents(2);
    expect((await syncOnce(h.store, fakeApi([status]).api)).status).toBe('blocked');
    expect(await h.store.pendingCount()).toBe(2);
  });

  it('drops a batch the server calls malformed so it cannot block the queue', async () => {
    const { h } = await withEvents(2);
    const result = await syncOnce(h.store, fakeApi([400]).api);
    expect(result).toEqual({ status: 'ok', sent: 0, dropped: 2 });
    expect(await h.store.pendingCount()).toBe(0);
  });

  it('keeps a partial result when a later batch fails', async () => {
    const { h } = await withEvents(BATCH_SIZE + 5);
    const result = await syncOnce(h.store, fakeApi([200, 500]).api);
    expect(result).toEqual({ status: 'retry', sent: BATCH_SIZE, dropped: 0 });
    expect(await h.store.pendingCount()).toBe(5);
  });

  it('is safe to run twice: duplicates are never re-sent after success', async () => {
    const { h } = await withEvents(2);
    const { api, bodies } = fakeApi([200]);
    await syncOnce(h.store, api);
    await syncOnce(h.store, api);
    expect(bodies).toHaveLength(1);
  });

  it('prunes old sent rows only', async () => {
    const { h } = await withEvents(2);
    await syncOnce(h.store, fakeApi([200]).api);
    await h.store.recordAnswer((await h.store.listProfiles())[0]?.id as string, 's', generateQuestion(1, seededRng(3)), true, 1);
    await h.store.pruneSent(h.time.now + 1_000_000);
    expect(await h.store.pendingCount()).toBe(1);
    const all = await h.db.all<{ n: number }>('SELECT COUNT(*) AS n FROM outbox');
    expect(all[0]?.n).toBe(1);
  });
});

describe('backoff', () => {
  it('doubles from 30 seconds up to 15 minutes and resets', () => {
    const b = new Backoff();
    b.failed();
    expect(b.delayMs).toBe(30_000);
    b.failed();
    expect(b.delayMs).toBe(60_000);
    for (let i = 0; i < 10; i += 1) {
      b.failed();
    }
    expect(b.delayMs).toBe(15 * 60_000);
    b.succeeded();
    expect(b.failureCount).toBe(0);
  });
});
