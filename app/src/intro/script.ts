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

/** What Oban's body is doing: arms, legs and tail move to match (see motion.ts). */
export type ObanAction = 'idle' | 'walk' | 'hop' | 'wave' | 'cheer';

/** Sounds the story plays, a subset of the app's sound effects. */
export type IntroSfx = 'boing' | 'pop' | 'bell' | 'complete';

/** A sound to play during a scene. */
export interface IntroCue {
  sfx: IntroSfx;
  /** Milliseconds after the scene starts. */
  at: number;
  /** Play again at this interval until the scene ends. */
  every?: number;
}

/** A slow camera move: zoom in or out a little and slide sideways so the scenery behind Oban drifts. */
export interface CameraMove {
  /** Scale of the whole picture at the start and end of the scene. Always above 1 so edges never show. */
  zoomFrom: number;
  zoomTo: number;
  /** Sideways slide as a fraction of the stage width, at the start and end of the scene. */
  panFrom: number;
  panTo: number;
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
  /** What Oban's body is doing, and whether his body shows (in his tree only his head and arms do). */
  action: ObanAction;
  body: boolean;
  /** Oban's expression, and where his eyes look from -1 (left) to 1 (right). */
  mood: 'happy' | 'cheer' | 'think';
  look: number;
  /** Who is talking, so their mouth moves while the story is read aloud. The narrator is not a character. */
  speaker: 'oban' | 'teacher' | null;
  camera: CameraMove;
  sounds: readonly IntroCue[];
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
const AT_SCHOOL: Pose = { x: 0.48, y: 0.64, size: 0.26 };
const CENTRE: Pose = { x: 0.46, y: 0.56, size: 0.3 };

export const INTRO_SCENES: readonly IntroSceneData[] = [
  {
    id: 'wake',
    mood: 'think',
    look: 0,
    action: 'cheer',
    body: false,
    speaker: null,
    camera: { zoomFrom: 1.06, zoomTo: 1.08, panFrom: 0, panTo: 0 },
    sounds: [],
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
    mood: 'happy',
    look: 0.6,
    action: 'walk',
    body: true,
    speaker: null,
    camera: { zoomFrom: 1.08, zoomTo: 1.06, panFrom: 0, panTo: 0.01 },
    sounds: [{ sfx: 'pop', at: 2200 }],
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
    mood: 'cheer',
    look: 1,
    action: 'hop',
    body: true,
    speaker: null,
    camera: { zoomFrom: 1.06, zoomTo: 1.08, panFrom: 0.01, panTo: 0.03 },
    sounds: [{ sfx: 'boing', at: 700, every: 800 }],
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
    mood: 'happy',
    look: 1,
    action: 'idle',
    body: true,
    speaker: 'teacher',
    camera: { zoomFrom: 1.08, zoomTo: 1.07, panFrom: 0.03, panTo: 0.03 },
    sounds: [{ sfx: 'bell', at: 150 }],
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
    mood: 'cheer',
    look: 0,
    action: 'cheer',
    body: true,
    speaker: 'oban',
    camera: { zoomFrom: 1.07, zoomTo: 1.1, panFrom: 0.03, panTo: 0 },
    sounds: [{ sfx: 'complete', at: 300 }],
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
