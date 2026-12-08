export type SqlValue = string | number | null;

/** The small slice of SQLite the app uses. expo-sqlite on the tablet, node:sqlite in tests. */
export interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  /** Run fn atomically. Everything it writes commits together or not at all. */
  transaction<T>(fn: () => Promise<T>): Promise<T>;
}

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS profile (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  avatar TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  intro_mode TEXT NOT NULL DEFAULT 'always',
  intro_seen_day TEXT
);
CREATE TABLE IF NOT EXISTS level_progress (
  profile_id TEXT NOT NULL,
  level INTEGER NOT NULL,
  correct_count INTEGER NOT NULL DEFAULT 0,
  answers INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  completed_at INTEGER,
  PRIMARY KEY (profile_id, level)
);
CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

/**
 * Removes data kept by versions that reported to the cloud (0.1.0): the upload
 * queue, the install id, the open-session record, and hidden (removed) profiles.
 * Safe to run on every launch.
 */
export const CLEANUP = `
DROP INDEX IF EXISTS outbox_unsent;
DROP TABLE IF EXISTS outbox;
DELETE FROM kv WHERE key IN ('install_id', 'open_session');
DELETE FROM level_progress WHERE profile_id IN (SELECT id FROM profile WHERE deleted = 1);
DELETE FROM profile WHERE deleted = 1;
`;

/** Columns added after the first release. Older databases get them on start-up. */
export const ADDED_PROFILE_COLUMNS: ReadonlyArray<[name: string, definition: string]> = [
  ['intro_mode', "TEXT NOT NULL DEFAULT 'always'"],
  ['intro_seen_day', 'TEXT'],
];
