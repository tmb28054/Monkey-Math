import { BUNCH, Frame, Lesson, counted, ones } from './types';

/** "1 banana", "2 bananas". */
export function bananaCount(n: number): string {
  return `${n} ${n === 1 ? 'banana' : 'bananas'}`;
}

/** "is" for one, "are" for any other number, so "Here is 1 banana" and "Here are 3 bananas". */
export function isOrAre(n: number): string {
  return n === 1 ? 'is' : 'are';
}

function bananasFrame(text: string, say: string, groups: Frame['visual']): Frame {
  return { text, say, visual: groups };
}

/** Levels 1 and 3: add by putting two piles of bananas together. */
export function bananaAdd(a: number, b: number): Lesson {
  const total = a + b;
  return [
    bananasFrame(bananaCount(a), `Here ${isOrAre(a)} ${bananaCount(a)}.`, {
      kind: 'bananas',
      groups: [ones(a, String(a), 'a')],
    }),
    bananasFrame(`${b} more ${b === 1 ? 'banana' : 'bananas'}`, `And here ${isOrAre(b)} ${b} more ${b === 1 ? 'banana' : 'bananas'}.`, {
      kind: 'bananas',
      groups: [ones(a, String(a), 'a'), ones(b, String(b), 'b')],
    }),
    bananasFrame('Put them together', 'Now put them all together.', {
      kind: 'bananas',
      groups: [ones(total, String(total), 'result')],
    }),
    bananasFrame(`${a} + ${b} = ${total}`, `Count them all. ${a} plus ${b} equals ${total}.`, {
      kind: 'bananas',
      groups: [ones(total, String(total), 'result')],
    }),
  ];
}

/** Levels 2 and 3: subtract by taking bananas away. */
export function bananaSub(a: number, b: number): Lesson {
  const left = a - b;
  return [
    bananasFrame(bananaCount(a), `Here ${isOrAre(a)} ${bananaCount(a)}.`, {
      kind: 'bananas',
      groups: [ones(a, String(a), 'a')],
    }),
    bananasFrame(`Take away ${b}`, `Take away ${b}.`, {
      kind: 'bananas',
      groups: [ones(a, String(a), 'a', b)],
    }),
    bananasFrame(`${a} - ${b} = ${left}`, `${bananaCount(left)} ${isOrAre(left)} left. ${a} minus ${b} equals ${left}.`, {
      kind: 'bananas',
      groups: [ones(left, String(left), 'result')],
    }),
  ];
}

/** Levels 4 and 6: add by filling a bunch of 10. */
export function bananaTenAdd(a: number, b: number): Lesson {
  const total = a + b;
  const frames: Lesson = [
    bananasFrame(bananaCount(a), `Here ${isOrAre(a)} ${bananaCount(a)}.`, {
      kind: 'bananas',
      groups: [counted(a, String(a), 'a')],
    }),
    bananasFrame(`${b} more ${b === 1 ? 'banana' : 'bananas'}`, `And here ${isOrAre(b)} ${b} more ${b === 1 ? 'banana' : 'bananas'}.`, {
      kind: 'bananas',
      groups: [counted(a, String(a), 'a'), counted(b, String(b), 'b')],
    }),
  ];
  const singles = (a % BUNCH) + (b % BUNCH);
  if (singles >= BUNCH) {
    frames.push(
      bananasFrame(
        'Fill a bunch of 10',
        `The single bananas make a new bunch of ${BUNCH}. Let's pack them.`,
        { kind: 'bananas', groups: [counted(total, String(total), 'result')] },
      ),
    );
  }
  const tens = Math.floor(total / BUNCH);
  const rest = total % BUNCH;
  const parts = [];
  if (tens > 0) {
    parts.push(`${tens} ${tens === 1 ? 'bunch' : 'bunches'} of ${BUNCH}`);
  }
  if (rest > 0 || tens === 0) {
    parts.push(bananaCount(rest));
  }
  frames.push(
    bananasFrame(`${a} + ${b} = ${total}`, `That is ${parts.join(' and ')}. ${a} plus ${b} equals ${total}.`, {
      kind: 'bananas',
      groups: [counted(total, String(total), 'result')],
    }),
  );
  return frames;
}

/** Levels 5 and 6: subtract, opening a bunch of 10 when singles run out. */
export function bananaTenSub(a: number, b: number): Lesson {
  const left = a - b;
  const frames: Lesson = [
    bananasFrame(bananaCount(a), `Here ${isOrAre(a)} ${bananaCount(a)}.`, {
      kind: 'bananas',
      groups: [counted(a, String(a), 'a')],
    }),
  ];
  let bunches = Math.floor(a / BUNCH);
  let singles = a % BUNCH;
  const takeBunches = Math.floor(b / BUNCH);
  let takeSingles = b % BUNCH;
  if (takeBunches > 0) {
    bunches -= takeBunches;
    frames.push(
      bananasFrame(`Take away ${takeBunches * BUNCH}`, `Take away ${takeBunches === 1 ? 'one bunch' : `${takeBunches} bunches`} of ${BUNCH}.`, {
        kind: 'bananas',
        groups: [{ bunches, ones: singles, crossed: 0, label: String(a - takeBunches * BUNCH), tone: 'a' }],
      }),
    );
  }
  if (takeSingles > singles) {
    bunches -= 1;
    singles += BUNCH;
    frames.push(
      bananasFrame('Open a bunch', `There are not enough single bananas, so open one bunch of ${BUNCH}.`, {
        kind: 'bananas',
        groups: [{ bunches, ones: singles, crossed: 0, label: String(a - takeBunches * BUNCH), tone: 'a' }],
      }),
    );
  }
  if (takeSingles > 0) {
    frames.push(
      bananasFrame(`Take away ${takeSingles}`, `Take away ${takeSingles}.`, {
        kind: 'bananas',
        groups: [{ bunches, ones: singles, crossed: takeSingles, label: String(a - takeBunches * BUNCH), tone: 'a' }],
      }),
    );
    singles -= takeSingles;
    takeSingles = 0;
  }
  frames.push(
    bananasFrame(`${a} - ${b} = ${left}`, `${bananaCount(left)} ${isOrAre(left)} left. ${a} minus ${b} equals ${left}.`, {
      kind: 'bananas',
      groups: [counted(left, String(left), 'result')],
    }),
  );
  return frames;
}
