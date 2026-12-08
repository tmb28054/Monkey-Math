/**
 * "Oban goes to Math School": the short story that plays after a child picks their monkey (see schedule.ts).
 * It is drawn in code (see app/src/ui/IntroScene.tsx), so it adds no video file.
 *
 * Positions are fractions of the stage (0 = left or top, 1 = right or bottom), and
 * sizes are fractions of the stage's shorter side, so the scene fits any screen.
 */

export type IntroSceneId = 'wake' | 'pack' | 'travel' | 'school' | 'together';

export interface Pose {
  /** Centre of Oban, as fractions of the stage. */
  x: number;
  y: number;
  /** Oban's size, as a fraction of the stage's shorter side. */
  size: number;
}

export interface IntroSceneData {
  id: IntroSceneId;
  /** Words shown on screen for readers. */
  caption: string;
  /** Words read aloud. */
  say: string;
  /** The scene stays at least this long, even if the voice is quick or switched off. */
  minMs: number;
  /** Where Oban starts and ends in this scene. */
  from: Pose;
  to: Pose;
  /** Things in Oban's hands. */
  backpack: boolean;
  banana: boolean;
  /** Whether the Math School treehouse and the teacher are on screen. */
  school: boolean;
  teacher: boolean;
}

/** Oban is the blue-cap monkey; the teacher wears glasses. */
export const OBAN_AVATAR_ID = 'monkey-3';
export const TEACHER_AVATAR_ID = 'monkey-4';

const IN_TREE: Pose = { x: 0.21, y: 0.3, size: 0.22 };
const AT_HOME: Pose = { x: 0.34, y: 0.64, size: 0.26 };
const AT_SCHOOL: Pose = { x: 0.56, y: 0.64, size: 0.26 };
const CENTRE: Pose = { x: 0.5, y: 0.56, size: 0.4 };

export const INTRO_SCENES: readonly IntroSceneData[] = [
  {
    id: 'wake',
    caption: 'Good morning, Oban!',
    say: 'This is Oban. He wakes up in his jungle tree. Good morning, Oban!',
    minMs: 5000,
    from: IN_TREE,
    to: IN_TREE,
    backpack: false,
    banana: false,
    school: false,
    teacher: false,
  },
  {
    id: 'pack',
    caption: 'Backpack? Check! Banana? Check!',
    say: 'He climbs down and grabs his backpack and a banana.',
    minMs: 4500,
    from: IN_TREE,
    to: AT_HOME,
    backpack: true,
    banana: true,
    school: false,
    teacher: false,
  },
  {
    id: 'travel',
    caption: 'Off to Math School!',
    say: 'Then he hops and swings along the vines, all the way to Math School.',
    minMs: 5000,
    from: AT_HOME,
    to: AT_SCHOOL,
    backpack: true,
    banana: true,
    school: true,
    teacher: false,
  },
  {
    id: 'school',
    caption: 'Welcome, Oban! Are you ready to learn math?',
    say: 'The teacher waves. Welcome, Oban! Are you ready to learn math?',
    minMs: 5500,
    from: AT_SCHOOL,
    to: AT_SCHOOL,
    backpack: true,
    banana: true,
    school: true,
    teacher: true,
  },
  {
    id: 'together',
    caption: "Let's learn together!",
    say: "Oban says: let's learn together!",
    minMs: 4000,
    from: AT_SCHOOL,
    to: CENTRE,
    backpack: true,
    banana: false,
    school: true,
    teacher: true,
  },
];

/** How long the story lasts when nobody skips it. */
export function introLengthMs(scenes: readonly IntroSceneData[] = INTRO_SCENES): number {
  return scenes.reduce((total, scene) => total + scene.minMs, 0);
}
