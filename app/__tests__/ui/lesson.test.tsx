import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import * as sfx from '../../src/audio/sfx';
import { Frame, Visual } from '../../src/lessons';
import { avatarById } from '../../src/ui/avatars';
import { Celebration } from '../../src/ui/Celebration';
import { CONTINUE_PROMPT, LessonPlayer, MIN_VIEW_MS } from '../../src/ui/LessonPlayer';
import { colors } from '../../src/ui/theme';
import { StoryText, VisualView } from '../../src/ui/visuals';
import { flatStyle, ofType } from './tree';

const MONKEY = avatarById('monkey-1');

/** Render a visual and give it a width, as the tablet would. */
async function showVisual(visual: Visual, width = 600) {
  const view = await render(<VisualView visual={visual} />);
  await fireEvent.layout(screen.getByTestId('visual'), { width, height: 300, x: 0, y: 0 });
  return view;
}

describe('VisualView', () => {
  it('draws nothing until it knows its width', async () => {
    await render(<VisualView visual={{ kind: 'equation', lines: ['1 + 1'] }} />);
    expect(screen.queryByText('1 + 1')).toBeNull();
  });

  it('draws banana piles with bunches, crossed bananas and labels', async () => {
    const view = await showVisual({
      kind: 'bananas',
      groups: [
        { bunches: 1, ones: 3, crossed: 2, label: '13', tone: 'a' },
        { bunches: 0, ones: 0, crossed: 0, label: '0', tone: 'result' },
      ],
    });
    expect(screen.getByText('13')).toBeTruthy();
    expect(screen.getByText('none')).toBeTruthy();
    expect(JSON.stringify(view.toJSON())).toContain('"10"');
    // Two crossed bananas, each drawn with two red lines.
    expect(ofType(view.toJSON() as never, 'RNSVGLine')).toHaveLength(4);
    const badge = screen.getByText('0').parent;
    expect(flatStyle(badge?.props.style).backgroundColor).toBe(colors.tone.result);
  });

  it('draws hops forward with a tally', async () => {
    const view = await showVisual({ kind: 'hops', visited: [0, 7, 14], max: 21, direction: 'up', tally: '2 of 3 hops' });
    expect(screen.getByText('2 of 3 hops')).toBeTruthy();
    expect(screen.getByText('14')).toBeTruthy();
    const arcs = ofType(view.toJSON() as never, 'RNSVGPath').filter((p) => / Q[\d.]+ 54 /.test(String(p.props.d)));
    expect(arcs).toHaveLength(2);
  });

  it('draws hops backwards in another colour, without a tally', async () => {
    const up = await showVisual({ kind: 'hops', visited: [10, 5], max: 10, direction: 'up', tally: '' });
    const upArc = ofType(up.toJSON() as never, 'RNSVGPath').find((p) => / Q[\d.]+ 54 /.test(String(p.props.d)));
    const down = await showVisual({ kind: 'hops', visited: [10, 5], max: 10, direction: 'down', tally: '' });
    const downArc = ofType(down.toJSON() as never, 'RNSVGPath').find((p) => / Q[\d.]+ 54 /.test(String(p.props.d)));
    expect(JSON.stringify(downArc?.props.stroke)).not.toBe(JSON.stringify(upArc?.props.stroke));
    expect(screen.queryByText(/hop/)).toBeNull();
  });

  it('copes with an empty number line', async () => {
    await showVisual({ kind: 'hops', visited: [], max: 0, direction: 'up', tally: '' });
    expect(screen.getByTestId('visual')).toBeTruthy();
  });

  it('draws a factor tree and marks primes', async () => {
    await showVisual({
      kind: 'tree',
      rows: [
        [{ value: 12, prime: false }],
        [
          { value: 2, prime: true },
          { value: 6, prime: false },
        ],
      ],
    });
    expect(screen.getByText('Green numbers are prime.')).toBeTruthy();
    const color = (n: string) => flatStyle(screen.getByText(n).parent?.props.style).backgroundColor;
    expect(color('2')).toBe(colors.tone.result);
    expect(color('12')).toBe(colors.orangeSoft);
  });

  it('highlights the last line of working', async () => {
    await showVisual({ kind: 'equation', lines: ['14 × 5', '7 × 10 = 70'] });
    const size = (t: string) => flatStyle(screen.getByText(t).props.style).fontSize;
    expect(size('7 × 10 = 70')).toBe(40);
    expect(size('14 × 5')).toBe(24);
  });

  it('shows a story', async () => {
    await showVisual({
      kind: 'story',
      parts: [
        { text: 'Milo has ', number: false },
        { text: '3', number: true },
        { text: ' bananas.', number: false },
      ],
    });
    expect(screen.getByText('3')).toBeTruthy();
  });
});

describe('StoryText', () => {
  it('makes numbers bigger and highlighted', async () => {
    await render(
      <StoryText
        parts={[
          { text: 'Pick ', number: false },
          { text: '4', number: true },
        ]}
      />,
    );
    const number = flatStyle(screen.getByText('4').props.style);
    expect(number.fontSize).toBe(26 * 1.25);
    expect(number.backgroundColor).toBe(colors.banana);
  });
});

describe('Celebration', () => {
  const svgCount = (json: unknown) => ofType(json as never, 'RNSVGSvgView').length;

  it('shows the line with a cheering monkey and 12 falling bananas', async () => {
    const view = await render(<Celebration avatar={MONKEY} line="Good job!" />);
    expect(screen.getByText('Good job!')).toBeTruthy();
    expect(svgCount(view.toJSON())).toBe(1 + 12);
  });

  it('is bigger for finishing a level and shows extra content', async () => {
    const view = await render(
      <Celebration avatar={MONKEY} line="Level done!" big>
        <></>
      </Celebration>,
    );
    expect(svgCount(view.toJSON())).toBe(1 + 22);
    expect(flatStyle(screen.getByText('Level done!').props.style).fontSize).toBe(38);
  });

  it('stops its animations when it goes away', async () => {
    const view = await render(<Celebration avatar={MONKEY} line="Yes" />);
    await expect(view.unmount()).resolves.toBeUndefined();
  });
});

describe('LessonPlayer', () => {
  const frames: Frame[] = [
    { text: 'First', say: 'first frame', visual: { kind: 'equation', lines: ['1'] } },
    { text: 'Second', say: 'second frame', visual: { kind: 'equation', lines: ['2'] } },
  ];
  const playSfx = jest.spyOn(sfx, 'playSfx');

  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(Speech.speak).mockClear();
    playSfx.mockClear();
  });
  afterEach(() => {
    jest.useRealTimers();
    // Back to a voice that finishes at once (see setup.ts).
    jest.mocked(Speech.speak).mockImplementation((_t, options) => options?.onDone?.());
  });

  const advance = (ms: number) => act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

  it('reads the intro and each frame, then waits for Continue', async () => {
    const onDone = jest.fn();
    await render(<LessonPlayer lesson={frames} avatar={MONKEY} intro="Nice try!" onDone={onDone} />);
    await advance(0);
    expect(screen.getByText('First')).toBeTruthy();
    expect(jest.mocked(Speech.speak).mock.calls.map((c) => c[0])).toEqual(['Nice try!', 'first frame']);
    expect(playSfx).toHaveBeenCalledWith('hop');
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    await advance(700);
    expect(screen.getByText('Second')).toBeTruthy();
    await advance(700);
    // The answer stays up; nothing moves on by itself.
    expect(screen.getByText('Second')).toBeTruthy();
    expect(screen.queryByText('Tap to skip')).toBeNull();
    expect(jest.mocked(Speech.speak).mock.calls.at(-1)?.[0]).toBe(CONTINUE_PROMPT);
    await advance(60_000);
    expect(onDone).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('only moves on once, even if Continue is tapped twice', async () => {
    const onDone = jest.fn();
    await render(<LessonPlayer lesson={frames} avatar={MONKEY} intro="Hi" onDone={onDone} />);
    await advance(2000);
    const go = screen.getByRole('button', { name: 'Continue' });
    await fireEvent.press(go);
    await fireEvent.press(go);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shows the intro before the first frame', async () => {
    jest.mocked(Speech.speak).mockImplementationOnce(() => undefined);
    await render(<LessonPlayer lesson={frames} avatar={MONKEY} intro="Watch this" onDone={jest.fn()} />);
    expect(screen.getByText('Watch this')).toBeTruthy();
  });

  it('a tap skips to the answer after two seconds, and Continue still moves on', async () => {
    const onDone = jest.fn();
    jest.mocked(Speech.speak).mockImplementation(() => undefined); // a slow voice
    await render(<LessonPlayer lesson={frames} avatar={MONKEY} intro="Hi" onDone={onDone} />);
    const lesson = screen.getByLabelText('Lesson. Tap to skip.');
    await fireEvent.press(lesson);
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    await advance(MIN_VIEW_MS);
    await fireEvent.press(lesson);
    expect(screen.getByText('Second')).toBeTruthy();
    expect(screen.getByLabelText('Lesson finished')).toBeTruthy();
    // Tapping the picture again does nothing; only Continue moves on.
    await fireEvent.press(screen.getByLabelText('Lesson finished'));
    expect(onDone).not.toHaveBeenCalled();
    // The narration that was cut short never jumps back to an earlier frame.
    await advance(30_000);
    expect(screen.getByText('Second')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('stops quietly when closed in the middle', async () => {
    const onDone = jest.fn();
    const view = await render(<LessonPlayer lesson={frames} avatar={MONKEY} intro="Hi" onDone={onDone} />);
    await advance(0);
    await view.unmount();
    await advance(5000);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('does not finish when closed during the last pause', async () => {
    const onDone = jest.fn();
    const view = await render(<LessonPlayer lesson={frames} avatar={MONKEY} intro="Hi" onDone={onDone} />);
    await advance(0);
    await advance(700);
    expect(screen.getByText('Second')).toBeTruthy();
    await view.unmount();
    await advance(5000);
    expect(onDone).not.toHaveBeenCalled();
  });
});
