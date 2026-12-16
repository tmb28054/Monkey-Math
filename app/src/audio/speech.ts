import * as Speech from 'expo-speech';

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
    Speech.stop();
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
  });
}

export function stopSpeaking(): void {
  Speech.stop();
}
