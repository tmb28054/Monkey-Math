import * as Speech from 'expo-speech';

let enabled = true;
let failedOnce = false;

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
        rate: 0.9,
        pitch: 1.1,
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
