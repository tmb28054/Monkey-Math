import { isPrime, primeFactors } from '../engine/levels';
import { Frame, Lesson, TreeNode } from './types';

function eq(text: string, say: string, lines: string[]): Frame {
  return { text, say, visual: { kind: 'equation', lines } };
}

/** Only called for composite numbers, which always have a prime factor. */
function smallestPrimeFactor(n: number): number {
  return primeFactors(n)[0] as number;
}

function treeNode(value: number): TreeNode {
  return { value, prime: isPrime(value) };
}

/** Levels 10 and 11: split a number into two factors until only primes are left. */
export function primeTree(n: number): Lesson {
  if (!Number.isInteger(n) || n < 2) {
    // 1 has no prime factors, and splitting it would never end.
    throw new RangeError(`primeTree needs a whole number of at least 2, got ${n}`);
  }
  const frames: Lesson = [];
  let row: TreeNode[] = [treeNode(n)];
  const rows: TreeNode[][] = [row];
  frames.push({
    text: `${n}`,
    say: `Let's break ${n} into prime numbers. A prime number can only be divided by one and itself.`,
    visual: { kind: 'tree', rows: [row] },
  });
  while (row.some((node) => !node.prime)) {
    const next: TreeNode[] = [];
    const splits: string[] = [];
    for (const node of row) {
      if (node.prime) {
        next.push(node);
      } else {
        const p = smallestPrimeFactor(node.value);
        next.push(treeNode(p), treeNode(node.value / p));
        splits.push(`${p} times ${node.value / p} makes ${node.value}`);
      }
    }
    row = next;
    rows.push(row);
    frames.push({
      text: row.map((node) => node.value).join(' × '),
      say: `${splits.join('. ')}.`,
      visual: { kind: 'tree', rows: rows.map((r) => [...r]) },
    });
  }
  const primes = primeFactors(n);
  frames.push({
    text: `${n} = ${primes.join(' × ')}`,
    say: `Only primes are left. ${n} is ${primes.join(' times ')}.`,
    visual: { kind: 'tree', rows: rows.map((r) => [...r]) },
  });
  return frames;
}

function endsWithZero(n: number): boolean {
  return n > 0 && n % 10 === 0;
}

function sayNumber(n: number): string {
  return String(n);
}

/** Working for an easy multiplication where one factor is a multiple of 10. */
function tensTimes(small: number, tens: number): Lesson {
  const base = tens / 10;
  const easy = small * base;
  return [
    eq(`${small} × ${tens}`, `Now ${small} times ${tens} is easy. First do ${small} times ${base}.`, [
      `${small} × ${tens}`,
      `${small} × ${base} = ${easy}`,
    ]),
    eq(`${small} × ${tens} = ${easy * 10}`, `Then put a zero on the end. ${small} times ${tens} equals ${easy * 10}.`, [
      `${small} × ${tens}`,
      `${small} × ${base} = ${easy}`,
      `${easy} with a 0 on the end = ${easy * 10}`,
    ]),
  ];
}

/** Halve one factor and double the other until one factor is a multiple of 10. */
function halveDoubleSteps(a: number, b: number): Array<[number, number]> | null {
  const steps: Array<[number, number]> = [];
  let x = a;
  let y = b;
  for (let i = 0; i < 5; i += 1) {
    if (endsWithZero(x) || endsWithZero(y)) {
      return steps;
    }
    if (x % 2 === 0) {
      x /= 2;
      y *= 2;
    } else if (y % 2 === 0) {
      y /= 2;
      x *= 2;
    } else {
      return null;
    }
    steps.push([x, y]);
  }
  // A ten can only appear after the first step (doubling an odd multiple of 5),
  // so five steps without one means halving and doubling will not help.
  return null;
}

/** Add `small` to itself `times` times, showing the running total. */
function repeatedAdd(times: number, small: number): Lesson {
  const frames: Lesson = [];
  const lines = [`${times} × ${small}`];
  let running = small;
  frames.push(
    eq(
      `${small}`,
      `${times} times ${small} means ${small} added ${times} times. Start with ${small}.`,
      [...lines, `${small}`],
    ),
  );
  for (let i = 2; i <= times; i += 1) {
    const next = running + small;
    lines.push(`${running} + ${small} = ${next}`);
    frames.push(
      eq(`${running} + ${small} = ${next}`, `${running} plus ${small} is ${next}.`, [...lines]),
    );
    running = next;
  }
  frames.push(
    eq(
      `${times} × ${small} = ${running}`,
      `${times} times ${small} equals ${running}.`,
      [...lines, `${times} × ${small} = ${running}`],
    ),
  );
  return frames;
}

/** Split a multiplication into easy parts: large = tens + ones (or 5 + rest). */
function splitMultiply(large: number, small: number): Lesson {
  const total = large * small;
  if (large <= 5) {
    return repeatedAdd(large, small);
  }
  const parts =
    large >= 10
      ? [Math.floor(large / 10) * 10, large % 10].filter((p) => p > 0)
      : [5, large - 5];
  const products = parts.map((p) => p * small);
  const frames: Lesson = [
    eq(
      `${large} = ${parts.join(' + ')}`,
      `Break ${large} into easier pieces: ${parts.join(' plus ')}.`,
      [`${large} × ${small}`, `${large} = ${parts.join(' + ')}`],
    ),
  ];
  const lines = [`${large} × ${small}`];
  parts.forEach((p, i) => {
    lines.push(`${p} × ${small} = ${products[i]}`);
    frames.push(
      eq(`${p} × ${small} = ${products[i]}`, `${p} times ${small} is ${products[i]}.`, [...lines]),
    );
  });
  frames.push(
    eq(
      `${products.join(' + ')} = ${total}`,
      `Add the pieces: ${products.join(' plus ')} equals ${total}.`,
      [...lines, `${products.join(' + ')} = ${total}`],
    ),
  );
  return frames;
}

/** Levels 12, 14, 16, 17: turn a multiplication into an easier one. */
export function mulBreak(a: number, b: number): Lesson {
  const total = a * b;
  const intro = eq(
    `${a} × ${b}`,
    `Let's make ${a} times ${b} easier.`,
    [`${a} × ${b}`],
  );
  if (a === 1 || b === 1) {
    const other = a === 1 ? b : a;
    return [
      intro,
      eq(`${a} × ${b} = ${total}`, `Any number times one stays the same. ${a} times ${b} equals ${total}.`, [
        `${a} × ${b} = ${other}`,
      ]),
    ];
  }
  const steps = halveDoubleSteps(a, b);
  if (steps !== null) {
    const frames: Lesson = [intro];
    const lines = [`${a} × ${b}`];
    let prev: [number, number] = [a, b];
    for (const [x, y] of steps) {
      const halved = x < prev[0] ? prev[0] : prev[1];
      const kept = x < prev[0] ? prev[1] : prev[0];
      lines.push(`${x} × ${y}`);
      frames.push(
        eq(
          `${x} × ${y}`,
          `Cut ${halved} in half and double ${kept}. The answer stays the same. That makes ${x} times ${y}.`,
          [...lines],
        ),
      );
      prev = [x, y];
    }
    const [fx, fy] = prev;
    const tens = endsWithZero(fx) ? fx : fy;
    const small = endsWithZero(fx) ? fy : fx;
    return [...frames, ...tensTimes(small, tens)];
  }
  const large = Math.max(a, b);
  const small = Math.min(a, b);
  return [intro, ...splitMultiply(large, small)];
}

/** Scale both numbers of a division the same way so the divisor becomes 10. */
function scaleDivide(dividend: number, divisor: number): Lesson | null {
  const quotient = dividend / divisor;
  if (10 % divisor === 0) {
    const k = 10 / divisor;
    if (k === 1) {
      return [
        eq(
          `${dividend} ÷ 10 = ${quotient}`,
          `Dividing by ten is easy. Take a zero off the end. ${dividend} divided by ten equals ${quotient}.`,
          [`${dividend} ÷ 10 = ${quotient}`],
        ),
      ];
    }
    return [
      eq(
        `${dividend * k} ÷ ${divisor * k}`,
        `Multiply both numbers by ${k}. The answer stays the same. ${dividend} divided by ${divisor} becomes ${dividend * k} divided by ${divisor * k}.`,
        [`${dividend} ÷ ${divisor}`, `${dividend * k} ÷ ${divisor * k}`],
      ),
      eq(
        `${dividend * k} ÷ 10 = ${quotient}`,
        `Dividing by ten is easy. Take a zero off the end. ${dividend * k} divided by ten equals ${quotient}.`,
        [`${dividend} ÷ ${divisor}`, `${dividend * k} ÷ 10`, `${dividend * k} ÷ 10 = ${quotient}`],
      ),
    ];
  }
  if (divisor % 10 === 0) {
    const k = divisor / 10;
    return [
      eq(
        `${dividend / k} ÷ 10`,
        `Cut both numbers into ${k === 2 ? 'halves' : `${k} equal parts`}. The answer stays the same. ${dividend} divided by ${divisor} becomes ${dividend / k} divided by 10.`,
        [`${dividend} ÷ ${divisor}`, `${dividend / k} ÷ 10`],
      ),
      eq(
        `${dividend / k} ÷ 10 = ${quotient}`,
        `Take a zero off the end. ${dividend / k} divided by ten equals ${quotient}.`,
        [`${dividend} ÷ ${divisor}`, `${dividend / k} ÷ 10`, `${dividend / k} ÷ 10 = ${quotient}`],
      ),
    ];
  }
  return null;
}

/** Split the answer into tens and ones, dividing each part separately. */
function splitDivide(dividend: number, divisor: number): Lesson | null {
  const quotient = dividend / divisor;
  if (quotient < 10) {
    return null;
  }
  if (quotient === 10) {
    return [
      eq(
        `${divisor} × 10 = ${dividend}`,
        `Think backwards. ${divisor} times ten is ${dividend}, so ${dividend} divided by ${divisor} is ten.`,
        [`${dividend} ÷ ${divisor}`, `${divisor} × 10 = ${dividend}`, `${dividend} ÷ ${divisor} = 10`],
      ),
    ];
  }
  let tensPart = Math.floor(quotient / 10) * 10;
  if (tensPart === quotient) {
    tensPart -= 10;
  }
  const onesPart = quotient - tensPart;
  const bigDividend = tensPart * divisor;
  const lines = [`${dividend} ÷ ${divisor}`];
  const frames: Lesson = [
    eq(
      `${dividend} = ${bigDividend} + ${onesPart * divisor}`,
      `Split ${dividend} into two easy parts: ${bigDividend} plus ${onesPart * divisor}.`,
      [...lines, `${dividend} = ${bigDividend} + ${onesPart * divisor}`],
    ),
    eq(
      `${bigDividend} ÷ ${divisor} = ${tensPart}`,
      `${bigDividend} divided by ${divisor} is ${tensPart}.`,
      [...lines, `${bigDividend} ÷ ${divisor} = ${tensPart}`],
    ),
  ];
  // onesPart is never 0: a round answer such as 20 is split as 10 + 10 above.
  frames.push(
    eq(
      `${onesPart * divisor} ÷ ${divisor} = ${onesPart}`,
      `${onesPart * divisor} divided by ${divisor} is ${onesPart}.`,
      [...lines, `${bigDividend} ÷ ${divisor} = ${tensPart}`, `${onesPart * divisor} ÷ ${divisor} = ${onesPart}`],
    ),
  );
  frames.push(
    eq(
      `${tensPart} + ${onesPart} = ${quotient}`,
      `Add the answers: ${tensPart} plus ${onesPart} equals ${quotient}.`,
      [...lines, `${tensPart} + ${onesPart} = ${quotient}`],
    ),
  );
  return frames;
}

/** Repeated subtraction for small answers when no scaling trick fits. */
function repeatedSubtract(dividend: number, divisor: number): Lesson {
  const quotient = dividend / divisor;
  const frames: Lesson = [];
  const lines: string[] = [`${dividend} ÷ ${divisor}`];
  let left = dividend;
  for (let hop = 1; hop <= quotient; hop += 1) {
    left -= divisor;
    lines.push(`${left + divisor} - ${divisor} = ${left}`);
    frames.push(
      eq(`${left + divisor} - ${divisor} = ${left}`, `${left + divisor} minus ${divisor} is ${left}.`, [...lines]),
    );
  }
  frames.push(
    eq(
      `${dividend} ÷ ${divisor} = ${quotient}`,
      `We took away ${divisor} exactly ${quotient} times. ${dividend} divided by ${divisor} equals ${quotient}.`,
      [...lines, `${quotient} times`],
    ),
  );
  return frames;
}

/** Levels 13, 14, 15, 17: turn a division into an easier one. */
export function divBreak(dividend: number, divisor: number): Lesson {
  const intro = eq(
    `${dividend} ÷ ${divisor}`,
    `Let's make ${dividend} divided by ${divisor} easier.`,
    [`${dividend} ÷ ${divisor}`],
  );
  if (divisor === 1) {
    return [
      intro,
      eq(`${dividend} ÷ 1 = ${dividend}`, `Dividing by one changes nothing. The answer is ${sayNumber(dividend)}.`, [
        `${dividend} ÷ 1 = ${dividend}`,
      ]),
    ];
  }
  const rest = scaleDivide(dividend, divisor) ?? splitDivide(dividend, divisor) ?? repeatedSubtract(dividend, divisor);
  return [intro, ...rest];
}
