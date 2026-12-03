import { Question } from '../engine/types';
import { bananaAdd, bananaSub, bananaTenAdd, bananaTenSub } from './bananas';
import { divBreak, mulBreak, primeTree } from './breakdown';
import { divCount, mulCount, skipCount } from './counting';
import { Lesson } from './types';

export * from './types';

/** Levels 1-3 use single bananas. Levels 4-6 build bunches of 10. */
const SINGLE_BANANA_LEVELS = new Set([1, 2, 3]);

/**
 * The teaching animation for a missed question, as a list of frames.
 * Which lesson plays depends on the level family (see docs/requirements.md FR-19).
 */
export function buildLesson(question: Question): Lesson {
  const [x, y, z] = question.operands as [number, number, number];
  switch (question.op) {
    case 'add':
      return SINGLE_BANANA_LEVELS.has(question.level) ? bananaAdd(x, y) : bananaTenAdd(x, y);
    case 'sub':
      return SINGLE_BANANA_LEVELS.has(question.level) ? bananaSub(x, y) : bananaTenSub(x, y);
    case 'skip':
      return skipCount(x, y, z);
    case 'mul':
      return question.level === 8 ? mulCount(x, y) : mulBreak(x, y);
    case 'div':
      return question.level === 9 ? divCount(x, y) : divBreak(x, y);
    case 'prime':
      return primeTree(x);
  }
}
