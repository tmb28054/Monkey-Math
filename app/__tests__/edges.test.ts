/** Edge cases that the main suites do not reach. */
import { QuestionSource, generateQuestion, pick, randomId, seededRng } from '../src/engine';
import { renderStory, storyText } from '../src/engine/stories';
import { bananaTenSub } from '../src/lessons/bananas';
import { divBreak, mulBreak, primeTree } from '../src/lessons/breakdown';
import { Frame } from '../src/lessons';

describe('engine edges', () => {
  it('refuses an op a level does not have', () => {
    expect(() => generateQuestion(1, seededRng(1), { op: 'mul' })).toThrow('Level 1 has no mul questions');
  });

  it('works with the default random source', () => {
    const q = generateQuestion(1);
    expect(q.level).toBe(1);
    expect(new QuestionSource(2).next().level).toBe(2);
  });

  it('pick refuses an empty list', () => {
    expect(() => pick(seededRng(1), [])).toThrow('empty list');
  });

  it('makes 16-character hex ids', () => {
    expect(randomId(seededRng(9))).toMatch(/^[0-9a-f]{16}$/);
  });

  it('rejects an unknown suffix on a known number', () => {
    expect(() => renderStory({ text: '{a_thing}?', item: ['x', 'xs'] }, { a: 1 }, 'A', 'B')).toThrow(
      'Unknown placeholder {a_thing}',
    );
  });

  it('fills the singular item noun', () => {
    expect(storyText(renderStory({ text: 'Each {item}?', item: ['egg', 'eggs'] }, {}, 'A', 'B'))).toBe('Each egg?');
  });

  it('queues a missed problem once, even if missed again before it returns', () => {
    const source = new QuestionSource(1, seededRng(4));
    const first = source.next();
    source.record(first, false);
    const second = source.next();
    source.record(second, false);
    source.record(first, false);
    const keys = Array.from({ length: 8 }, () => {
      const q = source.next();
      source.record(q, true);
      return q.key;
    });
    expect(keys.filter((k) => k === first.key).length).toBeLessThanOrEqual(2);
    expect(keys).toContain(second.key);
  });

  it('uses "group" when a template has no group noun', () => {
    const parts = renderStory({ text: 'One {group}, two {groups}, {a_group}?', item: ['x', 'xs'] }, { a: 3 }, 'A', 'B');
    expect(storyText(parts)).toBe('One group, two groups, 3 groups?');
  });
});

describe('lesson edges', () => {
  const last = (frames: Frame[]) => (frames[frames.length - 1] as Frame).text;

  it('takes away several bunches at once', () => {
    const frames = bananaTenSub(30, 25);
    expect(frames.find((f) => f.text === 'Take away 20')?.say).toBe('Take away 2 bunches of 10.');
    expect(last(frames)).toBe('30 - 25 = 5');
  });

  it('halves and doubles five times, then splits when no ten appears', () => {
    expect(last(mulBreak(32, 3))).toBe('90 + 6 = 96');
  });

  it('cuts both numbers into equal parts for divisors like 30', () => {
    const frames = divBreak(90, 30);
    expect(frames.map((f) => f.say).join(' ')).toContain('Cut both numbers into 3 equal parts');
    expect(last(frames)).toBe('30 ÷ 10 = 3');
  });

  it('refuses a prime tree for numbers below 2', () => {
    expect(() => primeTree(1)).toThrow(RangeError);
    expect(() => primeTree(2.5)).toThrow(RangeError);
    expect(last(primeTree(7))).toBe('7 = 7');
  });
});
