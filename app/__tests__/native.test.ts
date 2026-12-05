/**
 * Tests for the thin wrappers around Expo native modules. The native modules
 * are replaced with fakes, so these run in Node.
 */

const speechCalls: Array<{ text: string; options: Record<string, () => void> }> = [];
const speechMock = {
  speak: jest.fn((text: string, options: Record<string, () => void>) => {
    speechCalls.push({ text, options });
  }),
  stop: jest.fn(),
};
jest.mock('expo-speech', () => speechMock);

const player = { seekTo: jest.fn(), play: jest.fn() };
const createAudioPlayer = jest.fn((_source: unknown) => player);
jest.mock('expo-audio', () => ({ createAudioPlayer: (s: unknown) => createAudioPlayer(s) }));

const fakeSqlite = {
  execAsync: jest.fn(async (_sql: string) => undefined),
  runAsync: jest.fn(async (_sql: string, _params: unknown[]) => undefined),
  getAllAsync: jest.fn(async (_sql: string, _params: unknown[]) => [{ value: 'x' }]),
  withTransactionAsync: jest.fn(async (fn: () => Promise<void>) => fn()),
};
const openDatabaseAsync = jest.fn(async (_name: string) => fakeSqlite);
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: (n: string) => openDatabaseAsync(n) }));

jest.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-1' }));

import { playSfx, setSfxEnabled } from '../src/audio/sfx';
import { setSpeechEnabled, speak, speechFailed, stopSpeaking } from '../src/audio/speech';
import { createServices, newId } from '../src/services';
import { openExpoDb } from '../src/store/expoDb';
import { AVATARS, avatarById } from '../src/ui/avatars';
import { colors, fonts, radius } from '../src/ui/theme';

beforeEach(() => {
  jest.clearAllMocks();
  speechCalls.length = 0;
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

  it('can stop speaking', () => {
    stopSpeaking();
    expect(speechMock.stop).toHaveBeenCalled();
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
    fakeSqlite.getAllAsync.mockResolvedValueOnce([]);
    const services = await createServices();
    expect(fakeSqlite.execAsync).toHaveBeenCalledWith(expect.stringContaining('CREATE TABLE IF NOT EXISTS profile'));
    expect(fakeSqlite.execAsync).toHaveBeenCalledWith(expect.stringContaining('DROP TABLE IF EXISTS outbox'));
    expect(await services.store.listProfiles()).toEqual([]);
    fakeSqlite.getAllAsync.mockResolvedValueOnce([]);
    const created = await services.store.createProfile('Bobo', 'monkey-1');
    expect(created.id).toBe('uuid-1');
    expect(created.createdAt).toBeGreaterThan(1_700_000_000_000);
    expect(services.rng.next()).toBeGreaterThanOrEqual(0);
  });
});

describe('avatars and theme', () => {
  it('finds avatars by id and falls back to the first', () => {
    expect(AVATARS).toHaveLength(6);
    expect(avatarById('monkey-3').accessory).toBe('cap');
    expect(avatarById('missing')).toBe(AVATARS[0]);
  });

  it('defines the theme values', () => {
    expect(colors.banana).toMatch(/^#/);
    expect(radius.card).toBeGreaterThan(0);
    expect(fonts.big).toBeGreaterThan(fonts.body);
  });
});
