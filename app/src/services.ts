import * as Crypto from 'expo-crypto';
import { defaultRng } from './engine/rng';
import { openExpoDb } from './store/expoDb';
import { setSfxEnabled } from './audio/sfx';
import { initKokoro, loadBestVoice, setSpeechEnabled } from './audio/speech';
import { Profile, Store } from './store/store';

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

/** Everything the app needs before its first screen. */
export interface Startup {
  services: Services;
  profiles: Profile[];
  sfxOn: boolean;
  speechOn: boolean;
}

/** Open the database, apply the saved sound settings, and load the profiles. */
export async function startApp(): Promise<Startup> {
  const services = await createServices();
  const [sfx, speech] = await Promise.all([services.store.getKv('sfx_on'), services.store.getKv('speech_on')]);
  const sfxOn = sfx !== '0';
  const speechOn = speech !== '0';
  setSfxEnabled(sfxOn);
  setSpeechEnabled(speechOn);
  await loadBestVoice();
  // Kokoro loads in the background; the tablet's voice speaks until it is ready.
  void initKokoro(services.store);
  return { services, profiles: await services.store.listProfiles(), sfxOn, speechOn };
}

/** A short, readable message for any thrown value. */
export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
