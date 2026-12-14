import { generateQuestion, seededRng } from '../src/engine';
import { Db, SqlValue } from '../src/store/db';
import { memoryDb } from './memoryDb';
import { Store, StoreError } from '../src/store/store';

interface Harness {
  store: Store;
  db: Db;
  time: { now: number };
}

async function harness(): Promise<Harness> {
  const db = memoryDb();
  const time = { now: 1_800_000_000_000 };
  let n = 0;
  const newId = () => `id-${++n}`;
  const store = new Store(db, () => time.now, newId);
  await store.init();
  return { store, db, time };
}

async function answerCorrect(h: Harness, profileId: string, level: number, times: number) {
  const q = generateQuestion(level, seededRng(level));
  let last = { correctCount: 0, completedNow: false };
  for (let i = 0; i < times; i += 1) {
    h.time.now += 1000;
    last = await h.store.recordAnswer(profileId, q, true);
  }
  return last;
}

describe('profiles', () => {
  it('creates, lists and deletes profiles and their progress', async () => {
    const h = await harness();
    const a = await h.store.createProfile('  Bobo ', 'monkey-1');
    await h.store.createProfile('Zuri', 'monkey-2');
    expect((await h.store.listProfiles()).map((p) => p.nickname)).toEqual(['Bobo', 'Zuri']);
    await answerCorrect(h, a.id, 1, 3);
    await h.store.deleteProfile(a.id);
    expect((await h.store.listProfiles()).map((p) => p.nickname)).toEqual(['Zuri']);
    const left = await h.db.all<{ n: number }>('SELECT COUNT(*) AS n FROM profile WHERE id = ?', [a.id]);
    const progress = await h.db.all<{ n: number }>('SELECT COUNT(*) AS n FROM level_progress WHERE profile_id = ?', [a.id]);
    expect(left[0]?.n).toBe(0);
    expect(progress[0]?.n).toBe(0);
  });

  it('rejects empty, long, and duplicate names', async () => {
    const h = await harness();
    await h.store.createProfile('Bobo', 'm');
    await expect(h.store.createProfile('   ', 'm')).rejects.toBeInstanceOf(StoreError);
    await expect(h.store.createProfile('x'.repeat(21), 'm')).rejects.toBeInstanceOf(StoreError);
    await expect(h.store.createProfile('bobo', 'm')).rejects.toThrow('already used');
  });

  it('allows a name again after the old profile is deleted', async () => {
    const h = await harness();
    const a = await h.store.createProfile('Bobo', 'm');
    await h.store.deleteProfile(a.id);
    await expect(h.store.createProfile('Bobo', 'm')).resolves.toBeDefined();
  });

  it('removes data left by the reporting version on start', async () => {
    const h = await harness();
    const kept = await h.store.createProfile('Kept', 'm');
    await answerCorrect(h, kept.id, 1, 2);
    // What a 0.1.0 tablet could hold: an upload queue, ids, and a hidden profile.
    await h.db.exec(`
      CREATE TABLE outbox (event_id TEXT PRIMARY KEY, profile_id TEXT, type TEXT, payload TEXT, created_at INTEGER, sent INTEGER);
      CREATE INDEX outbox_unsent ON outbox (sent, created_at);
      INSERT INTO outbox VALUES ('e1', 'x', 'answer', '{}', 1, 0);
      INSERT INTO kv VALUES ('install_id', 'abc'), ('open_session', '{}'), ('sfx_on', '0');
      INSERT INTO profile (id, nickname, avatar, created_at, deleted) VALUES ('gone', 'Gone', 'm', 1, 1);
      INSERT INTO level_progress (profile_id, level, correct_count, answers) VALUES ('gone', 1, 3, 3);
    `);
    await h.store.init();
    const tables = await h.db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE name LIKE 'outbox%'");
    expect(tables).toEqual([]);
    expect(await h.store.getKv('install_id')).toBeNull();
    expect(await h.store.getKv('open_session')).toBeNull();
    expect(await h.store.getKv('sfx_on')).toBe('0');
    const gone = await h.db.all<{ n: number }>("SELECT COUNT(*) AS n FROM level_progress WHERE profile_id = 'gone'");
    expect(gone[0]?.n).toBe(0);
    expect((await h.store.listProfiles()).map((p) => p.nickname)).toEqual(['Kept']);
    expect((await h.store.levelStates(kept.id))[0]?.correctCount).toBe(2);
  });
});

describe("Oban's story setting", () => {
  it('starts every new monkey on "every time", never seen', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    expect([p.introMode, p.introSeenDay]).toEqual(['always', null]);
    expect((await h.store.listProfiles())[0]).toMatchObject({ introMode: 'always', introSeenDay: null });
  });

  it('saves the choice and the day seen for one child only', async () => {
    const h = await harness();
    const bobo = await h.store.createProfile('Bobo', 'm');
    const zuri = await h.store.createProfile('Zuri', 'm');
    await h.store.setIntroMode(zuri.id, 'daily');
    await h.store.markIntroSeen(zuri.id, '2026-12-07');
    const byName = Object.fromEntries((await h.store.listProfiles()).map((p) => [p.nickname, p]));
    expect(byName.Zuri).toMatchObject({ id: zuri.id, introMode: 'daily', introSeenDay: '2026-12-07' });
    expect(byName.Bobo).toMatchObject({ id: bobo.id, introMode: 'always', introSeenDay: null });
  });

  it('adds the story columns to a database from an older version, keeping its monkeys', async () => {
    const db = memoryDb();
    await db.exec(`
      CREATE TABLE profile (id TEXT PRIMARY KEY, nickname TEXT NOT NULL, avatar TEXT NOT NULL,
        created_at INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0);
      INSERT INTO profile (id, nickname, avatar, created_at) VALUES ('old', 'Old', 'm', 1);
    `);
    const store = new Store(db, () => 2, () => 'new');
    await store.init();
    await store.init(); // a second start finds the columns already there
    expect(await store.listProfiles()).toEqual([
      { id: 'old', nickname: 'Old', avatar: 'm', createdAt: 1, introMode: 'always', introSeenDay: null },
    ]);
    await store.setIntroMode('old', 'never');
    expect((await store.listProfiles())[0]?.introMode).toBe('never');
  });

  it('treats an unknown saved choice as "every time"', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    await h.db.run('UPDATE profile SET intro_mode = ? WHERE id = ?', ['sometimes', p.id]);
    expect((await h.store.listProfiles())[0]?.introMode).toBe('always');
  });
});

describe('level progress', () => {
  it('starts with level 1 unlocked', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const states = await h.store.levelStates(p.id);
    expect(states).toHaveLength(21);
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
  });

  it('wrong answers do not reset or advance the count', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    const q = generateQuestion(1, seededRng(2));
    await h.store.recordAnswer(p.id, q, true);
    const wrong = await h.store.recordAnswer(p.id, q, false);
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

  it('caps the unlocked level at 21', () => {
    const states = Array.from({ length: 21 }, (_, i) => ({
      level: i + 1,
      correctCount: 11,
      answers: 11,
      completed: true,
    }));
    expect(Store.unlockedLevel(states)).toBe(21);
  });

  it('stops unlocking at the first incomplete level', () => {
    const states = Array.from({ length: 21 }, (_, i) => ({
      level: i + 1,
      correctCount: 0,
      answers: 0,
      completed: i === 0 || i === 2,
    }));
    expect(Store.unlockedLevel(states)).toBe(2);
  });

  it('does not store a half-written answer when the transaction fails', async () => {
    const h = await harness();
    const p = await h.store.createProfile('Bobo', 'm');
    await answerCorrect(h, p.id, 1, 10);
    const q = generateQuestion(1, seededRng(2));
    const realRun = h.db.run.bind(h.db);
    // The 11th correct answer writes twice: the answer, then the completion. Fail the second.
    let calls = 0;
    h.db.run = async (sql: string, params?: SqlValue[]) => {
      calls += 1;
      if (calls === 2) {
        throw new Error('disk full');
      }
      return realRun(sql, params);
    };
    await expect(h.store.recordAnswer(p.id, q, true)).rejects.toThrow('disk full');
    const [level1] = await h.store.levelStates(p.id);
    expect(level1).toMatchObject({ correctCount: 10, answers: 10, completed: false });
  });
});

describe('settings', () => {
  it('saves and replaces settings', async () => {
    const h = await harness();
    expect(await h.store.getKv('sfx_on')).toBeNull();
    await h.store.setKv('sfx_on', '0');
    await h.store.setKv('sfx_on', '1');
    expect(await h.store.getKv('sfx_on')).toBe('1');
  });
});

describe('changing a face', () => {
  it('saves the new face for one profile only', async () => {
    const h = await harness();
    const a = await h.store.createProfile('Ana', 'monkey-1');
    const b = await h.store.createProfile('Bo', 'monkey-2');
    await h.store.setAvatar(a.id, 'xmas-3');
    const [first, second] = await h.store.listProfiles();
    expect(first?.avatar).toBe('xmas-3');
    expect(second?.id).toBe(b.id);
    expect(second?.avatar).toBe('monkey-2');
  });
});
