import React from 'react';
import { processColor } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as sfx from '../../src/audio/sfx';
import { Banana, Bunch, Monkey } from '../../src/ui/art';
import { AVATARS, avatarById } from '../../src/ui/avatars';
import { Button, pressScale } from '../../src/ui/Button';
import { AnswerBox, MAX_DIGITS, NumberPad, PrimeTiles } from '../../src/ui/inputs';
import { colors } from '../../src/ui/theme';
import { flatStyle, ofType } from './tree';

const playSfx = jest.spyOn(sfx, 'playSfx');
beforeEach(() => playSfx.mockClear());

describe('art', () => {
  it.each(AVATARS.map((a) => [a.accessory, a]))('draws a monkey with %s', async (_name, avatar) => {
    const view = await render(<Monkey avatar={avatar} size={80} />);
    const svg = ofType(view.toJSON() as never, 'RNSVGSvgView')[0];
    expect(svg?.props.width).toBe(80);
    // Glasses replace the shiny eye highlights with smaller eyes.
    const eyes = ofType(view.toJSON() as never, 'RNSVGCircle').filter((c) => c.props.cy === 46 && c.props.r === 5);
    expect(eyes).toHaveLength(avatar.accessory === 'glasses' ? 0 : 2);
  });

  it('draws each mood with a different mouth and kind eyebrows', async () => {
    const shapes: string[] = [];
    for (const mood of ['happy', 'cheer', 'kind', 'think'] as const) {
      const view = await render(<Monkey avatar={avatarById('monkey-1')} mood={mood} />);
      const json = view.toJSON() as never;
      const paths = ofType(json, 'RNSVGPath').map((p) => String(p.props.d));
      const circles = ofType(json, 'RNSVGCircle').map((c) => `${c.props.cx},${c.props.cy},${c.props.r}`);
      shapes.push([...paths, ...circles].join('|'));
      expect(paths.some((d) => d.startsWith('M31 39'))).toBe(mood === 'kind');
    }
    expect(new Set(shapes).size).toBe(4);
  });

  it('never frowns: the kind face smiles and its brows rise towards the middle', async () => {
    const view = await render(<Monkey avatar={avatarById('monkey-1')} mood="kind" />);
    const paths = ofType(view.toJSON() as never, 'RNSVGPath').map((p) => String(p.props.d));
    const brow = paths.find((d) => d.startsWith('M31 39')) as string;
    const [, outerY, innerY] = brow.match(/M\d+ (\d+) L\d+ (\d+)/) ?? [];
    expect(Number(innerY)).toBeLessThan(Number(outerY));
    // A smile's control point sits below its ends (larger y).
    const mouth = paths.find((d) => d.startsWith('M41')) as string;
    const [, endY, ctrlY] = mouth.match(/M\d+ (\d+) Q\d+ (\d+)/) ?? [];
    expect(Number(ctrlY)).toBeGreaterThan(Number(endY));
  });

  it('can be drawn as a cartoon: outlined, looking sideways, and blinking', async () => {
    const monkey = avatarById('monkey-1');
    const head = (json: never) => ofType(json, 'RNSVGCircle').find((c) => c.props.r === 36);
    const plain = await render(<Monkey avatar={monkey} />);
    expect(head(plain.toJSON() as never)?.props.stroke).toBeUndefined();
    const inked = await render(<Monkey avatar={monkey} outline />);
    expect(head(inked.toJSON() as never)?.props.stroke).toEqual({ type: 0, payload: processColor(colors.ink) });
    // Pupils shift towards where the monkey looks; a blink swaps the eyes for closed arcs.
    const pupilX = (json: never) => ofType(json, 'RNSVGCircle').find((c) => c.props.cy === 46 && c.props.r === 5)?.props.cx;
    expect(pupilX((await render(<Monkey avatar={monkey} look={1} />)).toJSON() as never)).toBe(41);
    expect(pupilX((await render(<Monkey avatar={monkey} look={-1} />)).toJSON() as never)).toBe(35);
    for (const avatar of [monkey, avatarById('monkey-4')]) {
      const shut = await render(<Monkey avatar={avatar} blink />);
      const json = shut.toJSON() as never;
      expect(ofType(json, 'RNSVGPath').map((p) => String(p.props.d))).toContain('M32 47 Q38 52 44 47');
      expect(ofType(json, 'RNSVGCircle').filter((c) => c.props.cy === 46 && Number(c.props.r) <= 5)).toHaveLength(0);
    }
  });

  it('crosses out a banana', async () => {
    const plain = await render(<Banana />);
    expect(ofType(plain.toJSON() as never, 'RNSVGLine')).toHaveLength(0);
    const crossed = await render(<Banana crossed size={30} />);
    expect(ofType(crossed.toJSON() as never, 'RNSVGLine')).toHaveLength(2);
  });

  it('labels a bunch with 10', async () => {
    const view = await render(<Bunch />);
    expect(JSON.stringify(view.toJSON())).toContain('"10"');
    expect(ofType(view.toJSON() as never, 'RNSVGPath')).toHaveLength(3);
  });
});

describe('Button', () => {
  it('plays a tap and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Go" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(playSfx).toHaveBeenCalledWith('tap');
  });

  it('can be silent, has a label, and supports long press', async () => {
    const onLongPress = jest.fn();
    await render(<Button label="⌫" accessibilityLabel="Delete" silent onPress={jest.fn()} onLongPress={onLongPress} />);
    await fireEvent(screen.getByRole('button', { name: 'Delete' }), 'longPress');
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    expect(onLongPress).toHaveBeenCalled();
    expect(playSfx).not.toHaveBeenCalled();
  });

  it('uses white text on green and dims when disabled', async () => {
    await render(<Button label="Yes" tone="green" disabled onPress={jest.fn()} />);
    const button = screen.getByRole('button', { name: 'Yes' });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    expect(flatStyle(screen.getByText('Yes').props.style).color).toBe('#fff');
    expect(flatStyle(button.props.style).opacity).toBe(0.45);
  });

  it('shrinks while pressed', async () => {
    await render(<Button label="Hi" tone="plain" onPress={jest.fn()} />);
    const button = screen.getByRole('button', { name: 'Hi' });
    expect(flatStyle(button.props.style).transform).toEqual([{ scale: 1 }]);
    expect(pressScale(true)).toBe(0.96);
    expect(pressScale(false)).toBe(1);
    expect(flatStyle(screen.getByText('Hi').props.style).color).toBe(colors.ink);
  });
});

describe('NumberPad', () => {
  async function pad(value: string, disabled = false) {
    const onChange = jest.fn();
    const onSubmit = jest.fn();
    await render(<NumberPad value={value} onChange={onChange} onSubmit={onSubmit} disabled={disabled} />);
    const key = (name: string) => screen.getByRole('button', { name });
    return { onChange, onSubmit, key };
  }

  it('appends digits and replaces a lone zero', async () => {
    const a = await pad('1');
    await fireEvent.press(a.key('7'));
    expect(a.onChange).toHaveBeenLastCalledWith('17');
    const b = await pad('0');
    await fireEvent.press(b.key('5'));
    expect(b.onChange).toHaveBeenLastCalledWith('5');
    await fireEvent.press(b.key('0'));
    expect(b.onChange).toHaveBeenLastCalledWith('0');
  });

  it('is enabled unless told otherwise', async () => {
    await render(<NumberPad value="1" onChange={jest.fn()} onSubmit={jest.fn()} />);
    expect(screen.getByRole('button', { name: '5' }).props.accessibilityState).toMatchObject({ disabled: false });
  });

  it(`stops at ${MAX_DIGITS} digits`, async () => {
    const p = await pad('1234');
    await fireEvent.press(p.key('9'));
    expect(p.onChange).not.toHaveBeenCalled();
  });

  it('makes the Delete key red with white text, and says Delete on it', async () => {
    const p = await pad('4');
    const del = p.key('Delete');
    expect(flatStyle(del.props.style).backgroundColor).toBe(colors.red);
    // Two lines of text: no vertical padding, so neither line is cut off.
    expect(flatStyle(del.props.style).paddingVertical).toBe(0);
    expect(screen.getByText('⌫\nDelete')).toBeTruthy();
    expect(flatStyle(screen.getByText('⌫\nDelete').props.style).color).toBe('#fff');
  });
  it('deletes the last digit and submits', async () => {
    const p = await pad('42');
    await fireEvent.press(p.key('Delete'));
    expect(p.onChange).toHaveBeenCalledWith('4');
    await fireEvent.press(p.key('Go'));
    expect(p.onSubmit).toHaveBeenCalled();
  });

  it('disables Go and Delete when empty, and everything when disabled', async () => {
    const empty = await pad('');
    expect(empty.key('Go').props.accessibilityState).toMatchObject({ disabled: true });
    expect(empty.key('Delete').props.accessibilityState).toMatchObject({ disabled: true });
    const off = await pad('3', true);
    expect(off.key('5').props.accessibilityState).toMatchObject({ disabled: true });
  });
});

describe('PrimeTiles', () => {
  async function tiles(chosen: number[], n = 12) {
    const onChange = jest.fn();
    const onSubmit = jest.fn();
    await render(<PrimeTiles n={n} chosen={chosen} onChange={onChange} onSubmit={onSubmit} />);
    return { onChange, onSubmit, key: (name: string) => screen.getByRole('button', { name }) };
  }

  it('offers primes up to half the number and builds a list', async () => {
    const t = await tiles([2]);
    expect(screen.queryByRole('button', { name: '7' })).toBeNull();
    await fireEvent.press(t.key('3'));
    expect(t.onChange).toHaveBeenCalledWith([2, 3]);
    await fireEvent.press(t.key('Remove last'));
    expect(t.onChange).toHaveBeenLastCalledWith([]);
    await fireEvent.press(t.key('Go'));
    expect(t.onSubmit).toHaveBeenCalled();
  });

  it('allows at most six tiles and needs one to submit', async () => {
    const full = await tiles([2, 2, 2, 2, 2, 2], 50);
    expect(full.key('5').props.accessibilityState).toMatchObject({ disabled: true });
    const empty = await tiles([]);
    expect(empty.key('Go').props.accessibilityState).toMatchObject({ disabled: true });
  });
});

describe('AnswerBox', () => {
  it('shows the answer or a placeholder', async () => {
    await render(<AnswerBox text="12" placeholder="?" />);
    expect(screen.getByLabelText('Your answer 12')).toBeTruthy();
    await render(<AnswerBox text="" placeholder="?" />);
    expect(screen.getByLabelText('Your answer is empty')).toBeTruthy();
    expect(flatStyle(screen.getByText('?').props.style).color).toBe(colors.locked);
  });
});
