import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import App, { CREATE_FAILED } from '../../App';
import { seededRng } from '../../src/engine';
import * as services from '../../src/services';
import { Store } from '../../src/store/store';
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

async function startWith(names: string[] = [], settings = { sfxOn: true, speechOn: true }) {
  store = new Store(memoryDb(), () => Date.now(), () => `id-${Math.random()}`);
  await store.init();
  for (const name of names) {
    await store.createProfile(name, 'monkey-1');
  }
  startApp.mockResolvedValueOnce({
    services: { store, rng: seededRng(5) },
    profiles: await store.listProfiles(),
    ...settings,
  });
  const view = await render(<App />);
  await act(async () => undefined);
  await skipIntro();
  return view;
}

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
/** The Oban story plays at every start; these tests skip it. */
const skipIntro = () => press('Skip');

describe('starting up', () => {
  it('plays the Oban story first, while the database opens', async () => {
    const wait = deferred<services.Startup>();
    startApp.mockReturnValueOnce(wait.promise);
    await render(<App />);
    expect(screen.getByLabelText('Oban goes to Math School')).toBeTruthy();
    expect(startApp).toHaveBeenCalled();
  });

  it('shows a loading monkey after the story if the database is still opening', async () => {
    const wait = deferred<services.Startup>();
    startApp.mockReturnValueOnce(wait.promise);
    await render(<App />);
    await skipIntro();
    expect(screen.getByLabelText('Loading')).toBeTruthy();
  });

  it('explains when the app cannot start', async () => {
    startApp.mockRejectedValueOnce(new Error('disk is full'));
    await render(<App />);
    await act(async () => undefined);
    await skipIntro();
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
    await press('Play as Bobo');
    await press(/^Level 1,/);
    expect(screen.getByText('Level 1: Addition 0-9')).toBeTruthy();
    await press('Back');
    expect(screen.getByText('Hi Bobo!')).toBeTruthy();
    await press('Switch monkey');
    expect(screen.getByText('Tap your monkey to play')).toBeTruthy();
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
    await press('Play as Bobo');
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
    await fireEvent(screen.getByLabelText('Settings. Press and hold.'), 'longPress');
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
