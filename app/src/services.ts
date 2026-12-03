import * as Crypto from 'expo-crypto';
import { config } from './config';
import { defaultRng } from './engine/rng';
import { SessionManager } from './store/session';
import { openExpoDb } from './store/expoDb';
import { Store } from './store/store';
import { createApi } from './sync/http';
import { SyncManager } from './sync/manager';

export interface Services {
  store: Store;
  sessions: SessionManager;
  sync: SyncManager;
  rng: typeof defaultRng;
}

export const newId = (): string => Crypto.randomUUID();

/** Open the database and wire the app's services together. Call once at launch. */
export async function createServices(): Promise<Services> {
  const db = await openExpoDb();
  const store = new Store(db, () => Date.now(), newId);
  await store.init();
  const sessions = new SessionManager(store, newId);
  await sessions.recoverDangling();
  const sync = new SyncManager(store, createApi(config.API_URL, config.API_KEY));
  return { store, sessions, sync, rng: defaultRng };
}
