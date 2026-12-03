import * as SQLite from 'expo-sqlite';
import { Db, SqlValue } from './db';

/** Open the on-device database. */
export async function openExpoDb(name = 'monkeymath.db'): Promise<Db> {
  const db = await SQLite.openDatabaseAsync(name);
  await db.execAsync('PRAGMA journal_mode = WAL;');
  let depth = 0;
  return {
    exec: (sql: string) => db.execAsync(sql),
    run: async (sql: string, params: SqlValue[] = []) => {
      await db.runAsync(sql, params);
    },
    all: <T>(sql: string, params: SqlValue[] = []) => db.getAllAsync<T>(sql, params),
    transaction: async <T>(fn: () => Promise<T>): Promise<T> => {
      if (depth > 0) {
        return fn();
      }
      depth += 1;
      let result: T | undefined;
      try {
        await db.withTransactionAsync(async () => {
          result = await fn();
        });
      } finally {
        depth -= 1;
      }
      return result as T;
    },
  };
}
