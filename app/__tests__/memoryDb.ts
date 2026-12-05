import { DatabaseSync } from 'node:sqlite';
import { Db, SqlValue } from '../src/store/db';

/** A real SQLite database (in memory) behind the app's Db interface. */
export function memoryDb(): Db {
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
