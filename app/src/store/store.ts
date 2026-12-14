import { LEVEL_COUNT, REQUIRED_CORRECT } from '../engine/levels';
import { Question } from '../engine/types';
import { DEFAULT_INTRO_MODE, IntroMode, parseIntroMode } from '../intro/schedule';
import { ADDED_PROFILE_COLUMNS, CLEANUP, Db, SCHEMA } from './db';

export const MAX_NICKNAME = 20;

export class StoreError extends Error {}

export interface Profile {
  id: string;
  nickname: string;
  avatar: string;
  createdAt: number;
  /** When this child sees the Oban story after picking their monkey. */
  introMode: IntroMode;
  /** The last day (YYYY-MM-DD) the child saw or skipped the story, or null. */
  introSeenDay: string | null;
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

interface ProfileRow {
  id: string;
  nickname: string;
  avatar: string;
  created_at: number;
  intro_mode: string | null;
  intro_seen_day: string | null;
}

const PROFILE_COLUMNS = 'id, nickname, avatar, created_at, intro_mode, intro_seen_day';

interface LevelRow {
  level: number;
  correct_count: number;
  answers: number;
  completed: number;
}

export type Clock = () => number;
export type IdGen = () => string;

/** All app state: profiles, level progress and settings. Everything stays on the tablet. */
export class Store {
  constructor(
    private readonly db: Db,
    private readonly now: Clock,
    private readonly newId: IdGen,
  ) {}

  async init(): Promise<void> {
    await this.db.exec(SCHEMA);
    await this.addMissingColumns();
    await this.db.exec(CLEANUP);
  }

  /** Bring databases from older versions up to date without losing anything. */
  private async addMissingColumns(): Promise<void> {
    const have = new Set((await this.db.all<{ name: string }>('PRAGMA table_info(profile)')).map((c) => c.name));
    for (const [name, definition] of ADDED_PROFILE_COLUMNS) {
      if (!have.has(name)) {
        await this.db.exec(`ALTER TABLE profile ADD COLUMN ${name} ${definition}`);
      }
    }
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

  // ---- profiles ----------------------------------------------------------

  async listProfiles(): Promise<Profile[]> {
    const rows = await this.db.all<ProfileRow>(
      `SELECT ${PROFILE_COLUMNS} FROM profile WHERE deleted = 0 ORDER BY created_at, id`,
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
    const profile: Profile = {
      id: this.newId(),
      nickname: name,
      avatar,
      createdAt: this.now(),
      introMode: DEFAULT_INTRO_MODE,
      introSeenDay: null,
    };
    await this.db.run(
      'INSERT INTO profile (id, nickname, avatar, created_at, deleted) VALUES (?, ?, ?, ?, 0)',
      [profile.id, profile.nickname, profile.avatar, profile.createdAt],
    );
    return profile;
  }

  /** Change the face a child picked for their monkey. */
  async setAvatar(profileId: string, avatar: string): Promise<void> {
    await this.db.run('UPDATE profile SET avatar = ? WHERE id = ?', [avatar, profileId]);
  }

  /** Choose when this child sees the Oban story. */
  async setIntroMode(profileId: string, mode: IntroMode): Promise<void> {
    await this.db.run('UPDATE profile SET intro_mode = ? WHERE id = ?', [mode, profileId]);
  }

  /** Remember that the child saw (or skipped) the story today. */
  async markIntroSeen(profileId: string, day: string): Promise<void> {
    await this.db.run('UPDATE profile SET intro_seen_day = ? WHERE id = ?', [day, profileId]);
  }

  /** Delete a profile and all of its progress from the tablet. */
  async deleteProfile(profileId: string): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run('DELETE FROM level_progress WHERE profile_id = ?', [profileId]);
      await this.db.run('DELETE FROM profile WHERE id = ?', [profileId]);
    });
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

  /** Store an answer and update progress in one transaction. */
  async recordAnswer(profileId: string, question: Question, correct: boolean): Promise<AnswerResult> {
    return this.db.transaction(async () => {
      await this.db.run(
        `INSERT INTO level_progress (profile_id, level, correct_count, answers)
         VALUES (?, ?, ?, 1)
         ON CONFLICT(profile_id, level) DO UPDATE SET
           correct_count = correct_count + excluded.correct_count,
           answers = answers + 1`,
        [profileId, question.level, correct ? 1 : 0],
      );
      // The row always exists here: it was just inserted or updated above.
      const [row] = (await this.db.all<LevelRow>(
        'SELECT level, correct_count, answers, completed FROM level_progress WHERE profile_id = ? AND level = ?',
        [profileId, question.level],
      )) as [LevelRow];
      const correctCount = row.correct_count;
      let completedNow = false;
      if (row.completed === 0 && correctCount >= REQUIRED_CORRECT) {
        completedNow = true;
        await this.db.run(
          'UPDATE level_progress SET completed = 1, completed_at = ? WHERE profile_id = ? AND level = ?',
          [this.now(), profileId, question.level],
        );
      }
      return { correctCount, completedNow };
    });
  }
}

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    nickname: row.nickname,
    avatar: row.avatar,
    createdAt: row.created_at,
    introMode: parseIntroMode(row.intro_mode),
    introSeenDay: row.intro_seen_day,
  };
}
