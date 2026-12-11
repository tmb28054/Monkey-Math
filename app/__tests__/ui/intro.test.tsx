import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import { playSfx } from '../../src/audio/sfx';
import { INTRO_SCENES } from '../../src/intro/script';
import { IntroScene } from '../../src/ui/IntroScene';
import { allNodes } from './tree';

// Sound effects are checked as calls, so nothing needs to play.
jest.mock('../../src/audio/sfx', () => ({ playSfx: jest.fn() }));

const advance = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

/** Words drawn inside an SVG are not Text elements, so look in the tree. */
const schoolText = () =>
  JSON.stringify(allNodes(screen.toJSON() as never).find((n) => n.props.testID === 'intro-school') ?? null);

async function showIntro(onDone = jest.fn()) {
  const view = await render(<IntroScene onDone={onDone} />);
  await fireEvent.layout(screen.getByTestId('intro'), { width: 800, height: 1200, x: 0, y: 0 });
  return { view, onDone };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(Speech.speak).mockClear();
  jest.mocked(playSfx).mockClear();
});
afterEach(() => {
  jest.useRealTimers();
  jest.mocked(Speech.speak).mockImplementation((_t, options) => options?.onDone?.());
});

it('draws nothing but the Skip button until it knows its size', async () => {
  await render(<IntroScene onDone={jest.fn()} />);
  expect(screen.queryByTestId('intro-oban')).toBeNull();
  expect(screen.getByRole('button', { name: 'Skip' })).toBeTruthy();
});

it('plays every scene in order, reading each aloud, then finishes', async () => {
  const { onDone } = await showIntro();
  for (const scene of INTRO_SCENES) {
    expect(screen.getByText(scene.caption)).toBeTruthy();
    expect(jest.mocked(Speech.speak).mock.calls.at(-1)?.[0]).toBe(scene.say);
    expect(onDone).not.toHaveBeenCalled();
    await advance(scene.minMs);
  }
  expect(onDone).toHaveBeenCalledTimes(1);
});

it('shows the right things in each scene', async () => {
  await showIntro();
  const has = (id: string) => screen.queryByTestId(id) !== null;
  // Wake: Oban in his tree, nothing in his hands, no school yet.
  expect(schoolText()).not.toContain('Math School');
  expect([has('intro-oban'), has('intro-backpack'), has('intro-banana'), has('intro-vine')]).toEqual([true, false, false, false]);
  await advance(INTRO_SCENES[0]!.minMs);
  // Pack: backpack and banana.
  expect([has('intro-backpack'), has('intro-banana'), has('intro-teacher')]).toEqual([true, true, false]);
  await advance(INTRO_SCENES[1]!.minMs);
  // Travel: vines and Math School appear.
  expect(has('intro-vine')).toBe(true);
  expect(schoolText()).toContain('Math School');
  expect(has('intro-teacher')).toBe(false);
  await advance(INTRO_SCENES[2]!.minMs);
  // School: the teacher waves.
  expect(has('intro-teacher')).toBe(true);
  await advance(INTRO_SCENES[3]!.minMs);
  // Together: banana eaten, backpack kept.
  expect([has('intro-backpack'), has('intro-banana')]).toEqual([true, false]);
});

it('plays a pop for the banana, a boing with each hop, the school bell and a cheer, each at its moment', async () => {
  await showIntro();
  const played = () => jest.mocked(playSfx).mock.calls.map(([name]) => name);
  expect(played()).toEqual([]);
  await advance(INTRO_SCENES[0]!.minMs);
  await advance(2199);
  expect(played()).toEqual([]);
  await advance(1);
  expect(played()).toEqual(['pop']);
  await advance(INTRO_SCENES[1]!.minMs - 2200);
  // Travel: a boing as Oban lands, every 800 ms, starting at 700 ms.
  await advance(700);
  expect(played()).toEqual(['pop', 'boing']);
  await advance(INTRO_SCENES[2]!.minMs - 700);
  expect(played()).toEqual(['pop', 'boing', 'boing', 'boing', 'boing', 'boing', 'boing']);
  await advance(INTRO_SCENES[3]!.minMs);
  expect(played().slice(7)).toEqual(['bell']);
  await advance(INTRO_SCENES[4]!.minMs);
  expect(played().slice(8)).toEqual(['complete']);
});

it('rings the school bell as Oban arrives, then lets it hang still', async () => {
  await showIntro();
  const bell = () => screen.queryByTestId('intro-bell');
  expect(bell()).toBeNull();
  await advance(INTRO_SCENES[0]!.minMs + INTRO_SCENES[1]!.minMs + INTRO_SCENES[2]!.minMs);
  expect(bell()).toBeTruthy();
  await advance(1600);
  expect(bell()).toBeTruthy();
  await advance(INTRO_SCENES[3]!.minMs - 1600);
  expect(screen.getByTestId('intro-teacher')).toBeTruthy();
});

it('moves the camera and keeps the scenery alive', async () => {
  await showIntro();
  for (const id of ['intro-camera', 'intro-sky', 'intro-sun', 'intro-sun-rays', 'intro-ground', 'intro-tree', 'intro-leaves', 'intro-butterfly']) {
    expect(screen.getAllByTestId(id).length).toBeGreaterThan(0);
  }
  expect(screen.getAllByTestId('intro-cloud')).toHaveLength(2);
  expect(screen.getAllByTestId('intro-hills')).toHaveLength(2);
  expect(screen.queryByTestId('intro-school')).toBeNull();
});

it('keeps each scene up for its minimum time even when the voice is quick', async () => {
  await showIntro();
  await advance(INTRO_SCENES[0]!.minMs - 100);
  expect(screen.getByText(INTRO_SCENES[0]!.caption)).toBeTruthy();
  await advance(100);
  expect(screen.getByText(INTRO_SCENES[1]!.caption)).toBeTruthy();
});

it('waits for a slow voice before moving on', async () => {
  let finishSpeech: () => void = () => undefined;
  jest.mocked(Speech.speak).mockImplementationOnce((_t, options) => {
    finishSpeech = () => options?.onDone?.();
  });
  await showIntro();
  await advance(INTRO_SCENES[0]!.minMs + 1000);
  expect(screen.getByText(INTRO_SCENES[0]!.caption)).toBeTruthy();
  await act(async () => finishSpeech());
  expect(screen.getByText(INTRO_SCENES[1]!.caption)).toBeTruthy();
});

it('Skip ends the story at once, and only once', async () => {
  const { onDone } = await showIntro();
  await advance(1000);
  const skip = screen.getByRole('button', { name: 'Skip' });
  await fireEvent.press(skip);
  await fireEvent.press(skip);
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(jest.mocked(Speech.stop)).toHaveBeenCalled();
});

it('does nothing more if it closes in the middle', async () => {
  const { view, onDone } = await showIntro();
  await advance(2000);
  await view.unmount();
  await advance(60_000);
  expect(onDone).not.toHaveBeenCalled();
});

it('finishes quietly if it closes during the last scene', async () => {
  const { view, onDone } = await showIntro();
  const allButLast = INTRO_SCENES.slice(0, -1).reduce((t, s) => t + s.minMs, 0);
  await advance(allButLast);
  expect(screen.getByText(INTRO_SCENES.at(-1)!.caption)).toBeTruthy();
  await view.unmount();
  await advance(60_000);
  expect(onDone).not.toHaveBeenCalled();
});
