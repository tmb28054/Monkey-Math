/**
 * A small stand-in for react-native-reanimated in component tests.
 * Reanimated 4 cannot start its JS fallback under Jest, so this fake covers only
 * what the app uses. Animations jump straight to their end value, and
 * useAnimatedStyle runs its style function so that code is still exercised.
 */
import { Text, View } from 'react-native';

/** An entering animation preset: every builder method returns the preset again. */
function preset(): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  for (const name of ['springify', 'delay', 'duration']) {
    p[name] = () => p;
  }
  return p;
}

export const FadeIn = preset();
export const FadeInDown = preset();
export const ZoomIn = preset();

export const useSharedValue = <T,>(initial: T) => ({ value: initial });
export const useAnimatedStyle = (fn: () => object) => fn();
export const withTiming = <T,>(to: T) => to;
export const withSpring = <T,>(to: T) => to;
export const withDelay = <T,>(_ms: number, animation: T) => animation;
export const withSequence = <T,>(...steps: T[]) => steps[steps.length - 1];
export const withRepeat = <T,>(animation: T) => animation;
/** Easing curves are only passed along to animations, which the fake finishes at once. */
const curve = (f: unknown) => f;
export const Easing = {
  linear: (t: number) => t,
  quad: (t: number) => t * t,
  in: curve,
  out: curve,
  inOut: curve,
};
export const cancelAnimation = jest.fn();

const Animated = { View, Text };
export default Animated;
