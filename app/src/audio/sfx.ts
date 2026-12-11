import { AudioPlayer, createAudioPlayer } from 'expo-audio';

const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  hop: require('../../assets/sounds/hop.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  oops: require('../../assets/sounds/oops.wav'),
  complete: require('../../assets/sounds/complete.wav'),
  boing: require('../../assets/sounds/boing.wav'),
  pop: require('../../assets/sounds/pop.wav'),
  bell: require('../../assets/sounds/bell.wav'),
} as const;

export type Sfx = keyof typeof SOURCES;

const players = new Map<Sfx, AudioPlayer>();
let enabled = true;

export function setSfxEnabled(on: boolean): void {
  enabled = on;
}

/** Play a short sound effect. Failures are ignored so audio problems never block play. */
export function playSfx(name: Sfx): void {
  if (!enabled) {
    return;
  }
  try {
    let player = players.get(name);
    if (!player) {
      player = createAudioPlayer(SOURCES[name]);
      players.set(name, player);
    }
    player.seekTo(0);
    player.play();
  } catch {
    // Sound is a nicety. Ignore device audio errors.
  }
}
