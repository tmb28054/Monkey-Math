import { Frame, Lesson } from './types';

function hopFrame(
  text: string,
  say: string,
  visited: number[],
  max: number,
  direction: 'up' | 'down',
  tally: string,
): Frame {
  return { text, say, visual: { kind: 'hops', visited, max, direction, tally } };
}

/** Level 7: count by `step` from the number before the blank to the missing number. */
export function skipCount(step: number, startMultiple: number, missing: number): Lesson {
  const termAt = (i: number): number => (startMultiple + i) * step;
  const answer = termAt(missing);
  const max = 10 * step;
  // With nothing before the blank, count up from the term that would come before it.
  const startValue = missing === 0 ? termAt(-1) : termAt(0);
  const frames: Lesson = [
    hopFrame(`Count by ${step}`, `Let's count by ${step}.`, [startValue], max, 'up', ''),
  ];
  const path: number[] = [startValue];
  for (let i = missing === 0 ? 0 : 1; i <= missing; i += 1) {
    const from = path[path.length - 1] as number;
    const to = termAt(i);
    path.push(to);
    frames.push(
      hopFrame(`${from} + ${step} = ${to}`, `${from} plus ${step} is ${to}.`, [...path], max, 'up', `+${step}`),
    );
  }
  frames.push(
    hopFrame(`The missing number is ${answer}`, `The missing number is ${answer}.`, [...path], max, 'up', `+${step}`),
  );
  return frames;
}

/** Level 8: a times b is `small` hops of `large`. */
export function mulCount(a: number, b: number): Lesson {
  const large = Math.max(a, b);
  const small = Math.min(a, b);
  const total = a * b;
  if (small === 0) {
    return [
      hopFrame(`${a} × ${b}`, `${a} times ${b} means ${small} hops. No hops means we stay at zero.`, [0], Math.max(large, 1), 'up', ''),
      hopFrame(`${a} × ${b} = 0`, `${a} times ${b} equals zero.`, [0], Math.max(large, 1), 'up', ''),
    ];
  }
  const frames: Lesson = [
    hopFrame(
      `${a} × ${b}`,
      `${a} times ${b} means ${small} hops of ${large}. Let's count by ${large}.`,
      [0],
      total,
      'up',
      `0 of ${small} hops`,
    ),
  ];
  const path: number[] = [0];
  for (let hop = 1; hop <= small; hop += 1) {
    path.push(hop * large);
    frames.push(
      hopFrame(`${hop * large}`, `${hop * large}.`, [...path], total, 'up', `${hop} of ${small} hops`),
    );
  }
  frames.push(
    hopFrame(`${a} × ${b} = ${total}`, `${a} times ${b} equals ${total}.`, [...path], total, 'up', `${small} of ${small} hops`),
  );
  return frames;
}

/** Level 9: count backwards from the dividend by the divisor to reach zero. */
export function divCount(dividend: number, divisor: number): Lesson {
  const quotient = dividend / divisor;
  const frames: Lesson = [
    hopFrame(
      `${dividend} ÷ ${divisor}`,
      `${dividend} divided by ${divisor} asks how many hops of ${divisor} fit. Let's count backwards from ${dividend}.`,
      [dividend],
      Math.max(dividend, 1),
      'down',
      '0 hops',
    ),
  ];
  const path: number[] = [dividend];
  for (let hop = 1; hop <= quotient; hop += 1) {
    path.push(dividend - hop * divisor);
    frames.push(
      hopFrame(`${dividend - hop * divisor}`, `${dividend - hop * divisor}.`, [...path], Math.max(dividend, 1), 'down', `${hop} ${hop === 1 ? 'hop' : 'hops'}`),
    );
  }
  frames.push(
    hopFrame(
      `${dividend} ÷ ${divisor} = ${quotient}`,
      `We reached zero after ${quotient} ${quotient === 1 ? 'hop' : 'hops'}. ${dividend} divided by ${divisor} equals ${quotient}.`,
      [...path],
      Math.max(dividend, 1),
      'down',
      `${quotient} ${quotient === 1 ? 'hop' : 'hops'}`,
    ),
  );
  return frames;
}
