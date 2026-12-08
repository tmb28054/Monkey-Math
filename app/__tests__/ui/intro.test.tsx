import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import { INTRO_SCENES } from '../../src/intro/script';
import { IntroScene } from '../../src/ui/IntroScene';
import { allNodes } from './tree';

const advance = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

/** Words drawn inside the SVG background are not Text elements, so look in the tree. */
const backgroundText = () =>
  JSON.stringify(allNodes(screen.toJSON() as never).find((n) => n.props.testID === 'intro-background'));

async function showIntro(onDone = jest.fn()) {
  const view = await render(<IntroScene onDone={onDone} />);
  await fireEvent.layout(screen.getByTestId('intro'), { width: 800, height: 1200, x: 0, y: 0 });
  return { view, onDone };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(Speech.speak).mockClear();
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
  expect(backgroundText()).not.toContain('Math School');
  expect([has('intro-oban'), has('intro-backpack'), has('intro-banana'), has('intro-vine')]).toEqual([true, false, false, false]);
  await advance(INTRO_SCENES[0]!.minMs);
  // Pack: backpack and banana.
  expect([has('intro-backpack'), has('intro-banana'), has('intro-teacher')]).toEqual([true, true, false]);
  await advance(INTRO_SCENES[1]!.minMs);
  // Travel: vines and Math School appear.
  expect(has('intro-vine')).toBe(true);
  expect(backgroundText()).toContain('Math School');
  expect(has('intro-teacher')).toBe(false);
  await advance(INTRO_SCENES[2]!.minMs);
  // School: the teacher waves.
  expect(has('intro-teacher')).toBe(true);
  await advance(INTRO_SCENES[3]!.minMs);
  // Together: banana eaten, backpack kept.
  expect([has('intro-backpack'), has('intro-banana')]).toEqual([true, false]);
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
