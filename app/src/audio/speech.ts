import * as Speech from 'expo-speech';
import { benchmarkKokoro, kokoroBundled, loadKokoro, speakKokoro, stopKokoro } from './kokoro';

let enabled = true;
let failedOnce = false;
/** The voice chosen at start-up. Null means the tablet's default voice. */
let voiceId: string | null = null;
/** A voice installed on the tablet, as reported by the speech engine. */
export interface VoiceInfo {
  identifier: string;
  name: string;
  language: string;
  quality: string;
}
/**
 * Pick the most natural English voice installed on the tablet. The app has no internet
 * permission, so voices that need the network are skipped. US English comes first, then other
 * English. Enhanced (higher quality) voices beat the default ones. Null when nothing fits.
 */
export function pickVoice(voices: readonly VoiceInfo[]): string | null {
  const score = (v: VoiceInfo): number => {
    const lang = v.language.toLowerCase().replace('_', '-');
    return (
      (lang === 'en-us' ? 100 : 50) +
      (v.quality === 'Enhanced' ? 40 : 0) +
      (v.identifier.toLowerCase().includes('local') ? 5 : 0)
    );
  };
  const usable = voices.filter(
    (v) => v.language.toLowerCase().startsWith('en') && !v.identifier.toLowerCase().includes('network'),
  );
  // Ties go to the identifier that sorts first, so the choice is the same every launch.
  const ranked = [...usable].sort((a, b) => score(b) - score(a) || a.identifier.localeCompare(b.identifier));
  return ranked[0]?.identifier ?? null;
}
/** Look up the installed voices and keep the best one. A failure keeps the default voice. */
export async function loadBestVoice(): Promise<void> {
  try {
    voiceId = pickVoice(await Speech.getAvailableVoicesAsync());
  } catch {
    voiceId = null;
  }
}

export function setSpeechEnabled(on: boolean): void {
  enabled = on;
  if (!on) {
    stopSpeaking();
  }
}

/** True when the voice engine reported an error. Shown on the settings screen. */
export function speechFailed(): boolean {
  return failedOnce;
}

/** Longest we wait for a voice to finish before moving on. */
function fallbackMs(text: string): number {
  return Math.max(1800, text.length * 85);
}

/** Kokoro speaker 18 is "am_puck", the US male voice the owner picked. */
export const KOKORO_SPEAKER = 18;
export const KOKORO_SPEED = 0.95;
/**
 * Kokoro is used only when it makes speech at least this much faster than real time, so
 * the first words start soon after a line is asked for. Slower tablets keep their own voice.
 */
export const FAST_ENOUGH = 0.6;
/** Where the measured speed is saved, so the test runs once per tablet. */
export const SPEED_KEY = 'kokoro_rtf';
const BENCHMARK_LINE = 'What is seven plus eight?';

/** Settings storage the voice check needs (the app's Store). */
export interface KvStore {
  getKv(key: string): Promise<string | null>;
  setKv(key: string, value: string): Promise<void>;
}

let kokoroOn = false;

/** True once Kokoro passed the speed check on this tablet. */
export function usingKokoro(): boolean {
  return kokoroOn;
}

/**
 * Load the Kokoro voice and turn it on if this tablet is fast enough. The speed is measured
 * once (seconds of work per second of speech, best of two runs) and saved. Any failure
 * leaves the tablet's own voice in use. Runs in the background after start-up.
 */
export async function initKokoro(store: KvStore): Promise<boolean> {
  kokoroOn = false;
  if (!kokoroBundled()) {
    return false;
  }
  try {
    await loadKokoro();
    const saved = await store.getKv(SPEED_KEY);
    let rtf = saved === null ? NaN : Number(saved);
    if (!Number.isFinite(rtf)) {
      // The first run warms the engine up, so the second is the fair one.
      const first = await benchmarkKokoro(BENCHMARK_LINE, KOKORO_SPEAKER);
      rtf = Math.min(first, await benchmarkKokoro(BENCHMARK_LINE, KOKORO_SPEAKER));
      await store.setKv(SPEED_KEY, String(rtf));
    }
    kokoroOn = rtf <= FAST_ENOUGH;
  } catch {
    kokoroOn = false;
  }
  return kokoroOn;
}

function speakWithTablet(text: string, finish: () => void): void {
  try {
    Speech.stop();
    Speech.speak(text, {
      // Normal pitch and a gentle pace sound far more natural than a raised pitch.
      rate: 0.92,
      pitch: 1.0,
      ...(voiceId ? { voice: voiceId } : {}),
      onDone: finish,
      onStopped: finish,
      onError: () => {
        failedOnce = true;
        finish();
      },
    });
  } catch {
    failedOnce = true;
    finish();
  }
}

/**
 * Read text aloud. The promise resolves when speech ends, or after a fallback delay
 * when speech is off or no voice is available, so animations never get stuck.
 */
export function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve();
      }
    };
    const timer = setTimeout(finish, fallbackMs(text) + 4000);
    if (!enabled) {
      clearTimeout(timer);
      setTimeout(finish, fallbackMs(text));
      return;
    }
    if (kokoroOn) {
      stopKokoro();
      Speech.stop();
      speakKokoro(text, KOKORO_SPEAKER, KOKORO_SPEED).then(finish, () => {
        // Kokoro broke: use the tablet's voice from now on.
        kokoroOn = false;
        speakWithTablet(text, finish);
      });
      return;
    }
    speakWithTablet(text, finish);
  });
}

export function stopSpeaking(): void {
  Speech.stop();
  if (kokoroOn) {
    stopKokoro();
  }
}
