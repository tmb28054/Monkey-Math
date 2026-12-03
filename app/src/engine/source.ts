import { generateQuestion, levelInfo } from './levels';
import { defaultRng, pick, randomId } from './rng';
import { Op, Question, Rng } from './types';

/** Other questions that must be answered before a missed one may return. */
export const REPLAY_GAP = 3;
/** The same op may appear at most this many times in a row on a mixed level. */
export const MAX_OP_STREAK = 3;

interface Missed {
  question: Question;
  wait: number;
}

/**
 * Endless stream of questions for one level.
 * Call next() for a question, then record() with the child's result.
 */
export class QuestionSource {
  private readonly rng: Rng;
  private readonly ops: Op[];
  private readonly missed: Missed[] = [];
  private readonly recentOps: Op[] = [];
  private last: Question | undefined;

  constructor(
    readonly level: number,
    rng: Rng = defaultRng,
  ) {
    this.rng = rng;
    this.ops = Array.from(new Set(levelInfo(level).ops));
  }

  next(): Question {
    const due = this.missed.findIndex((m) => m.wait <= 0 && m.question.key !== this.last?.key);
    let question: Question;
    if (due >= 0) {
      const [entry] = this.missed.splice(due, 1);
      question = { ...(entry as Missed).question, id: randomId(this.rng) };
    } else {
      question = generateQuestion(this.level, this.rng, { last: this.last, op: this.chooseOp() });
    }
    this.last = question;
    this.recentOps.push(question.op);
    if (this.recentOps.length > MAX_OP_STREAK) {
      this.recentOps.shift();
    }
    return question;
  }

  record(question: Question, correct: boolean): void {
    for (const m of this.missed) {
      m.wait -= 1;
    }
    if (!correct && !this.missed.some((m) => m.question.key === question.key)) {
      this.missed.push({ question, wait: REPLAY_GAP });
    }
  }

  private chooseOp(): Op | undefined {
    if (this.ops.length < 2) {
      return undefined;
    }
    let candidates = this.ops;
    const tail = this.recentOps;
    const first = tail[0];
    if (tail.length === MAX_OP_STREAK && first !== undefined && tail.every((o) => o === first)) {
      candidates = this.ops.filter((o) => o !== first);
    }
    return pick(this.rng, candidates);
  }
}
