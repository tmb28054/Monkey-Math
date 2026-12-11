import React from 'react';
import { act, render, screen } from '@testing-library/react-native';
import { bodyMotion } from '../../src/intro/motion';
import { FIGURE_HEIGHT, CartoonMonkey } from '../../src/ui/cartoon';
import { avatarById } from '../../src/ui/avatars';
import { ofType } from './tree';

const advance = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const OBAN = avatarById('monkey-3');
/** The two mouths we can tell apart: wide open (cheer) and a closed smile (happy). */
const OPEN = 'M36 66 Q50 90 64 66 Z';
const SMILE = 'M37 67 Q50 80 63 67';
const SHUT_EYES = 'M32 47 Q38 52 44 47';

const paths = () => ofType(screen.toJSON() as never, 'RNSVGPath').map((p) => String(p.props.d));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('CartoonMonkey', () => {
  it('draws the head, two arms, two legs, a tail and a shadow by default', async () => {
    const view = await render(<CartoonMonkey avatar={OBAN} side={100} action="idle" mood="happy" />);
    for (const id of ['intro-arm-left', 'intro-arm-right', 'intro-leg-left', 'intro-leg-right', 'intro-tail']) {
      expect(screen.getByTestId(id)).toBeTruthy();
    }
    expect(screen.queryByTestId('intro-backpack')).toBeNull();
    expect(screen.queryByTestId('intro-banana')).toBeNull();
    expect(view.toJSON()).toBeTruthy();
    expect(paths()).toContain(SMILE);
    expect(FIGURE_HEIGHT).toBe(1.5);
  });

  it('shows only the head and arms without a body', async () => {
    await render(<CartoonMonkey avatar={OBAN} side={100} action="cheer" mood="think" body={false} backpack banana />);
    expect(screen.getByTestId('intro-arm-left')).toBeTruthy();
    expect(screen.queryByTestId('intro-leg-left')).toBeNull();
    expect(screen.queryByTestId('intro-tail')).toBeNull();
    // The backpack is worn on the body, so it goes too; the banana is held in a hand.
    expect(screen.queryByTestId('intro-backpack')).toBeNull();
    expect(screen.getByTestId('intro-banana')).toBeTruthy();
  });

  it('wears a backpack and holds a banana', async () => {
    await render(<CartoonMonkey avatar={OBAN} side={100} action="walk" mood="happy" backpack banana />);
    expect(screen.getByTestId('intro-backpack')).toBeTruthy();
    expect(screen.getByTestId('intro-banana')).toBeTruthy();
  });

  it('opens and closes its mouth while talking, and keeps its mood otherwise', async () => {
    await render(<CartoonMonkey avatar={OBAN} side={100} action="idle" mood="cheer" talking />);
    const seen = new Set<string>();
    for (let i = 0; i < 4; i += 1) {
      await advance(200);
      seen.add(paths().includes(OPEN) ? 'open' : paths().includes(SMILE) ? 'closed' : 'other');
    }
    expect([...seen].sort()).toEqual(['closed', 'open']);
  });

  it('keeps the mouth in its mood when not talking', async () => {
    await render(<CartoonMonkey avatar={OBAN} side={100} action="idle" mood="cheer" />);
    await advance(1000);
    expect(paths()).toContain(OPEN);
  });

  it('stops moving its mouth when it stops talking', async () => {
    const view = await render(<CartoonMonkey avatar={OBAN} side={100} action="idle" mood="happy" talking />);
    await advance(200);
    await view.rerender(<CartoonMonkey avatar={OBAN} side={100} action="idle" mood="happy" />);
    await advance(600);
    expect(paths()).toContain(SMILE);
    expect(paths()).not.toContain(OPEN);
  });

  it('blinks every few seconds, for a moment', async () => {
    await render(<CartoonMonkey avatar={OBAN} side={100} action="idle" mood="happy" />);
    expect(paths()).not.toContain(SHUT_EYES);
    await advance(2600);
    expect(paths()).toContain(SHUT_EYES);
    await advance(140);
    expect(paths()).not.toContain(SHUT_EYES);
  });

  it('stops blinking when it leaves the screen', async () => {
    const view = await render(<CartoonMonkey avatar={OBAN} side={100} action="idle" mood="happy" />);
    await advance(2600);
    await view.unmount();
    await advance(10_000);
    expect(screen.queryByTestId('intro-tail')).toBeNull();
  });

  it('moves its limbs to match the action', async () => {
    await render(<CartoonMonkey avatar={OBAN} side={100} action="wave" mood="happy" />);
    const m = bodyMotion('wave');
    const turn = (id: string) => {
      const style = screen.getByTestId(id).props.style as Array<Record<string, unknown>>;
      const transform = style.flatMap((s) => (s && 'transform' in s ? (s.transform as Array<Record<string, string>>) : []));
      return transform.find((t) => 'rotate' in t)?.rotate;
    };
    // The fake draws once, before any animation has started, so each limb is at its resting angle.
    expect(turn('intro-arm-right')).toBe(`${m.rightArm.rest}deg`);
    expect(turn('intro-arm-left')).toBe(`${m.leftArm.rest}deg`);
  });
});
