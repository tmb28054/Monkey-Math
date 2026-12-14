import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import App, { CREATE_FAILED } from '../../App';
import { seededRng } from '../../src/engine';
import * as services from '../../src/services';
import { Store } from '../../src/store/store';
import { IntroMode, localDay } from '../../src/intro/schedule';
import { memoryDb } from '../memoryDb';

const startApp = jest.spyOn(services, 'startApp');
let store: Store;

function deferred<T>() {
  let resolve: (v: T) => void = () => undefined;
  let reject: (e: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function startWith(
  names: string[] = [],
  settings = { sfxOn: true, speechOn: true },
  intro?: { mode: IntroMode; seenDay: string },
) {
  store = new Store(memoryDb(), () => Date.now(), () => `id-${Math.random()}`);
  await store.init();
  for (const name of names) {
    const p = await store.createProfile(name, 'monkey-1');
    if (intro) {
      await store.setIntroMode(p.id, intro.mode);
      await store.markIntroSeen(p.id, intro.seenDay);
    }
  }
  startApp.mockResolvedValueOnce({
    services: { store, rng: seededRng(5) },
    profiles: await store.listProfiles(),
    ...settings,
  });
  const view = await render(<App />);
  await act(async () => undefined);
  return view;
}

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
/** The Oban story plays after a monkey is picked (by default); most tests skip it. */
const skipIntro = () => press('Skip');
const playAs = async (name: string) => {
  await press(`Play as ${name}`);
  await skipIntro();
};
const openSettings = () => fireEvent(screen.getByLabelText('Settings. Press and hold.'), 'longPress');

describe('starting up', () => {
  it('shows a loading monkey while the database opens', async () => {
    const wait = deferred<services.Startup>();
    startApp.mockReturnValueOnce(wait.promise);
    await render(<App />);
    expect(screen.getByLabelText('Loading')).toBeTruthy();
    expect(screen.queryByLabelText('Oban goes to Math School')).toBeNull();
    expect(startApp).toHaveBeenCalled();
  });

  it('explains when the app cannot start', async () => {
    startApp.mockRejectedValueOnce(new Error('disk is full'));
    await render(<App />);
    await act(async () => undefined);
    expect(screen.getByText('Oops, Oban Learns Math could not start.')).toBeTruthy();
    expect(screen.getByText('disk is full')).toBeTruthy();
  });

  it('ignores a late start or failure after the app closed', async () => {
    const ok = deferred<services.Startup>();
    startApp.mockReturnValueOnce(ok.promise);
    const first = await render(<App />);
    await first.unmount();
    const bad = deferred<services.Startup>();
    startApp.mockReturnValueOnce(bad.promise);
    const second = await render(<App />);
    await second.unmount();
    await act(async () => {
      ok.resolve({} as services.Startup);
      bad.reject(new Error('late'));
    });
    expect(screen.queryByText('late')).toBeNull();
  });
});

describe('using the app', () => {
  it('creates the first monkey and goes to its level map', async () => {
    await startWith();
    await fireEvent.changeText(screen.getByLabelText('Nickname'), 'Kiki');
    await press("Let's go!");
    expect(screen.getByLabelText('Oban goes to Math School')).toBeTruthy();
    await skipIntro();
    expect(screen.getByText('Hi Kiki!')).toBeTruthy();
    expect((await store.listProfiles()).map((p) => p.nickname)).toEqual(['Kiki']);
  });

  it('shows why a name is refused, and a kind message for other errors', async () => {
    await startWith(['Bobo']);
    await press('Add a monkey');
    await fireEvent.changeText(screen.getByLabelText('Nickname'), 'bobo');
    await press("Let's go!");
    expect(screen.getByText('That name is already used on this tablet')).toBeTruthy();
    jest.spyOn(store, 'createProfile').mockRejectedValueOnce(new Error('database locked'));
    await fireEvent.changeText(screen.getByLabelText('Nickname'), 'Pip');
    await press("Let's go!");
    expect(screen.getByText(CREATE_FAILED)).toBeTruthy();
  });

  it('plays a level, goes back to the map, and switches monkey', async () => {
    await startWith(['Bobo']);
    await playAs('Bobo');
    await press(/^Level 1,/);
    expect(screen.getByText('Level 1: Addition 0-9')).toBeTruthy();
    await press('Back');
    expect(screen.getByText('Hi Bobo!')).toBeTruthy();
    await press('Switch monkey');
    expect(screen.getByText('Tap your monkey to play')).toBeTruthy();
  });

  it('changes the face from the level map and remembers it', async () => {
    await startWith(['Bobo']);
    await playAs('Bobo');
    await press('Change face');
    await press('Wizard monkey');
    expect(screen.getByText('Hi Bobo!')).toBeTruthy();
    expect(screen.queryByText('Pick your face')).toBeNull();
    const [bobo] = await store.listProfiles();
    expect(bobo?.avatar).toBe('monkey-11');
    await press('Switch monkey');
    expect(screen.getByRole('button', { name: 'Play as Bobo' })).toBeTruthy();
  });

  it('moves straight on to the next level after finishing one', async () => {
    await startWith(['Bobo']);
    const [bobo] = await store.listProfiles();
    jest.useFakeTimers();
    const question = { level: 1, op: 'add' as const, operands: [1, 1], prompt: '1 + 1 = ?', spoken: '1 plus 1', answer: 2, key: 'add:1+1', id: 'q' };
    for (let i = 0; i < 10; i += 1) {
      await store.recordAnswer((bobo as { id: string }).id, question, true);
    }
    const next = jest.spyOn(require('../../src/engine/source').QuestionSource.prototype, 'next').mockReturnValue(question);
    await playAs('Bobo');
    await press(/^Level 1,/);
    await press('2');
    await press('Go');
    await press('Level 2');
    expect(screen.getByText('Level 2: Subtraction 0-9')).toBeTruthy();
    next.mockRestore();
    jest.useRealTimers();
  });

  it('removes a monkey after asking', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await startWith(['Bobo', 'Zuri']);
    await fireEvent(screen.getByRole('button', { name: 'Play as Bobo' }), 'longPress');
    const buttons = alert.mock.calls[0]?.[2] as Array<{ onPress?: () => void }>;
    await act(async () => buttons[1]?.onPress?.());
    expect(screen.queryByRole('button', { name: 'Play as Bobo' })).toBeNull();
    expect((await store.listProfiles()).map((p) => p.nickname)).toEqual(['Zuri']);
  });

  it('saves sound and speech settings', async () => {
    await startWith(['Bobo'], { sfxOn: false, speechOn: true });
    await openSettings();
    expect(screen.getByLabelText('Sound effects').props.value).toBe(false);
    await fireEvent(screen.getByLabelText('Sound effects'), 'valueChange', true);
    await fireEvent(screen.getByLabelText('Read aloud'), 'valueChange', false);
    await act(async () => undefined);
    expect(await store.getKv('sfx_on')).toBe('1');
    expect(await store.getKv('speech_on')).toBe('0');
    await fireEvent(screen.getByLabelText('Sound effects'), 'valueChange', false);
    await fireEvent(screen.getByLabelText('Read aloud'), 'valueChange', true);
    await act(async () => undefined);
    expect(await store.getKv('sfx_on')).toBe('0');
    expect(await store.getKv('speech_on')).toBe('1');
    await press('Close');
    expect(screen.queryByText('Settings')).toBeNull();
  });
});

describe("Oban's story setting", () => {
  const story = () => screen.queryByLabelText('Oban goes to Math School');

  it('plays every time by default and remembers the day it was seen', async () => {
    await startWith(['Bobo']);
    await press('Play as Bobo');
    expect(story()).toBeTruthy();
    await skipIntro();
    expect(screen.getByText('Hi Bobo!')).toBeTruthy();
    const [bobo] = await store.listProfiles();
    expect(bobo?.introSeenDay).toBe(localDay(Date.now()));
    await press('Switch monkey');
    await press('Play as Bobo');
    expect(story()).toBeTruthy();
  });

  it('plays once a day: not again after it was seen today', async () => {
    await startWith(['Bobo'], undefined, { mode: 'daily', seenDay: localDay(Date.now()) });
    await press('Play as Bobo');
    expect(story()).toBeNull();
    expect(screen.getByText('Hi Bobo!')).toBeTruthy();
  });

  it('plays once a day: again on a new day', async () => {
    await startWith(['Bobo'], undefined, { mode: 'daily', seenDay: '2000-01-01' });
    await press('Play as Bobo');
    expect(story()).toBeTruthy();
  });

  it('never plays when set to Never', async () => {
    await startWith(['Bobo'], undefined, { mode: 'never', seenDay: '2000-01-01' });
    await press('Play as Bobo');
    expect(story()).toBeNull();
    expect(screen.getByText('Hi Bobo!')).toBeTruthy();
  });

  it('is chosen per child in Settings and saved', async () => {
    await startWith(['Bobo', 'Zuri']);
    await openSettings();
    await press('Zuri: Never');
    await act(async () => undefined);
    expect(screen.getByRole('button', { name: 'Zuri: Never' }).props.accessibilityState).toMatchObject({ selected: true });
    const modes = Object.fromEntries((await store.listProfiles()).map((p) => [p.nickname, p.introMode]));
    expect(modes).toEqual({ Bobo: 'always', Zuri: 'never' });
    await press('Close');
    await press('Play as Zuri');
    expect(story()).toBeNull();
    expect(screen.getByText('Hi Zuri!')).toBeTruthy();
  });
});
