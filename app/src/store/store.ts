import { LEVEL_COUNT, REQUIRED_CORRECT } from '../engine/levels';
import { Question } from '../engine/types';
import { Db, SCHEMA } from './db';

export const MAX_NICKNAME = 20;

export class StoreError extends Error {}

export interface Profile {
  id: string;
  nickname: string;
  avatar: string;
  createdAt: number;
}

export interface LevelState {
  level: number;
  correctCount: number;
  answers: number;
  completed: boolean;
}

export interface AnswerResult {
  correctCount: number;
  /** True when this answer completed the level for the first time. */
  completedNow: boolean;
}

export interface OutboxEvent {
  eventId: string;
  profileId: string;
  payload: Record<string, unknown>;
}

interface ProfileRow {
  id: string;
  nickname: string;
  avatar: string;
  created_at: number;
}

interface LevelRow {
  level: number;
  correct_count: number;
  answers: number;
  completed: number;
}

interface OutboxRow {
  event_id: string;
  profile_id: string;
  payload: string;
}

export type Clock = () => number;
export type IdGen = () => string;

/** All persistent app state: profiles, level progress, session records, and the upload queue. */
export class Store {
  constructor(
    private readonly db: Db,
    private readonly now: Clock,
    private readonly newId: IdGen,
  ) {}

  async init(): Promise<void> {
    await this.db.exec(SCHEMA);
  }

  // ---- key/value -------------------------------------------------------

  async getKv(key: string): Promise<string | null> {
    const rows = await this.db.all<{ value: string }>('SELECT value FROM kv WHERE key = ?', [key]);
    return rows[0]?.value ?? null;
  }

  async setKv(key: string, value: string): Promise<void> {
    await this.db.run(
      'INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, value],
    );
  }

  async deleteKv(key: string): Promise<void> {
    await this.db.run('DELETE FROM kv WHERE key = ?', [key]);
  }

  /** Random id for this install, created on first use. */
  async installId(): Promise<string> {
    const existing = await this.getKv('install_id');
    if (existing) {
      return existing;
    }
    const id = this.newId();
    await this.setKv('install_id', id);
    return id;
  }

  // ---- profiles ----------------------------------------------------------

  async listProfiles(): Promise<Profile[]> {
    const rows = await this.db.all<ProfileRow>(
      'SELECT id, nickname, avatar, created_at FROM profile WHERE deleted = 0 ORDER BY created_at, id',
    );
    return rows.map(toProfile);
  }

  async createProfile(nickname: string, avatar: string): Promise<Profile> {
    const name = nickname.trim();
    if (name.length < 1 || name.length > MAX_NICKNAME) {
      throw new StoreError(`Nickname must be 1-${MAX_NICKNAME} characters`);
    }
    const existing = await this.listProfiles();
    if (existing.some((p) => p.nickname.toLowerCase() === name.toLowerCase())) {
      throw new StoreError('That name is already used on this tablet');
    }
    const profile: Profile = { id: this.newId(), nickname: name, avatar, createdAt: this.now() };
    await this.db.run(
      'INSERT INTO profile (id, nickname, avatar, created_at, deleted) VALUES (?, ?, ?, ?, 0)',
      [profile.id, profile.nickname, profile.avatar, profile.createdAt],
    );
    return profile;
  }

  /** Hide a profile. Its queued events still upload. */
  async deleteProfile(profileId: string): Promise<void> {
    await this.db.run('UPDATE profile SET deleted = 1 WHERE id = ?', [profileId]);
  }

  // ---- progress ----------------------------------------------------------

  async levelStates(profileId: string): Promise<LevelState[]> {
    const rows = await this.db.all<LevelRow>(
      'SELECT level, correct_count, answers, completed FROM level_progress WHERE profile_id = ?',
      [profileId],
    );
    const byLevel = new Map(rows.map((r) => [r.level, r]));
    return Array.from({ length: LEVEL_COUNT }, (_, i) => {
      const row = byLevel.get(i + 1);
      return {
        level: i + 1,
        correctCount: row?.correct_count ?? 0,
        answers: row?.answers ?? 0,
        completed: (row?.completed ?? 0) === 1,
      };
    });
  }

  /** Highest level the child may play: one past the last completed level. */
  static unlockedLevel(states: LevelState[]): number {
    let unlocked = 1;
    for (const s of states) {
      if (s.completed) {
        unlocked = Math.min(LEVEL_COUNT, s.level + 1);
      } else {
        break;
      }
    }
    return unlocked;
  }

  /** Store an answer, update progress, and queue the events, all in one transaction. */
  async recordAnswer(
    profileId: string,
    sessionId: string,
    question: Question,
    correct: boolean,
    millis: number,
  ): Promise<AnswerResult> {
    return this.db.transaction(async () => {
      const ts = this.now();
      await this.db.run(
        `INSERT INTO level_progress (profile_id, level, correct_count, answers)
         VALUES (?, ?, ?, 1)
         ON CONFLICT(profile_id, level) DO UPDATE SET
           correct_count = correct_count + excluded.correct_count,
           answers = answers + 1`,
        [profileId, question.level, correct ? 1 : 0],
      );
      await this.enqueue(profileId, {
        type: 'answer',
        ts,
        sessionId,
        level: question.level,
        key: question.key.slice(0, 40),
        correct,
        ms: Math.max(0, Math.min(600000, Math.round(millis))),
      });
      const [row] = await this.db.all<LevelRow>(
        'SELECT level, correct_count, answers, completed FROM level_progress WHERE profile_id = ? AND level = ?',
        [profileId, question.level],
      );
      const correctCount = row?.correct_count ?? 0;
      let completedNow = false;
      if (row && row.completed === 0 && correctCount >= REQUIRED_CORRECT) {
        completedNow = true;
        await this.db.run(
          'UPDATE level_progress SET completed = 1, completed_at = ? WHERE profile_id = ? AND level = ?',
          [ts, profileId, question.level],
        );
        await this.enqueue(profileId, { type: 'level_complete', ts, level: question.level });
      }
      return { correctCount, completedNow };
    });
  }

  // ---- sessions ----------------------------------------------------------

  async recordSessionStart(profileId: string, sessionId: string, ts: number): Promise<void> {
    await this.enqueue(profileId, { type: 'session_start', ts, sessionId });
  }

  async recordSessionEnd(
    profileId: string,
    sessionId: string,
    ts: number,
    activeSeconds: number,
  ): Promise<void> {
    await this.enqueue(profileId, {
      type: 'session_end',
      ts,
      sessionId,
      activeSeconds: Math.max(0, Math.min(86400, Math.round(activeSeconds))),
    });
  }

  // ---- outbox ------------------------------------------------------------

  private async enqueue(profileId: string, event: Record<string, unknown>): Promise<void> {
    const eventId = this.newId();
    const payload = { eventId, ...event };
    await this.db.run(
      'INSERT INTO outbox (event_id, profile_id, type, payload, created_at, sent) VALUES (?, ?, ?, ?, ?, 0)',
      [eventId, profileId, String(event.type), JSON.stringify(payload), this.now()],
    );
  }

  async pendingEvents(limit: number): Promise<OutboxEvent[]> {
    const rows = await this.db.all<OutboxRow>(
      'SELECT event_id, profile_id, payload FROM outbox WHERE sent = 0 ORDER BY created_at, rowid LIMIT ?',
      [limit],
    );
    return rows.map((r) => ({
      eventId: r.event_id,
      profileId: r.profile_id,
      payload: JSON.parse(r.payload) as Record<string, unknown>,
    }));
  }

  async pendingCount(): Promise<number> {
    const [row] = await this.db.all<{ n: number }>('SELECT COUNT(*) AS n FROM outbox WHERE sent = 0');
    return row?.n ?? 0;
  }

  async markSent(eventIds: string[]): Promise<void> {
    await this.db.transaction(async () => {
      for (const id of eventIds) {
        await this.db.run('UPDATE outbox SET sent = 1 WHERE event_id = ?', [id]);
      }
    });
  }

  /** Delete uploaded rows older than the cutoff so the table stays small. */
  async pruneSent(olderThanMs: number): Promise<void> {
    await this.db.run('DELETE FROM outbox WHERE sent = 1 AND created_at < ?', [olderThanMs]);
  }

  /** The profile record for an upload, including hidden (deleted) profiles. */
  async profileForUpload(profileId: string): Promise<Profile | null> {
    const rows = await this.db.all<ProfileRow>(
      'SELECT id, nickname, avatar, created_at FROM profile WHERE id = ?',
      [profileId],
    );
    return rows[0] ? toProfile(rows[0]) : null;
  }
}

function toProfile(row: ProfileRow): Profile {
  return { id: row.id, nickname: row.nickname, avatar: row.avatar, createdAt: row.created_at };
}
