import {
  LEVEL_COUNT,
  QuestionSource,
  generateQuestion,
  primeFactors,
  seededRng,
} from '../src/engine';
import { bananaAdd, bananaCount, bananaSub, bananaTenAdd, bananaTenSub, isOrAre } from '../src/lessons/bananas';
import { divBreak, mulBreak, primeTree } from '../src/lessons/breakdown';
import { divCount, mulCount, skipCount } from '../src/lessons/counting';
import { Frame, buildLesson } from '../src/lessons';

function texts(frames: Frame[]): string {
  return frames.map((f) => f.text).join(' | ');
}

function lastLines(frames: Frame[]): string[] {
  const last = frames[frames.length - 1] as Frame;
  return last.visual.kind === 'equation' ? last.visual.lines : [];
}

describe('every level builds a valid lesson', () => {
  it.each(Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1))('level %i', (level) => {
    const source = new QuestionSource(level, seededRng(level * 11));
    for (let i = 0; i < 150; i += 1) {
      const q = source.next();
      source.record(q, true);
      const lesson = buildLesson(q);
      expect(lesson.length).toBeGreaterThanOrEqual(2);
      expect(lesson.length).toBeLessThanOrEqual(14);
      for (const frame of lesson) {
        expect(frame.say.length).toBeGreaterThan(0);
        expect(frame.text.length).toBeGreaterThan(0);
        // Speech must not contain symbols the voice would read badly.
        expect(frame.say).not.toMatch(/[+×÷=_*/]|(\s-\s)/);
        expect(frame.say).not.toMatch(/undefined|NaN|Infinity/);
        expect(frame.text).not.toMatch(/undefined|NaN|Infinity/);
      }
    }
  });
});

describe('banana lessons', () => {
  it('level 1 style add ends on the total', () => {
    const lesson = buildLesson({ ...generateQuestion(1, seededRng(1)), op: 'add', operands: [3, 4], level: 1 });
    const last = lesson[lesson.length - 1] as Frame;
    expect(last.text).toBe('3 + 4 = 7');
    expect(last.say).toContain('3 plus 4 equals 7');
  });

  it('subtract crosses out the bananas taken away', () => {
    const lesson = buildLesson({ ...generateQuestion(2, seededRng(1)), op: 'sub', operands: [8, 3], level: 2 });
    const crossed = lesson[1] as Frame;
    expect(crossed.visual.kind === 'bananas' && crossed.visual.groups[0]?.crossed).toBe(3);
    expect((lesson[2] as Frame).text).toBe('8 - 3 = 5');
  });

  it('adds with a new bunch of 10 when singles overflow', () => {
    const lesson = bananaTenAdd(17, 8);
    expect(texts(lesson)).toContain('Fill a bunch of 10');
    const last = lesson[lesson.length - 1] as Frame;
    expect(last.say).toContain('2 bunches of 10 and 5 bananas');
    const noOverflow = bananaTenAdd(12, 5);
    expect(texts(noOverflow)).not.toContain('Fill a bunch');
  });

  it('opens a bunch when subtracting more singles than are available', () => {
    const lesson = bananaTenSub(12, 5);
    expect(texts(lesson)).toContain('Open a bunch');
    const take = lesson.find((f) => f.text === 'Take away 5') as Frame;
    expect(take.visual.kind === 'bananas' && take.visual.groups[0]).toMatchObject({
      bunches: 0,
      ones: 12,
      crossed: 5,
    });
  });

  it('takes away whole bunches first', () => {
    const lesson = bananaTenSub(19, 13);
    expect(texts(lesson)).toContain('Take away 10');
    expect(texts(lesson)).toContain('Take away 3');
    expect((lesson[lesson.length - 1] as Frame).text).toBe('19 - 13 = 6');
  });

  it('subtracting zero does not crash', () => {
    expect((bananaTenSub(7, 0)[bananaTenSub(7, 0).length - 1] as Frame).text).toBe('7 - 0 = 7');
  });
});

describe('counting lessons', () => {
  it('skip counting hops by X to the missing number', () => {
    const lesson = skipCount(5, 1, 3); // 5, 10, 15, __, 25
    expect(texts(lesson)).toContain('15 + 5 = 20');
    expect((lesson[lesson.length - 1] as Frame).say).toBe('The missing number is 20.');
  });

  it('skip counting with the blank first starts one step earlier', () => {
    const lesson = skipCount(4, 1, 0);
    expect(texts(lesson)).toContain('0 + 4 = 4');
  });

  it('multiplication hops by the larger number, smaller-number times', () => {
    const lesson = mulCount(3, 7);
    const hops = lesson.filter((f) => f.visual.kind === 'hops');
    const last = lesson[lesson.length - 1] as Frame;
    expect(last.visual.kind === 'hops' && last.visual.visited).toEqual([0, 7, 14, 21]);
    expect(last.text).toBe('3 × 7 = 21');
    expect(hops).toHaveLength(1 + 3 + 1);
  });

  it('multiplying by zero stays at zero', () => {
    expect((mulCount(0, 6)[1] as Frame).text).toBe('0 × 6 = 0');
  });

  it('division counts backwards from the dividend to zero', () => {
    const lesson = divCount(42, 7);
    const last = lesson[lesson.length - 1] as Frame;
    expect(last.visual.kind === 'hops' && last.visual.visited).toEqual([42, 35, 28, 21, 14, 7, 0]);
    expect(last.visual.kind === 'hops' && last.visual.direction).toBe('down');
    expect(last.say).toContain('6 hops');
  });

  it('division of zero has no hops', () => {
    const last = divCount(0, 5).pop() as Frame;
    expect(last.text).toBe('0 ÷ 5 = 0');
  });
});

describe('prime tree', () => {
  it('splits until only primes remain', () => {
    const lesson = primeTree(12);
    const last = lesson[lesson.length - 1] as Frame;
    expect(last.text).toBe('12 = 2 × 2 × 3');
    expect(last.visual.kind === 'tree' && last.visual.rows[0]).toEqual([{ value: 12, prime: false }]);
    const rows = last.visual.kind === 'tree' ? last.visual.rows : [];
    expect(rows[rows.length - 1]?.every((n) => n.prime)).toBe(true);
  });

  it.each([4, 9, 16, 32, 36, 48, 49, 50])('tree for %i multiplies back', (n) => {
    const last = primeTree(n).pop() as Frame;
    const rows = last.visual.kind === 'tree' ? last.visual.rows : [];
    const leaves = rows[rows.length - 1] ?? [];
    expect(leaves.map((l) => l.value).sort((a, b) => a - b)).toEqual(primeFactors(n));
  });
});

describe('multiplication break-down', () => {
  it('turns 14 x 5 into 7 x 10', () => {
    const lesson = mulBreak(14, 5);
    expect(texts(lesson)).toContain('7 × 10');
    expect((lesson[lesson.length - 1] as Frame).text).toBe('7 × 10 = 70');
  });

  it('turns 5 x 14 into 10 x 7 as well', () => {
    expect(texts(mulBreak(5, 14))).toContain('10 × 7');
  });

  it('handles 16 x 25 via 8 x 50', () => {
    const lesson = mulBreak(16, 25);
    expect(texts(lesson)).toContain('8 × 50');
    expect((lesson[lesson.length - 1] as Frame).text).toBe('8 × 50 = 400');
  });

  it('splits into tens and ones when halving does not help', () => {
    const lesson = mulBreak(13, 7);
    expect(texts(lesson)).toContain('13 = 10 + 3');
    expect((lesson[lesson.length - 1] as Frame).text).toBe('70 + 21 = 91');
  });

  it('splits big numbers', () => {
    const lesson = mulBreak(47, 13);
    expect(texts(lesson)).toContain('47 = 40 + 7');
    expect((lesson[lesson.length - 1] as Frame).text).toBe('520 + 91 = 611');
  });

  it('uses repeated addition for tiny factors', () => {
    const lesson = mulBreak(3, 7);
    // 7 is odd and 3 is odd, large=7 > 5 so it splits 5 + 2.
    expect(texts(lesson)).toContain('7 = 5 + 2');
    const tiny = mulBreak(3, 3);
    expect((tiny[tiny.length - 1] as Frame).text).toBe('3 × 3 = 9');
  });

  it('times one stays the same', () => {
    expect((mulBreak(1, 9).pop() as Frame).text).toBe('1 × 9 = 9');
  });

  it('the shown answer is always the true product', () => {
    for (let a = 1; a <= 50; a += 1) {
      for (let b = 1; b <= 20; b += 1) {
        const lines = lastLines(mulBreak(a, b)).join(' ');
        expect(lines).toContain(String(a * b));
      }
    }
  });
});

describe('division break-down', () => {
  it('turns 70 / 5 into 140 / 10', () => {
    const lesson = divBreak(70, 5);
    expect(texts(lesson)).toContain('140 ÷ 10');
    expect((lesson[lesson.length - 1] as Frame).text).toBe('140 ÷ 10 = 14');
  });

  it('halves both when the divisor is 20', () => {
    const lesson = divBreak(240, 20);
    expect(texts(lesson)).toContain('120 ÷ 10');
    expect((lesson[lesson.length - 1] as Frame).text).toBe('120 ÷ 10 = 12');
  });

  it('dividing by 10 just removes a zero', () => {
    const lesson = divBreak(130, 10);
    expect((lesson[lesson.length - 1] as Frame).text).toBe('130 ÷ 10 = 13');
  });

  it('splits the dividend for awkward divisors', () => {
    const lesson = divBreak(204, 12); // 17
    expect(texts(lesson)).toContain('120 ÷ 12 = 10');
    expect((lesson[lesson.length - 1] as Frame).text).toBe('10 + 7 = 17');
  });

  it('handles round answers like 20', () => {
    const lesson = divBreak(140, 7);
    expect((lesson[lesson.length - 1] as Frame).text).toBe('10 + 10 = 20');
  });

  it('handles an answer of 10', () => {
    expect((divBreak(70, 7).pop() as Frame).text).toBe('7 × 10 = 70');
  });

  it('uses repeated subtraction for small answers', () => {
    const lesson = divBreak(21, 7);
    expect((lesson[lesson.length - 1] as Frame).text).toBe('21 ÷ 7 = 3');
  });

  it('dividing by one changes nothing', () => {
    expect((divBreak(9, 1).pop() as Frame).text).toBe('9 ÷ 1 = 9');
  });

  it('the shown answer is always the true quotient', () => {
    for (let d = 1; d <= 20; d += 1) {
      for (let q = 1; q <= 50; q += 1) {
        const joined = texts(divBreak(d * q, d));
        expect(joined).toContain(String(q));
      }
    }
  });
});

describe('banana wording', () => {
  it('says "banana" for one and "bananas" for any other number', () => {
    expect([0, 1, 2, 10].map(bananaCount)).toEqual(['0 bananas', '1 banana', '2 bananas', '10 bananas']);
    expect([0, 1, 2].map(isOrAre)).toEqual(['are', 'is', 'are']);
  });

  it('never says "1 bananas" when adding', () => {
    for (const lesson of [bananaAdd(1, 1), bananaTenAdd(1, 1)]) {
      const all = lesson.map((f) => `${f.text} ${f.say}`).join(' | ');
      expect(all).toContain('1 banana');
      expect(all).toContain('Here is 1 banana.');
      expect(all).toContain('And here is 1 more banana.');
      expect(all).not.toMatch(/\b1 (more )?bananas/);
    }
    const many = bananaAdd(3, 4);
    expect(many.map((f) => f.say).join(' ')).toContain('Here are 3 bananas. And here are 4 more bananas.');
  });

  it('never says "1 bananas are left" when subtracting', () => {
    for (const lesson of [bananaSub(4, 3), bananaTenSub(14, 13)]) {
      const all = lesson.map((f) => `${f.text} ${f.say}`).join(' | ');
      expect(all).toContain('1 banana is left.');
      expect(all).not.toMatch(/\b1 bananas/);
    }
    expect(bananaSub(5, 2).map((f) => f.say).join(' ')).toContain('3 bananas are left.');
  });
});
