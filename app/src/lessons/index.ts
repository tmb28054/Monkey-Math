import { Question } from '../engine/types';
import { bananaAdd, bananaSub, bananaTenAdd, bananaTenSub } from './bananas';
import { divBreak, mulBreak, primeTree } from './breakdown';
import { divCount, mulCount, skipCount } from './counting';
import { Frame, Lesson } from './types';

export * from './types';

/** Levels taught with single bananas. The other add and subtract levels use bunches of 10. */
const SINGLE_BANANA_LEVELS = new Set([1, 2, 3, 7, 8]);
/** Levels whose multiplication and division are taught by counting hops. Later levels break numbers down. */
const COUNTING_LEVELS = new Set([10, 11, 12, 13]);

const STORY_WORDS = { add: 'plus', sub: 'minus', mul: 'times', div: 'divided by' } as const;
const STORY_SIGNS = { add: '+', sub: '-', mul: '×', div: '÷' } as const;

/** Re-read a story with its numbers highlighted, then name the sum it asks for. */
function storyFrames(question: Question): Frame[] {
  if (!question.story || !(question.op in STORY_WORDS)) {
    return [];
  }
  const op = question.op as keyof typeof STORY_WORDS;
  const [x, y] = question.operands as [number, number];
  const text = question.story.map((p) => p.text).join('');
  return [
    {
      text: "Let's read it again",
      say: `Let's read it again. ${text}`,
      visual: { kind: 'story', parts: question.story },
    },
    {
      text: `${x} ${STORY_SIGNS[op]} ${y}`,
      say: `The story asks: what is ${x} ${STORY_WORDS[op]} ${y}?`,
      visual: { kind: 'equation', lines: [`${x} ${STORY_SIGNS[op]} ${y} = ?`] },
    },
  ];
}

function mathLesson(question: Question): Lesson {
  const [x, y, z] = question.operands as [number, number, number];
  switch (question.op) {
    case 'add':
      return SINGLE_BANANA_LEVELS.has(question.level) ? bananaAdd(x, y) : bananaTenAdd(x, y);
    case 'sub':
      return SINGLE_BANANA_LEVELS.has(question.level) ? bananaSub(x, y) : bananaTenSub(x, y);
    case 'skip':
      return skipCount(x, y, z);
    case 'mul':
      return COUNTING_LEVELS.has(question.level) ? mulCount(x, y) : mulBreak(x, y);
    case 'div':
      return COUNTING_LEVELS.has(question.level) ? divCount(x, y) : divBreak(x, y);
    case 'prime':
      return primeTree(x);
  }
}

/**
 * The teaching animation for a missed question, as a list of frames.
 * Which lesson plays depends on the level family (see docs/requirements.md FR-19).
 * Story questions first re-read the story, then play the matching number lesson.
 */
export function buildLesson(question: Question): Lesson {
  return [...storyFrames(question), ...mathLesson(question)];
}
