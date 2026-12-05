import { defaultRng, pick, randInt, randomId } from './rng';
import { STORIES, StoryKind, pickNames, renderStory, storyText } from './stories';
import { LevelInfo, Op, Question, Rng } from './types';

export const LEVEL_COUNT = 21;

/** Correct answers needed to complete a level. */
export const REQUIRED_CORRECT = 11;

interface Range {
  min: number;
  max: number;
}

interface AddSubSpec {
  op: 'add' | 'sub';
  max: number;
}

interface MulSpec {
  op: 'mul';
  a: Range;
  b: Range;
}

interface DivSpec {
  op: 'div';
  /** Divisor range. */
  d: Range;
  /** Answer (quotient) range. */
  q: Range;
}

interface SkipSpec {
  op: 'skip';
}

interface PrimeSpec {
  op: 'prime';
  range: Range;
}

/** A word problem built from one of 50 templates for the op. */
interface StorySpec {
  op: StoryKind;
  story: true;
}

type OpSpec = AddSubSpec | MulSpec | DivSpec | SkipSpec | PrimeSpec | StorySpec;

interface LevelDef {
  title: string;
  specs: OpSpec[];
}

const MUL_9: MulSpec = { op: 'mul', a: { min: 0, max: 9 }, b: { min: 0, max: 9 } };
const MUL_20: MulSpec = { op: 'mul', a: { min: 1, max: 20 }, b: { min: 1, max: 20 } };
// Levels 19-21: one factor goes to 50, the other is capped at 20 (requirement A9).
const MUL_50: MulSpec = { op: 'mul', a: { min: 1, max: 50 }, b: { min: 1, max: 20 } };
const DIV_9: DivSpec = { op: 'div', d: { min: 1, max: 9 }, q: { min: 0, max: 9 } };
const DIV_20: DivSpec = { op: 'div', d: { min: 1, max: 20 }, q: { min: 1, max: 20 } };
const DIV_50: DivSpec = { op: 'div', d: { min: 1, max: 20 }, q: { min: 1, max: 50 } };

const LEVELS: Record<number, LevelDef> = {
  1: { title: 'Addition 0-9', specs: [{ op: 'add', max: 9 }] },
  2: { title: 'Subtraction 0-9', specs: [{ op: 'sub', max: 9 }] },
  3: {
    title: 'Add and subtract 0-9',
    specs: [
      { op: 'add', max: 9 },
      { op: 'sub', max: 9 },
    ],
  },
  4: { title: 'Addition 0-19', specs: [{ op: 'add', max: 19 }] },
  5: { title: 'Subtraction 0-19', specs: [{ op: 'sub', max: 19 }] },
  6: {
    title: 'Add and subtract 0-19',
    specs: [
      { op: 'add', max: 19 },
      { op: 'sub', max: 19 },
    ],
  },
  7: { title: 'Adding stories', specs: [{ op: 'add', story: true }] },
  8: { title: 'Taking away stories', specs: [{ op: 'sub', story: true }] },
  9: { title: 'Counting by', specs: [{ op: 'skip' }] },
  10: { title: 'Multiplication 0-9', specs: [MUL_9] },
  11: { title: 'Division 0-9', specs: [DIV_9] },
  12: { title: 'Multiplying stories', specs: [{ op: 'mul', story: true }] },
  13: { title: 'Sharing stories', specs: [{ op: 'div', story: true }] },
  14: { title: 'Prime factors 4-10', specs: [{ op: 'prime', range: { min: 4, max: 10 } }] },
  15: { title: 'Prime factors 4-50', specs: [{ op: 'prime', range: { min: 4, max: 50 } }] },
  16: { title: 'Multiplication 1-20', specs: [MUL_20] },
  17: { title: 'Division 1-20', specs: [DIV_20] },
  18: { title: 'Multiply and divide 1-20', specs: [MUL_20, DIV_20] },
  19: { title: 'Division 1-50', specs: [DIV_50] },
  20: { title: 'Multiplication 1-50', specs: [MUL_50] },
  21: { title: 'Multiply and divide 1-50', specs: [MUL_50, DIV_50] },
};

function levelDef(level: number): LevelDef {
  const def = LEVELS[level];
  if (!def) {
    throw new RangeError(`Unknown level ${level}`);
  }
  return def;
}

export function levelInfo(level: number): LevelInfo {
  const def = levelDef(level);
  return { level, title: def.title, ops: def.specs.map((s) => s.op) };
}

export function allLevels(): LevelInfo[] {
  return Array.from({ length: LEVEL_COUNT }, (_, i) => levelInfo(i + 1));
}

export function isLevelComplete(correctCount: number): boolean {
  return correctCount >= REQUIRED_CORRECT;
}

/** Sorted prime factors, with repeats. primeFactors(12) is [2, 2, 3]. */
export function primeFactors(n: number): number[] {
  const out: number[] = [];
  let rest = n;
  for (let p = 2; p * p <= rest; p += 1) {
    while (rest % p === 0) {
      out.push(p);
      rest /= p;
    }
  }
  if (rest > 1) {
    out.push(rest);
  }
  return out;
}

export function isPrime(n: number): boolean {
  return n >= 2 && primeFactors(n).length === 1;
}

/** Primes a child may tap when decomposing n: every prime up to n / 2. */
export function primeTiles(n: number): number[] {
  const out: number[] = [];
  for (let p = 2; p <= Math.floor(n / 2); p += 1) {
    if (isPrime(p)) {
      out.push(p);
    }
  }
  return out;
}

function make(
  rng: Rng,
  level: number,
  op: Op,
  operands: number[],
  prompt: string,
  spoken: string,
  answer: number | number[],
  key: string,
): Question {
  return { id: randomId(rng), level, op, operands, prompt, spoken, answer, key };
}

function genAdd(rng: Rng, level: number, spec: AddSubSpec): Question {
  const a = randInt(rng, 0, spec.max);
  const b = randInt(rng, 0, spec.max);
  return make(rng, level, 'add', [a, b], `${a} + ${b} = ?`, `${a} plus ${b}`, a + b, `add:${a}+${b}`);
}

function genSub(rng: Rng, level: number, spec: AddSubSpec): Question {
  const x = randInt(rng, 0, spec.max);
  const y = randInt(rng, 0, spec.max);
  const a = Math.max(x, y);
  const b = Math.min(x, y);
  return make(rng, level, 'sub', [a, b], `${a} - ${b} = ?`, `${a} minus ${b}`, a - b, `sub:${a}-${b}`);
}

function genMul(rng: Rng, level: number, spec: MulSpec): Question {
  let a = randInt(rng, spec.a.min, spec.a.max);
  let b = randInt(rng, spec.b.min, spec.b.max);
  if (rng.next() < 0.5) {
    [a, b] = [b, a];
  }
  return make(rng, level, 'mul', [a, b], `${a} × ${b} = ?`, `${a} times ${b}`, a * b, `mul:${a}x${b}`);
}

function genDiv(rng: Rng, level: number, spec: DivSpec): Question {
  const d = randInt(rng, spec.d.min, spec.d.max);
  const q = randInt(rng, spec.q.min, spec.q.max);
  const dividend = d * q;
  return make(
    rng,
    level,
    'div',
    [dividend, d],
    `${dividend} ÷ ${d} = ?`,
    `${dividend} divided by ${d}`,
    q,
    `div:${dividend}/${d}`,
  );
}

function genSkip(rng: Rng, level: number): Question {
  const step = randInt(rng, 2, 9);
  // Five terms, none above 10 * step.
  const startMultiple = randInt(rng, 1, 6);
  const missing = randInt(rng, 0, 4);
  const terms = Array.from({ length: 5 }, (_, i) => (startMultiple + i) * step);
  const shown = terms.map((t, i) => (i === missing ? '__' : String(t)));
  const spokenTerms = terms.map((t, i) => (i === missing ? 'blank' : String(t)));
  return make(
    rng,
    level,
    'skip',
    [step, startMultiple, missing],
    `${shown.join(', ')}`,
    `What number is missing? ${spokenTerms.join(', ')}`,
    terms[missing] as number,
    `skip:${step}:${startMultiple}:${missing}`,
  );
}

function genPrime(rng: Rng, level: number, spec: PrimeSpec): Question {
  const composites: number[] = [];
  for (let n = spec.range.min; n <= spec.range.max; n += 1) {
    if (!isPrime(n)) {
      composites.push(n);
    }
  }
  const n = pick(rng, composites);
  return make(
    rng,
    level,
    'prime',
    [n],
    `${n} = ?`,
    `Which prime numbers multiply to make ${n}?`,
    primeFactors(n),
    `prime:${n}`,
  );
}

/**
 * Story numbers. Zero reads oddly in a story ("Milo finds 0 shells"), so stories use 1-9.
 * Multiplication has 2-9 groups and division splits by 2-9, so sharing always makes sense.
 */
function storyNumbers(rng: Rng, kind: StoryKind): { operands: number[]; values: Record<string, number>; answer: number } {
  switch (kind) {
    case 'add': {
      const a = randInt(rng, 1, 9);
      const b = randInt(rng, 1, 9);
      return { operands: [a, b], values: { a, b }, answer: a + b };
    }
    case 'sub': {
      const a = randInt(rng, 2, 9);
      const b = randInt(rng, 1, a);
      return { operands: [a, b], values: { a, b }, answer: a - b };
    }
    case 'mul': {
      const a = randInt(rng, 2, 9);
      const b = randInt(rng, 1, 9);
      return { operands: [a, b], values: { a, b }, answer: a * b };
    }
    case 'div': {
      const d = randInt(rng, 2, 9);
      const q = randInt(rng, 1, 9);
      return { operands: [d * q, d], values: { t: d * q, d }, answer: q };
    }
  }
}

const STORY_SYMBOL: Record<StoryKind, string> = { add: '+', sub: '-', mul: 'x', div: '/' };

function genStory(rng: Rng, level: number, kind: StoryKind): Question {
  const templates = STORIES[kind];
  const index = Math.floor(rng.next() * templates.length);
  const [name, friend] = pickNames(rng);
  const { operands, values, answer } = storyNumbers(rng, kind);
  const parts = renderStory(templates[index] as (typeof templates)[number], values, name, friend);
  const text = storyText(parts);
  const [x, y] = operands as [number, number];
  return {
    ...make(rng, level, kind, operands, text, text, answer, `${kind}:${x}${STORY_SYMBOL[kind]}${y}`),
    story: parts,
  };
}

function generateFromSpec(rng: Rng, level: number, spec: OpSpec): Question {
  if ('story' in spec) {
    return genStory(rng, level, spec.op);
  }
  switch (spec.op) {
    case 'add':
      return genAdd(rng, level, spec);
    case 'sub':
      return genSub(rng, level, spec);
    case 'mul':
      return genMul(rng, level, spec);
    case 'div':
      return genDiv(rng, level, spec);
    case 'skip':
      return genSkip(rng, level);
    case 'prime':
      return genPrime(rng, level, spec);
  }
}

export interface GenerateOptions {
  /** Previous question. The result never has the same key. */
  last?: Question;
  /** Restrict a mixed level to one of its ops. */
  op?: Op;
}

/** Make one question for a level. */
export function generateQuestion(
  level: number,
  rng: Rng = defaultRng,
  options: GenerateOptions = {},
): Question {
  const def = levelDef(level);
  const specs = options.op ? def.specs.filter((s) => s.op === options.op) : def.specs;
  if (specs.length === 0) {
    throw new RangeError(`Level ${level} has no ${options.op} questions`);
  }
  let question = generateFromSpec(rng, level, pick(rng, specs));
  for (let tries = 0; tries < 50 && question.key === options.last?.key; tries += 1) {
    question = generateFromSpec(rng, level, pick(rng, specs));
  }
  return question;
}

/** Check a child's answer. Number input for most levels, a list of primes for prime levels. */
export function checkAnswer(question: Question, input: number | number[]): boolean {
  if (Array.isArray(question.answer)) {
    if (!Array.isArray(input)) {
      return false;
    }
    const expected = question.answer;
    const given = [...input].sort((x, y) => x - y);
    return given.length === expected.length && given.every((v, i) => v === expected[i]);
  }
  return typeof input === 'number' && input === question.answer;
}
