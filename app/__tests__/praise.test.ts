import { ENCOURAGE, PRAISE, pickLine } from '../src/audio/praise';
import { seededRng } from '../src/engine';

describe('praise lines', () => {
  it('has the required message and varied lines', () => {
    expect(PRAISE).toContain("Good job! You're doing great!");
    expect(new Set(PRAISE).size).toBe(PRAISE.length);
    expect(PRAISE.length).toBeGreaterThanOrEqual(10);
  });

  it('never repeats the previous line', () => {
    const rng = seededRng(4);
    let last: string | undefined;
    for (let i = 0; i < 300; i += 1) {
      const line = pickLine(PRAISE, rng, last);
      expect(line).not.toBe(last);
      last = line;
    }
  });

  it('works with a single line', () => {
    expect(pickLine(['only'], seededRng(1), 'only')).toBe('only');
  });

  it('encouragement is kind and has no negative words', () => {
    for (const line of ENCOURAGE) {
      expect(line).not.toMatch(/wrong|bad|fail|incorrect/i);
    }
  });

  it('spelling is correct in the praise lines', () => {
    for (const line of PRAISE) {
      expect(line).not.toMatch(/grate|your doing/i);
    }
  });
});
