import * as Crypto from 'expo-crypto';
import { defaultRng } from './engine/rng';
import { openExpoDb } from './store/expoDb';
import { Store } from './store/store';

export interface Services {
  store: Store;
  rng: typeof defaultRng;
}

export const newId = (): string => Crypto.randomUUID();

/** Open the on-tablet database. Call once at launch. Nothing is sent anywhere. */
export async function createServices(): Promise<Services> {
  const db = await openExpoDb();
  const store = new Store(db, () => Date.now(), newId);
  await store.init();
  return { store, rng: defaultRng };
}
