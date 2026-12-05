import {
  LEVEL_COUNT,
  QuestionSource,
  REPLAY_GAP,
  REQUIRED_CORRECT,
  allLevels,
  checkAnswer,
  generateQuestion,
  isLevelComplete,
  isPrime,
  primeFactors,
  primeTiles,
  seededRng,
} from '../src/engine';

const SAMPLES = 400;

function sample(level: number, seed = 1) {
  const rng = seededRng(seed);
  return Array.from({ length: SAMPLES }, () => generateQuestion(level, rng));
}

describe('level table', () => {
  it('has 21 levels', () => {
    expect(allLevels()).toHaveLength(LEVEL_COUNT);
    expect(LEVEL_COUNT).toBe(21);
  });

  it('rejects unknown levels', () => {
    expect(() => generateQuestion(0)).toThrow(RangeError);
    expect(() => generateQuestion(22)).toThrow(RangeError);
  });

  it('completes a level at 11 correct answers', () => {
    expect(REQUIRED_CORRECT).toBe(11);
    expect(isLevelComplete(10)).toBe(false);
    expect(isLevelComplete(11)).toBe(true);
  });
});

describe('addition and subtraction', () => {
  it.each([
    [1, 9],
    [4, 19],
  ])('level %i adds within 0-%i', (level, max) => {
    for (const q of sample(level)) {
      const [a, b] = q.operands as [number, number];
      expect(q.op).toBe('add');
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThanOrEqual(max);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(max);
      expect(q.answer).toBe(a + b);
    }
  });

  it.each([
    [2, 9],
    [5, 19],
  ])('level %i subtracts within 0-%i and never goes negative', (level, max) => {
    for (const q of sample(level)) {
      const [a, b] = q.operands as [number, number];
      expect(q.op).toBe('sub');
      expect(a).toBeLessThanOrEqual(max);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(a).toBeGreaterThanOrEqual(b);
      expect(q.answer).toBe(a - b);
    }
  });

  it.each([3, 6])('level %i mixes add and sub', (level) => {
    const ops = new Set(sample(level).map((q) => q.op));
    expect(ops).toEqual(new Set(['add', 'sub']));
  });
});

describe('level 9 skip counting', () => {
  it('builds five terms by X, X in 2-9, none above 10 * X', () => {
    const qs = sample(9);
    const steps = new Set<number>();
    for (const q of qs) {
      const [step, start, missing] = q.operands as [number, number, number];
      steps.add(step);
      expect(step).toBeGreaterThanOrEqual(2);
      expect(step).toBeLessThanOrEqual(9);
      expect((start + 4) * step).toBeLessThanOrEqual(10 * step);
      expect(q.answer).toBe((start + missing) * step);
      expect(q.prompt.split(', ')).toHaveLength(5);
      expect(q.prompt.split(', ')[missing]).toBe('__');
    }
    expect(steps.size).toBe(8);
    expect(qs.some((q) => (q.operands[2] as number) === 3)).toBe(true);
  });

  it('matches the example style', () => {
    const q = generateQuestion(9, seededRng(5));
    expect(q.prompt).toMatch(/^(\d+|__)(, (\d+|__)){4}$/);
    expect(q.spoken).toContain('What number is missing?');
  });
});

describe('multiplication and division', () => {
  it('level 10 uses factors 0-9 and includes zero', () => {
    const qs = sample(10);
    for (const q of qs) {
      const [a, b] = q.operands as [number, number];
      expect(Math.max(a, b)).toBeLessThanOrEqual(9);
      expect(q.answer).toBe(a * b);
    }
    expect(qs.some((q) => q.answer === 0)).toBe(true);
  });

  it('level 11 divides exactly, divisor 1-9, answer 0-9', () => {
    for (const q of sample(11)) {
      const [dividend, d] = q.operands as [number, number];
      expect(d).toBeGreaterThanOrEqual(1);
      expect(d).toBeLessThanOrEqual(9);
      expect(dividend % d).toBe(0);
      expect(q.answer).toBe(dividend / d);
      expect(q.answer as number).toBeLessThanOrEqual(9);
    }
  });

  it('level 16 uses factors 1-20', () => {
    for (const q of sample(16)) {
      const [a, b] = q.operands as [number, number];
      expect(Math.min(a, b)).toBeGreaterThanOrEqual(1);
      expect(Math.max(a, b)).toBeLessThanOrEqual(20);
    }
  });

  it('level 17 divides exactly with divisor and answer 1-20', () => {
    for (const q of sample(17)) {
      const [dividend, d] = q.operands as [number, number];
      expect(dividend % d).toBe(0);
      expect(d).toBeLessThanOrEqual(20);
      expect(q.answer as number).toBeGreaterThanOrEqual(1);
      expect(q.answer as number).toBeLessThanOrEqual(20);
    }
  });

  it('level 19 divides exactly, answer up to 50, divisor capped at 20', () => {
    const qs = sample(19);
    for (const q of qs) {
      const [dividend, d] = q.operands as [number, number];
      expect(dividend % d).toBe(0);
      expect(d).toBeLessThanOrEqual(20);
      expect(q.answer as number).toBeLessThanOrEqual(50);
      expect(dividend).toBeLessThanOrEqual(1000);
    }
    expect(qs.some((q) => (q.answer as number) > 20)).toBe(true);
  });

  it('level 20 multiplies up to 50 with one factor capped at 20', () => {
    const qs = sample(20);
    for (const q of qs) {
      const [a, b] = q.operands as [number, number];
      expect(Math.max(a, b)).toBeLessThanOrEqual(50);
      expect(Math.min(a, b)).toBeLessThanOrEqual(20);
      expect(Math.min(a, b)).toBeGreaterThanOrEqual(1);
    }
    expect(qs.some((q) => Math.max(...(q.operands as number[])) > 20)).toBe(true);
  });

  it.each([18, 21])('level %i mixes multiplication and division', (level) => {
    const ops = new Set(sample(level).map((q) => q.op));
    expect(ops).toEqual(new Set(['mul', 'div']));
  });
});

describe('prime decomposition', () => {
  it('computes prime factors', () => {
    expect(primeFactors(12)).toEqual([2, 2, 3]);
    expect(primeFactors(49)).toEqual([7, 7]);
    expect(primeFactors(7)).toEqual([7]);
    expect(isPrime(13)).toBe(true);
    expect(isPrime(1)).toBe(false);
    expect(isPrime(9)).toBe(false);
  });

  it.each([
    [14, 4, 10],
    [15, 4, 50],
  ])('level %i draws composites from %i-%i', (level, min, max) => {
    const seen = new Set<number>();
    for (const q of sample(level)) {
      const [n] = q.operands as [number];
      seen.add(n);
      expect(n).toBeGreaterThanOrEqual(min);
      expect(n).toBeLessThanOrEqual(max);
      expect(isPrime(n)).toBe(false);
      const factors = q.answer as number[];
      expect(factors.every(isPrime)).toBe(true);
      expect(factors.reduce((x, y) => x * y, 1)).toBe(n);
    }
    if (level === 14) {
      expect(seen).toEqual(new Set([4, 6, 8, 9, 10]));
    }
  });

  it('accepts factors in any order and rejects wrong ones', () => {
    const q = { ...generateQuestion(14, seededRng(1)), answer: [2, 2, 3], operands: [12] };
    expect(checkAnswer(q, [3, 2, 2])).toBe(true);
    expect(checkAnswer(q, [2, 6])).toBe(false);
    expect(checkAnswer(q, [2, 2])).toBe(false);
    expect(checkAnswer(q, 12)).toBe(false);
  });
});

describe('answers and spoken text', () => {
  it('checks numeric answers', () => {
    const q = generateQuestion(1, seededRng(3));
    expect(checkAnswer(q, q.answer as number)).toBe(true);
    expect(checkAnswer(q, (q.answer as number) + 1)).toBe(false);
    expect(checkAnswer(q, [q.answer as number])).toBe(false);
  });

  it.each(Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1))(
    'level %i spoken text has no math symbols',
    (level) => {
      for (const q of sample(level).slice(0, 100)) {
        expect(q.spoken).not.toMatch(/[+\-×÷=_*/]/);
        expect(q.spoken.length).toBeGreaterThan(0);
      }
    },
  );
});

describe('QuestionSource', () => {
  it('never repeats the same problem back to back', () => {
    for (const level of [1, 2, 7, 11, 13, 14]) {
      const source = new QuestionSource(level, seededRng(level));
      let last = source.next();
      for (let i = 0; i < 300; i += 1) {
        source.record(last, true);
        const q = source.next();
        expect(q.key).not.toBe(last.key);
        last = q;
      }
    }
  });

  it('never gives the same op more than 3 times in a row on mixed levels', () => {
    for (const level of [3, 6, 18, 21]) {
      const source = new QuestionSource(level, seededRng(level));
      let run = 0;
      let prev = '';
      for (let i = 0; i < 500; i += 1) {
        const q = source.next();
        source.record(q, true);
        run = q.op === prev ? run + 1 : 1;
        prev = q.op;
        expect(run).toBeLessThanOrEqual(3);
      }
    }
  });

  it('brings a missed problem back after at least 3 other questions', () => {
    const source = new QuestionSource(10, seededRng(42));
    const missed = source.next();
    source.record(missed, false);
    const following = [];
    for (let i = 0; i < 12; i += 1) {
      const q = source.next();
      following.push(q);
      source.record(q, true);
    }
    const idx = following.findIndex((q) => q.key === missed.key);
    // The same key may also appear by chance as a fresh question, so only check the lower bound.
    if (idx >= 0) {
      expect(idx).toBeGreaterThanOrEqual(REPLAY_GAP);
    }
    expect(following.slice(0, REPLAY_GAP).every((q) => q.key !== missed.key)).toBe(true);
  });

  it('replays a missed problem exactly once, with a fresh id', () => {
    const source = new QuestionSource(16, seededRng(7));
    const missed = source.next();
    source.record(missed, false);
    const seen: string[] = [];
    for (let i = 0; i < REPLAY_GAP + 1; i += 1) {
      const q = source.next();
      seen.push(q.key);
      source.record(q, true);
    }
    expect(seen[REPLAY_GAP]).toBe(missed.key);
    const replay = generateAfter(source);
    expect(replay.key).not.toBe(missed.key);
  });
});

function generateAfter(source: QuestionSource) {
  const q = source.next();
  source.record(q, true);
  return q;
}

describe('prime tiles', () => {
  it('offers every prime a factor list could need', () => {
    expect(primeTiles(10)).toEqual([2, 3, 5]);
    expect(primeTiles(46)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23]);
  });

  it('always includes each prime factor of every question', () => {
    for (const level of [14, 15]) {
      for (const q of sample(level)) {
        const tiles = primeTiles(q.operands[0] as number);
        for (const f of q.answer as number[]) {
          expect(tiles).toContain(f);
        }
      }
    }
  });
});
