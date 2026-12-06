import React from 'react';
import { Dimensions } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import { ENCOURAGE, PRAISE } from '../../src/audio/praise';
import * as sfx from '../../src/audio/sfx';
import { QuestionSource, generateQuestion, seededRng } from '../../src/engine';
import { LEVEL_COUNT } from '../../src/engine/levels';
import { Question } from '../../src/engine/types';
import { Services } from '../../src/services';
import { LevelState, Profile, Store } from '../../src/store/store';
import { PlayScreen } from '../../src/ui/PlayScreen';
import { memoryDb } from '../memoryDb';

const playSfx = jest.spyOn(sfx, 'playSfx');
const next = jest.spyOn(QuestionSource.prototype, 'next');

let profile: Profile;
let services: Services;

/** The questions the screen will ask, in order. */
function script(...questions: Question[]) {
  next.mockReset();
  for (const q of questions) {
    next.mockReturnValueOnce(q);
  }
  next.mockImplementation(() => generateQuestion(1, seededRng(99)));
}

/** A plain number question with a known answer. */
function sum(a: number, b: number, level = 1): Question {
  return { ...generateQuestion(1, seededRng(1)), level, op: 'add', operands: [a, b], prompt: `${a} + ${b} = ?`, spoken: `${a} plus ${b}`, answer: a + b, key: `add:${a}+${b}`, story: undefined };
}

async function stateOf(level: number): Promise<LevelState> {
  return (await services.store.levelStates(profile.id))[level - 1] as LevelState;
}

async function play(level: number, overrides: Partial<{ onExit: () => void; onNextLevel: (l: number) => void }> = {}) {
  const handlers = { onExit: jest.fn(), onNextLevel: jest.fn(), ...overrides };
  const view = await render(
    <PlayScreen services={services} profile={profile} level={level} state={await stateOf(level)} {...handlers} />,
  );
  return { ...handlers, view };
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
async function type(answer: number) {
  for (const digit of String(answer)) {
    await press(digit);
  }
  await press('Go');
}
const advance = (ms: number) => act(async () => {
  await jest.advanceTimersByTimeAsync(ms);
});

beforeEach(async () => {
  jest.useFakeTimers();
  playSfx.mockClear();
  jest.mocked(Speech.speak).mockClear();
  const store = new Store(memoryDb(), () => Date.now(), () => `id-${Math.random()}`);
  await store.init();
  services = { store, rng: seededRng(7) };
  profile = await store.createProfile('Bobo', 'monkey-2');
});
afterEach(() => jest.useRealTimers());

it('reads the question, praises a right answer, then asks the next one', async () => {
  script(sum(3, 4), sum(5, 1));
  await play(1);
  expect(screen.getByText('3 + 4 = ?')).toBeTruthy();
  expect(jest.mocked(Speech.speak).mock.calls[0]?.[0]).toBe('3 plus 4');
  expect(screen.getByLabelText('0 of 11 correct')).toBeTruthy();
  await press('7');
  expect(screen.getByLabelText('Your answer 7')).toBeTruthy();
  await press('Go');
  expect(playSfx).toHaveBeenCalledWith('correct');
  expect(PRAISE.some((line) => screen.queryByText(line))).toBe(true);
  expect(screen.getByLabelText('1 of 11 correct')).toBeTruthy();
  expect((await stateOf(1)).correctCount).toBe(1);
  await advance(400);
  expect(screen.getByText('5 + 1 = ?')).toBeTruthy();
  expect(screen.getByLabelText('Your answer is empty')).toBeTruthy();
});

it('teaches after a wrong answer, then moves on', async () => {
  script(sum(2, 2), sum(1, 1));
  await play(1);
  await type(5);
  expect(playSfx).toHaveBeenCalledWith('oops');
  const spoken = jest.mocked(Speech.speak).mock.calls.map((c) => c[0]);
  expect(spoken.some((text) => ENCOURAGE.includes(text))).toBe(true);
  expect(screen.getByLabelText('Lesson. Tap to skip.')).toBeTruthy();
  expect((await stateOf(1)).answers).toBe(1);
  await advance(60_000);
  // The lesson waits for the child before the next problem.
  expect(screen.queryByText('1 + 1 = ?')).toBeNull();
  await press('Continue');
  expect(screen.getByText('1 + 1 = ?')).toBeTruthy();
});

it('can hear the question again and go back', async () => {
  script(sum(6, 2));
  const { onExit } = await play(1);
  await press('Hear the question again');
  expect(jest.mocked(Speech.speak)).toHaveBeenLastCalledWith('6 plus 2', expect.anything());
  await press('Back');
  expect(onExit).toHaveBeenCalled();
});

it('celebrates finishing a level and offers the next level or the map', async () => {
  for (let i = 0; i < 10; i += 1) {
    await services.store.recordAnswer(profile.id, sum(1, 1), true);
  }
  script(sum(4, 4));
  const { onNextLevel, onExit } = await play(1);
  expect(screen.getByLabelText('10 of 11 correct')).toBeTruthy();
  await type(8);
  expect(screen.getByText('You finished level 1! Great job!')).toBeTruthy();
  expect(playSfx).toHaveBeenCalledWith('complete');
  await press('Level 2');
  expect(onNextLevel).toHaveBeenCalledWith(2);
  await press('Level map');
  expect(onExit).toHaveBeenCalled();
});

it('offers only the map after the last level', async () => {
  for (let i = 0; i < 10; i += 1) {
    await services.store.recordAnswer(profile.id, { ...sum(1, 1), level: LEVEL_COUNT }, true);
  }
  script({ ...generateQuestion(LEVEL_COUNT, seededRng(3)), operands: [6, 5], op: 'mul', answer: 30, prompt: '6 × 5 = ?' });
  await play(LEVEL_COUNT);
  await type(30);
  expect(screen.getByText(`You finished level ${LEVEL_COUNT}! Great job!`)).toBeTruthy();
  expect(screen.queryByRole('button', { name: `Level ${LEVEL_COUNT + 1}` })).toBeNull();
  expect(screen.getByRole('button', { name: 'Level map' })).toBeTruthy();
});

it('starts the progress bar empty when replaying a finished level', async () => {
  for (let i = 0; i < 11; i += 1) {
    await services.store.recordAnswer(profile.id, sum(1, 1), true);
  }
  script(sum(1, 2));
  await play(1);
  expect(screen.getByLabelText('0 of 11 correct')).toBeTruthy();
});

it('answers prime levels with prime tiles', async () => {
  const twelve = { ...generateQuestion(14, seededRng(1)), operands: [12], answer: [2, 2, 3], prompt: '12 = ?' };
  script(twelve, twelve);
  await play(14);
  expect(screen.getByLabelText('Your answer is empty')).toBeTruthy();
  await press('2');
  await press('2');
  await press('3');
  expect(screen.getByLabelText('Your answer 2 × 2 × 3')).toBeTruthy();
  await press('Go');
  expect(playSfx).toHaveBeenCalledWith('correct');
});

it('shows story questions smaller in landscape', async () => {
  const story = generateQuestion(7, seededRng(4));
  script(story, story);
  const number = (story.story ?? []).find((p) => p.number)?.text as string;
  Dimensions.set({ window: { width: 800, height: 1280, scale: 1, fontScale: 1 }, screen: { width: 800, height: 1280, scale: 1, fontScale: 1 } });
  const portrait = await play(7);
  const portraitSize = screen.getAllByText(number)[0]?.props.style;
  await portrait.view.unmount();
  Dimensions.set({ window: { width: 1280, height: 800, scale: 1, fontScale: 1 }, screen: { width: 1280, height: 800, scale: 1, fontScale: 1 } });
  await play(7);
  const landscapeSize = screen.getAllByText(number)[0]?.props.style;
  expect(JSON.stringify(landscapeSize)).toContain(String(24 * 1.25));
  expect(JSON.stringify(portraitSize)).toContain(String(26 * 1.25));
  expect(screen.getByLabelText(story.spoken)).toBeTruthy();
});

it('uses the compact layout on a phone so Go stays on screen', async () => {
  Dimensions.set({ window: { width: 411, height: 731, scale: 2.625, fontScale: 1 }, screen: { width: 411, height: 731, scale: 2.625, fontScale: 1 } });
  script(sum(2, 3));
  await play(1);
  const go = screen.getByRole('button', { name: 'Go' });
  const style = Object.assign({}, ...[go.props.style].flat(3).filter(Boolean));
  expect(style.height).toBe(60);
  // Narrow keys drop the button's side padding so the whole word "Go" fits.
  expect(style.paddingHorizontal).toBe(0);
  await type(5);
  expect(playSfx).toHaveBeenCalledWith('correct');
  await advance(400);
  await act(async () => {
    Dimensions.set({ window: { width: 800, height: 1280, scale: 1, fontScale: 1 }, screen: { width: 800, height: 1280, scale: 1, fontScale: 1 } });
  });
});

describe('timing edges', () => {
  function holdRecord() {
    let release: () => void = () => undefined;
    const real = services.store.recordAnswer.bind(services.store);
    const spy = jest.spyOn(services.store, 'recordAnswer').mockImplementation(
      (...args) =>
        new Promise((resolve) => {
          release = () => void real(...args).then(resolve);
        }),
    );
    return { spy, release: () => act(async () => release()) };
  }

  it('ignores a second tap on Go while the first answer is saving', async () => {
    script(sum(1, 1));
    await play(1);
    const hold = holdRecord();
    await press('2');
    await press('Go');
    await press('Go');
    expect(hold.spy).toHaveBeenCalledTimes(1);
    await hold.release();
    expect((await stateOf(1)).answers).toBe(1);
  });

  it('does nothing if the screen closes while an answer is saving', async () => {
    script(sum(1, 1));
    const { view } = await play(1);
    const hold = holdRecord();
    await press('2');
    await press('Go');
    await view.unmount();
    await hold.release();
    expect(playSfx).not.toHaveBeenCalledWith('correct');
  });

  it('does not ask again if the screen closes during the praise', async () => {
    script(sum(1, 1));
    const { view } = await play(1);
    await type(2);
    const calls = next.mock.calls.length;
    await view.unmount();
    await advance(1000);
    expect(next.mock.calls.length).toBe(calls);
  });
});
