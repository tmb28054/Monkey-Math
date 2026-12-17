/**
 * Tests for the thin wrappers around Expo native modules. The native modules
 * are replaced with fakes, so these run in Node.
 */

// jest.mock calls are hoisted above everything, so each factory builds its own fakes.
jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn(), getAvailableVoicesAsync: jest.fn(async () => []) }));
jest.mock('expo-audio', () => {
  const player = { seekTo: jest.fn(), play: jest.fn() };
  return { createAudioPlayer: jest.fn(() => player), player };
});
jest.mock('expo-sqlite', () => {
  const db = {
    execAsync: jest.fn(async (_sql: string) => undefined),
    runAsync: jest.fn(async (_sql: string, _params: unknown[]) => undefined),
    getAllAsync: jest.fn(async (_sql: string, _params: unknown[]): Promise<unknown[]> => [{ value: 'x' }]),
    withTransactionAsync: jest.fn(async (fn: () => Promise<void>) => fn()),
  };
  return { openDatabaseAsync: jest.fn(async (_name: string) => db), db };
});
jest.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-1' }));
jest.mock('../src/audio/kokoro', () => ({
  kokoroBundled: jest.fn(() => false),
  loadKokoro: jest.fn(async () => true),
  benchmarkKokoro: jest.fn(async () => 0.3),
  speakKokoro: jest.fn(async () => undefined),
  stopKokoro: jest.fn(),
}));

import * as ExpoAudio from 'expo-audio';
import * as ExpoSqlite from 'expo-sqlite';
import * as ExpoSpeech from 'expo-speech';
import { playSfx, setSfxEnabled } from '../src/audio/sfx';
import * as Kokoro from '../src/audio/kokoro';
import {
  FAST_ENOUGH,
  KOKORO_SPEAKER,
  KOKORO_SPEED,
  SPEED_KEY,
  VoiceInfo,
  initKokoro,
  loadBestVoice,
  pickVoice,
  setSpeechEnabled,
  speak,
  speechFailed,
  stopSpeaking,
  usingKokoro,
} from '../src/audio/speech';
import { createServices, errorMessage, newId, startApp } from '../src/services';
import { openExpoDb } from '../src/store/expoDb';
import { AVATARS, avatarById } from '../src/ui/avatars';
import { colors, fonts, radius } from '../src/ui/theme';

const speechMock = jest.mocked(ExpoSpeech);
const speechCalls: Array<{ text: string; options: Record<string, () => void> }> = [];
const createAudioPlayer = jest.mocked(ExpoAudio.createAudioPlayer);
const player = (ExpoAudio as unknown as { player: { seekTo: jest.Mock; play: jest.Mock } }).player;
const openDatabaseAsync = jest.mocked(ExpoSqlite.openDatabaseAsync);
const fakeSqlite = (ExpoSqlite as unknown as { db: Record<string, jest.Mock> }).db as {
  execAsync: jest.Mock;
  runAsync: jest.Mock;
  getAllAsync: jest.Mock;
  withTransactionAsync: jest.Mock;
};

const kokoro = jest.mocked(Kokoro);
/** An in-memory settings store, as initKokoro needs. */
function kv(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getKv: jest.fn(async (key: string) => values.get(key) ?? null),
    setKv: jest.fn(async (key: string, value: string) => {
      values.set(key, value);
    }),
  };
}
beforeEach(async () => {
  jest.clearAllMocks();
  // Back to the tablet voice before each test.
  kokoro.kokoroBundled.mockReturnValue(false);
  await initKokoro(kv());
  speechCalls.length = 0;
  speechMock.speak.mockImplementation((text, options) => {
    speechCalls.push({ text, options: options as unknown as Record<string, () => void> });
  });
  setSpeechEnabled(true);
  setSfxEnabled(true);
});

describe('speech', () => {
  it('speaks and resolves when the voice finishes', async () => {
    const done = speak('seven plus three');
    expect(speechMock.stop).toHaveBeenCalled();
    expect(speechCalls[0]?.text).toBe('seven plus three');
    speechCalls[0]?.options.onDone?.();
    await expect(done).resolves.toBeUndefined();
  });

  it('resolves when speech is stopped', async () => {
    const done = speak('hello');
    speechCalls[0]?.options.onStopped?.();
    await expect(done).resolves.toBeUndefined();
  });

  it('finishing twice is harmless', async () => {
    const done = speak('hello');
    speechCalls[0]?.options.onDone?.();
    speechCalls[0]?.options.onStopped?.();
    await expect(done).resolves.toBeUndefined();
  });

  it('falls back to a timer when the voice never reports back', async () => {
    jest.useFakeTimers();
    const done = speak('hi');
    jest.advanceTimersByTime(10_000);
    await expect(done).resolves.toBeUndefined();
    jest.useRealTimers();
  });

  it('waits without speaking when speech is off', async () => {
    jest.useFakeTimers();
    setSpeechEnabled(false);
    expect(speechMock.stop).toHaveBeenCalled();
    const done = speak('quiet');
    expect(speechMock.speak).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1800);
    await expect(done).resolves.toBeUndefined();
    jest.useRealTimers();
  });

  it('remembers a voice error and still resolves', async () => {
    const done = speak('oops');
    speechCalls[0]?.options.onError?.();
    await expect(done).resolves.toBeUndefined();
    expect(speechFailed()).toBe(true);
  });

  it('survives the voice engine throwing', async () => {
    speechMock.speak.mockImplementationOnce(() => {
      throw new Error('no engine');
    });
    await expect(speak('boom')).resolves.toBeUndefined();
    expect(speechFailed()).toBe(true);
  });

  const voice = (identifier: string, language: string, quality = 'Default'): VoiceInfo => ({
    identifier,
    name: identifier,
    language,
    quality,
  });
  it('picks US English first, then Enhanced quality, and skips voices that need the network', () => {
    expect(pickVoice([])).toBeNull();
    expect(pickVoice([voice('fr-a', 'fr-FR', 'Enhanced'), voice('de-a', 'de-DE')])).toBeNull();
    expect(pickVoice([voice('us-net-network', 'en-US', 'Enhanced'), voice('gb-a', 'en-GB')])).toBe('gb-a');
    expect(pickVoice([voice('gb-a', 'en-GB', 'Enhanced'), voice('us-a', 'en-US')])).toBe('us-a');
    expect(pickVoice([voice('us-a', 'en-US'), voice('us-b', 'en-US', 'Enhanced')])).toBe('us-b');
    expect(pickVoice([voice('us-b', 'en-US'), voice('us-a-local', 'en-US')])).toBe('us-a-local');
    expect(pickVoice([voice('us-b', 'en_US'), voice('us-a', 'en-us')])).toBe('us-a');
  });
  it('speaks with the best installed voice at a natural pitch and pace', async () => {
    jest.mocked(ExpoSpeech.getAvailableVoicesAsync).mockResolvedValueOnce([voice('us-a', 'en-US'), voice('us-b', 'en-US', 'Enhanced')] as unknown as ExpoSpeech.Voice[]);
    await loadBestVoice();
    void speak('hello');
    expect(speechMock.speak).toHaveBeenCalledWith('hello', expect.objectContaining({ voice: 'us-b', pitch: 1, rate: 0.92 }));
  });
  it('falls back to the default voice when the voices cannot be listed', async () => {
    jest.mocked(ExpoSpeech.getAvailableVoicesAsync).mockRejectedValueOnce(new Error('no engine'));
    await loadBestVoice();
    void speak('hello');
    expect(speechMock.speak.mock.calls[0]?.[1]).not.toHaveProperty('voice');
  });
  it('can stop speaking', () => {
    stopSpeaking();
    expect(speechMock.stop).toHaveBeenCalled();
  });
});

describe('Kokoro voice', () => {
  it('stays off when the build or device has no Kokoro voice', async () => {
    const store = kv();
    await expect(initKokoro(store)).resolves.toBe(false);
    expect(kokoro.loadKokoro).not.toHaveBeenCalled();
    expect(usingKokoro()).toBe(false);
  });
  it('measures the speed once, saves the best of two runs, and turns on when fast', async () => {
    kokoro.kokoroBundled.mockReturnValue(true);
    kokoro.benchmarkKokoro.mockResolvedValueOnce(0.9).mockResolvedValueOnce(0.4);
    const store = kv();
    await expect(initKokoro(store)).resolves.toBe(true);
    expect(kokoro.benchmarkKokoro).toHaveBeenCalledTimes(2);
    expect(kokoro.benchmarkKokoro).toHaveBeenCalledWith('What is seven plus eight?', KOKORO_SPEAKER);
    expect(store.values.get(SPEED_KEY)).toBe('0.4');
    // Speech now goes through Kokoro with am_puck and resolves when it ends.
    await speak('seven plus three');
    expect(kokoro.speakKokoro).toHaveBeenCalledWith('seven plus three', KOKORO_SPEAKER, KOKORO_SPEED);
    expect(kokoro.stopKokoro).toHaveBeenCalled();
    expect(speechMock.speak).not.toHaveBeenCalled();
    // A second start reads the saved speed instead of measuring again.
    kokoro.benchmarkKokoro.mockClear();
    await expect(initKokoro(store)).resolves.toBe(true);
    expect(kokoro.benchmarkKokoro).not.toHaveBeenCalled();
  });
  it('keeps the tablet voice on a slow tablet', async () => {
    kokoro.kokoroBundled.mockReturnValue(true);
    await expect(initKokoro(kv({ [SPEED_KEY]: String(FAST_ENOUGH + 0.01) }))).resolves.toBe(false);
    void speak('hello');
    expect(kokoro.speakKokoro).not.toHaveBeenCalled();
    expect(speechCalls[0]?.text).toBe('hello');
  });
  it('measures again when the saved speed is unreadable', async () => {
    kokoro.kokoroBundled.mockReturnValue(true);
    await expect(initKokoro(kv({ [SPEED_KEY]: 'abc' }))).resolves.toBe(true);
    expect(kokoro.benchmarkKokoro).toHaveBeenCalledTimes(2);
  });
  it('stays off when the voice cannot load', async () => {
    kokoro.kokoroBundled.mockReturnValue(true);
    kokoro.loadKokoro.mockRejectedValueOnce(new Error('no model'));
    await expect(initKokoro(kv())).resolves.toBe(false);
  });
  it('falls back to the tablet voice for good if Kokoro fails while speaking', async () => {
    kokoro.kokoroBundled.mockReturnValue(true);
    await initKokoro(kv({ [SPEED_KEY]: '0.2' }));
    kokoro.speakKokoro.mockRejectedValueOnce(new Error('audio'));
    const done = speak('hello');
    await Promise.resolve();
    await Promise.resolve();
    expect(speechCalls[0]?.text).toBe('hello');
    speechCalls[0]?.options.onDone?.();
    await expect(done).resolves.toBeUndefined();
    expect(usingKokoro()).toBe(false);
  });
  it('stops Kokoro when speech is stopped or turned off', async () => {
    kokoro.kokoroBundled.mockReturnValue(true);
    await initKokoro(kv({ [SPEED_KEY]: '0.2' }));
    stopSpeaking();
    expect(kokoro.stopKokoro).toHaveBeenCalledTimes(1);
    setSpeechEnabled(false);
    expect(kokoro.stopKokoro).toHaveBeenCalledTimes(2);
    setSpeechEnabled(true);
  });
});

describe('sound effects', () => {
  it('creates one player per sound and replays it from the start', () => {
    playSfx('tap');
    playSfx('tap');
    expect(createAudioPlayer).toHaveBeenCalledTimes(1);
    expect(player.seekTo).toHaveBeenCalledWith(0);
    expect(player.play).toHaveBeenCalledTimes(2);
  });

  it('plays nothing when sound is off', () => {
    setSfxEnabled(false);
    playSfx('correct');
    expect(player.play).not.toHaveBeenCalled();
  });

  it('ignores device audio errors', () => {
    createAudioPlayer.mockImplementationOnce(() => {
      throw new Error('no audio');
    });
    expect(() => playSfx('oops')).not.toThrow();
  });
});

describe('on-device database', () => {
  it('opens the database in WAL mode and passes queries through', async () => {
    const db = await openExpoDb();
    expect(openDatabaseAsync).toHaveBeenCalledWith('monkeymath.db');
    expect(fakeSqlite.execAsync).toHaveBeenCalledWith('PRAGMA journal_mode = WAL;');
    await db.exec('SELECT 1');
    await db.run('UPDATE x SET y = ?', [1]);
    await db.run('DELETE FROM x');
    expect(fakeSqlite.runAsync).toHaveBeenLastCalledWith('DELETE FROM x', []);
    expect(await db.all('SELECT value FROM kv')).toEqual([{ value: 'x' }]);
    expect(fakeSqlite.getAllAsync).toHaveBeenLastCalledWith('SELECT value FROM kv', []);
  });

  it('runs nested transactions inside the outer one', async () => {
    const db = await openExpoDb('test.db');
    const result = await db.transaction(async () => {
      const inner = await db.transaction(async () => 41);
      return inner + 1;
    });
    expect(result).toBe(42);
    expect(fakeSqlite.withTransactionAsync).toHaveBeenCalledTimes(1);
  });

  it('can start a new transaction after one fails', async () => {
    const db = await openExpoDb('test.db');
    await expect(
      db.transaction(async () => {
        throw new Error('fail');
      }),
    ).rejects.toThrow('fail');
    await expect(db.transaction(async () => 'ok')).resolves.toBe('ok');
    expect(fakeSqlite.withTransactionAsync).toHaveBeenCalledTimes(2);
  });
});

describe('services', () => {
  it('opens the store with random ids', async () => {
    expect(newId()).toBe('uuid-1');
    // A database from before 1.4.0: the story columns are added on start-up.
    fakeSqlite.getAllAsync.mockResolvedValueOnce([{ name: 'id' }]).mockResolvedValueOnce([]);
    const services = await createServices();
    expect(fakeSqlite.execAsync).toHaveBeenCalledWith(expect.stringContaining('CREATE TABLE IF NOT EXISTS profile'));
    expect(fakeSqlite.execAsync).toHaveBeenCalledWith(expect.stringContaining('DROP TABLE IF EXISTS outbox'));
    expect(fakeSqlite.execAsync).toHaveBeenCalledWith("ALTER TABLE profile ADD COLUMN intro_mode TEXT NOT NULL DEFAULT 'always'");
    expect(fakeSqlite.execAsync).toHaveBeenCalledWith('ALTER TABLE profile ADD COLUMN intro_seen_day TEXT');
    expect(await services.store.listProfiles()).toEqual([]);
    fakeSqlite.getAllAsync.mockResolvedValueOnce([]);
    const created = await services.store.createProfile('Bobo', 'monkey-1');
    expect(created.id).toBe('uuid-1');
    expect(created.createdAt).toBeGreaterThan(1_700_000_000_000);
    expect(services.rng.next()).toBeGreaterThanOrEqual(0);
  });
});

describe('startApp', () => {
  it('applies saved settings and loads profiles', async () => {
    const columns = [{ name: 'intro_mode' }, { name: 'intro_seen_day' }];
    fakeSqlite.getAllAsync
      .mockResolvedValueOnce(columns)
      .mockResolvedValueOnce([{ value: '0' }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { id: 'p', nickname: 'Bobo', avatar: 'monkey-1', created_at: 5, intro_mode: 'never', intro_seen_day: null },
      ]);
    const startup = await startApp();
    expect(startup.sfxOn).toBe(false);
    expect(startup.speechOn).toBe(true);
    expect(fakeSqlite.execAsync).not.toHaveBeenCalledWith(expect.stringContaining('ALTER TABLE'));
    expect(startup.profiles).toEqual([
      { id: 'p', nickname: 'Bobo', avatar: 'monkey-1', createdAt: 5, introMode: 'never', introSeenDay: null },
    ]);
    playSfx('tap');
    expect(player.play).not.toHaveBeenCalled();
  });

  it('turns speech off when saved that way', async () => {
    fakeSqlite.getAllAsync
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ value: '0' }])
      .mockResolvedValueOnce([]);
    const startup = await startApp();
    expect([startup.sfxOn, startup.speechOn]).toEqual([true, false]);
    expect(speechMock.stop).toHaveBeenCalled();
  });

  it('turns thrown values into messages', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom');
    expect(errorMessage('plain')).toBe('plain');
  });
});

describe('avatars and theme', () => {
  it('finds avatars by id and falls back to the first', () => {
    expect(AVATARS).toHaveLength(55);
    expect(avatarById('monkey-3').accessory).toBe('cap');
    expect(avatarById('missing')).toBe(AVATARS[0]);
  });

  it('defines the theme values', () => {
    expect(colors.banana).toMatch(/^#/);
    expect(radius.card).toBeGreaterThan(0);
    expect(fonts.big).toBeGreaterThan(fonts.body);
  });
});
