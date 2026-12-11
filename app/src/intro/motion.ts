/**
 * Pure helpers for the cartoon motion in "Oban goes to Math School".
 * They hold the numbers (angles, timings, sound cues) so the drawing code stays simple and these can be tested without a screen.
 */
import { IntroCue, ObanAction } from './script';

/** One hop (up and back down) takes this long, so the "boing" sound lands with each landing. */
export const HOP_MS = 800;

/** How far an arm or leg swings, and where it rests, in degrees. Positive turns clockwise. */
export interface LimbMotion {
  /** Resting angle. Arms hang straight down at 0; about 150 reaches up and out. */
  rest: number;
  /** Swing either side of the rest angle. */
  swing: number;
}

export interface BodyMotion {
  /** The arm on the left of the screen. It turns clockwise to lift outwards. */
  leftArm: LimbMotion;
  /** The arm on the right of the screen. It turns the other way to lift outwards. */
  rightArm: LimbMotion;
  /** Legs swing opposite to each other. */
  leg: LimbMotion;
  /** The tail's sway. */
  tail: LimbMotion;
  /** Time for one swing in either direction. */
  swingMs: number;
}

const MOTIONS: Record<ObanAction, BodyMotion> = {
  idle: {
    leftArm: { rest: 4, swing: 4 },
    rightArm: { rest: -4, swing: 4 },
    leg: { rest: 0, swing: 0 },
    tail: { rest: 0, swing: 14 },
    swingMs: 700,
  },
  walk: {
    leftArm: { rest: 0, swing: 28 },
    rightArm: { rest: 0, swing: -28 },
    leg: { rest: 0, swing: 26 },
    tail: { rest: 0, swing: 18 },
    swingMs: 450,
  },
  hop: {
    leftArm: { rest: 35, swing: 25 },
    rightArm: { rest: -35, swing: -25 },
    leg: { rest: 0, swing: 20 },
    tail: { rest: 0, swing: 24 },
    swingMs: HOP_MS / 2,
  },
  wave: {
    leftArm: { rest: 4, swing: 3 },
    rightArm: { rest: -140, swing: 22 },
    leg: { rest: 0, swing: 0 },
    tail: { rest: 0, swing: 12 },
    swingMs: 330,
  },
  cheer: {
    leftArm: { rest: 125, swing: 14 },
    rightArm: { rest: -125, swing: -14 },
    leg: { rest: 0, swing: 8 },
    tail: { rest: 0, swing: 22 },
    swingMs: 300,
  },
};

export function bodyMotion(action: ObanAction): BodyMotion {
  return MOTIONS[action];
}

/** The angle of a limb at a point in its swing, where `phase` runs from -1 to 1. */
export function limbAngle(limb: LimbMotion, phase: number): number {
  'worklet';
  return limb.rest + limb.swing * phase;
}

type Transform = { translateX: number } | { translateY: number } | { rotate: string };

/** Turn by `deg` around a point that is (dx, dy) from the centre of the thing being turned. */
export function pivotAt(dx: number, dy: number, deg: number): Transform[] {
  'worklet';
  return [{ translateX: dx }, { translateY: dy }, { rotate: `${deg}deg` }, { translateX: -dx }, { translateY: -dy }];
}

/** Turn around the top middle, like an arm or leg hanging from its joint. */
export function pivotTop(height: number, deg: number): Transform[] {
  'worklet';
  return pivotAt(0, -height / 2, deg);
}

/** Turn around the bottom middle, like a tail or a tree swaying from its base. */
export function pivotBottom(height: number, deg: number): Transform[] {
  'worklet';
  return pivotAt(0, height / 2, deg);
}

/** How far the pupils move sideways, in the monkey's 100-unit drawing. `look` runs from -1 (left) to 1 (right). */
export function eyeShift(look: number): number {
  return Math.max(-1, Math.min(1, look)) * 3;
}

/** The moments (milliseconds from the start of a scene) at which a sound cue plays. */
export function cueTimes(cue: IntroCue, sceneMs: number): number[] {
  const times: number[] = [];
  const step = cue.every ?? Infinity;
  for (let t = cue.at; t < sceneMs; t += step) {
    times.push(t);
  }
  return times;
}

/**
 * Squash and stretch for a hop. `lift` is 0 at rest, up to 1 at the top of the hop (tall and thin),
 * and down to -1 in the crouch before it (short and wide).
 */
export function squash(lift: number): { scaleX: number; scaleY: number } {
  'worklet';
  return { scaleX: 1 - 0.12 * lift, scaleY: 1 + 0.16 * lift };
}

/** How high Oban rises in each bounce, as a fraction of his head width, and how long a bounce lasts. */
export function bounceFor(action: ObanAction): { rise: number; ms: number } {
  switch (action) {
    case 'hop':
      return { rise: 0.22, ms: HOP_MS };
    case 'walk':
      return { rise: 0.06, ms: 600 };
    case 'cheer':
      return { rise: 0.08, ms: 500 };
    default:
      return { rise: 0.015, ms: 1400 };
  }
}
