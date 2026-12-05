export type Op = 'add' | 'sub' | 'mul' | 'div' | 'skip' | 'prime';

/** Random number source. Injected so tests can be deterministic. */
export interface Rng {
  /** Float in [0, 1). */
  next(): number;
}

/** A piece of a story question. Numbers are separate parts so they can be highlighted. */
export interface StoryPart {
  text: string;
  number: boolean;
}

export interface Question {
  /** Random id for this presentation of the question. */
  id: string;
  level: number;
  op: Op;
  /**
   * Numbers behind the question.
   * add/sub/mul/div: [left, right]
   * skip: [step, startMultiple, missingIndex]; term i is (startMultiple + i) * step
   * prime: [n]
   */
  operands: number[];
  /** Text shown to the child. */
  prompt: string;
  /** Text read aloud. Contains words, never math symbols. */
  spoken: string;
  /** A number, or the sorted prime factors for 'prime'. */
  answer: number | number[];
  /** Normalised identity of the problem, used for repeat checks and most-missed stats. */
  key: string;
  /** Story levels only: the story, split so numbers can be highlighted. */
  story?: StoryPart[];
}

export interface LevelInfo {
  level: number;
  title: string;
  ops: Op[];
}
