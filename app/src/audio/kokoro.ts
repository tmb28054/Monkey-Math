import { requireOptionalNativeModule } from 'expo';

/**
 * Thin wrapper around the Kokoro native module (app/modules/kokoro-voice).
 * It runs the voice on the tablet with sherpa-onnx; nothing goes online.
 * The module is missing in Expo Go and on non-ARM devices, so every call
 * checks for it. Tests replace this file with a fake.
 */
interface KokoroNative {
  isBundled(): boolean;
  load(): Promise<boolean>;
  benchmark(text: string, sid: number): Promise<number>;
  speak(text: string, sid: number, speed: number): Promise<void>;
  stop(): void;
}

const native = requireOptionalNativeModule<KokoroNative>('KokoroVoice');

/** True when this build and device carry the Kokoro voice. */
export function kokoroBundled(): boolean {
  return native !== null && native.isBundled();
}

/** The calls below are only made after kokoroBundled() returned true. */
const engine = (): KokoroNative => native as KokoroNative;

export const loadKokoro = (): Promise<boolean> => engine().load();
export const benchmarkKokoro = (text: string, sid: number): Promise<number> => engine().benchmark(text, sid);
export const speakKokoro = (text: string, sid: number, speed: number): Promise<void> =>
  engine().speak(text, sid, speed);
export const stopKokoro = (): void => engine().stop();
