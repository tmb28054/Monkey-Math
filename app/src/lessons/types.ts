import { StoryPart } from '../engine/types';

/** One bunch holds this many bananas. */
export const BUNCH = 10;

export interface BananaGroup {
  /** Full bunches of 10 bananas. */
  bunches: number;
  /** Single bananas. */
  ones: number;
  /** How many of the single bananas are crossed out (eaten or taken away). */
  crossed: number;
  label: string;
  tone: 'a' | 'b' | 'result';
}

export interface TreeNode {
  value: number;
  prime: boolean;
}

export type Visual =
  | { kind: 'bananas'; groups: BananaGroup[] }
  /** A number line. `visited` are the stops so far, the last one is where the monkey is. */
  | { kind: 'hops'; visited: number[]; max: number; direction: 'up' | 'down'; tally: string }
  /** Rows of a factor tree, top to bottom. */
  | { kind: 'tree'; rows: TreeNode[][] }
  /** Lines of working shown as text. The last line is highlighted. */
  | { kind: 'equation'; lines: string[] }
  /** A story question with its numbers highlighted. */
  | { kind: 'story'; parts: StoryPart[] };

export interface Frame {
  /** Text shown under the picture. May contain math symbols. */
  text: string;
  /** Text read aloud. Words only. */
  say: string;
  visual: Visual;
}

export type Lesson = Frame[];

export function ones(count: number, label: string, tone: BananaGroup['tone'], crossed = 0): BananaGroup {
  return { bunches: 0, ones: count, crossed, label, tone };
}

export function counted(total: number, label: string, tone: BananaGroup['tone'], crossed = 0): BananaGroup {
  return { bunches: Math.floor(total / BUNCH), ones: total % BUNCH, crossed, label, tone };
}
