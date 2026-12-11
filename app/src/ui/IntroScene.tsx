import React, { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { playSfx } from '../audio/sfx';
import { speak, stopSpeaking } from '../audio/speech';
import { bounceFor, cueTimes, squash } from '../intro/motion';
import { INTRO_SCENES, IntroSceneData, OBAN_AVATAR_ID, Pose, TEACHER_AVATAR_ID } from '../intro/script';
import { avatarById } from './avatars';
import { Button } from './Button';
import { CartoonMonkey, FIGURE_HEIGHT } from './cartoon';
import {
  Butterfly,
  Cloud,
  Ground,
  Hills,
  HomeTree,
  Layer,
  School,
  SchoolBell,
  Size,
  Sky,
  Sun,
  Vines,
} from './introWorld';
import { colors, radius } from './theme';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Oban waits a moment (a crouch), moves, overshoots a little and settles. */
const ANTICIPATION_MS = 300;
const TRAVEL_MS = 2500;

function place(pose: Pose, size: Size) {
  const side = pose.size * Math.min(size.width, size.height);
  return { left: pose.x * size.width - side / 2, top: pose.y * size.height - side / 2, side };
}

/** Oban: walks, hops with squash and stretch, and moves his arms, legs, tail, eyes and mouth. */
function Oban({ scene, size }: { scene: IntroSceneData; size: Size }) {
  const start = place(scene.from, size);
  const end = place(scene.to, size);
  const height = FIGURE_HEIGHT * end.side;
  const x = useSharedValue(start.left);
  const y = useSharedValue(start.top);
  const lift = useSharedValue(0);
  const bounce = bounceFor(scene.action);
  const rise = bounce.rise * end.side;
  useEffect(() => {
    const moving = scene.from !== scene.to;
    const glide = (to: number, overshoot: number) =>
      moving
        ? withDelay(
            ANTICIPATION_MS,
            withSequence(
              withTiming(to + overshoot, { duration: TRAVEL_MS, easing: Easing.inOut(Easing.quad) }),
              withTiming(to, { duration: 250 }),
            ),
          )
        : withTiming(to, { duration: 300 });
    x.value = glide(end.left, 0.04 * end.side);
    y.value = glide(end.top, 0);
    // Crouch, spring up, come down, settle: the squash and stretch come from this one number.
    lift.value = withRepeat(
      withSequence(
        withTiming(-0.8, { duration: 0.2 * bounce.ms }),
        withTiming(1, { duration: 0.35 * bounce.ms, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 0.35 * bounce.ms, easing: Easing.in(Easing.quad) }),
        withTiming(0, { duration: 0.1 * bounce.ms }),
      ),
      -1,
    );
    // end.* and bounce follow from the scene and the stage size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, size.width, size.height]);
  const style = useAnimatedStyle(() => {
    const s = squash(lift.value);
    return {
      transform: [
        { translateX: x.value },
        { translateY: y.value - Math.max(lift.value, 0) * rise },
        // Squash and stretch pivot on the feet.
        { translateY: height / 2 },
        { scaleX: s.scaleX },
        { scaleY: s.scaleY },
        { translateY: -height / 2 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.actor, { width: end.side, height }, style]} testID="intro-oban">
      <CartoonMonkey
        avatar={avatarById(OBAN_AVATAR_ID)}
        side={end.side}
        action={scene.action}
        mood={scene.mood}
        talking={scene.speaker === 'oban'}
        look={scene.look}
        body={scene.body}
        backpack={scene.backpack}
        banana={scene.banana}
      />
    </Animated.View>
  );
}

/** The teacher stands on the treehouse deck and waves. */
function Teacher({ size, talking }: { size: Size; talking: boolean }) {
  const side = 0.17 * Math.min(size.width, size.height);
  // The feet reach about 1.45 head widths below the top of the head, and the deck is at half the stage height.
  const left = 0.81 * size.width - side / 2;
  const top = 0.5 * size.height - 1.45 * side;
  return (
    <Animated.View entering={FadeIn} style={[styles.actor, { left, top }]} testID="intro-teacher">
      <CartoonMonkey avatar={avatarById(TEACHER_AVATAR_ID)} side={side} action="wave" mood="happy" look={-0.8} talking={talking} />
    </Animated.View>
  );
}

interface Props {
  /** Called when the story ends or the child taps Skip. */
  onDone: () => void;
}

/** "Oban goes to Math School", narrated, with a Skip button the whole time. */
export function IntroScene({ onDone }: Props) {
  const [index, setIndex] = useState(0);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [ringing, setRinging] = useState(false);
  const finished = useRef(false);
  const zoom = useSharedValue(1);
  const pan = useSharedValue(0);
  const finish = () => {
    if (!finished.current) {
      finished.current = true;
      stopSpeaking();
      onDone();
    }
  };
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      for (let i = 0; i < INTRO_SCENES.length; i += 1) {
        if (cancelled) {
          return;
        }
        setIndex(i);
        const scene = INTRO_SCENES[i] as IntroSceneData;
        await Promise.all([speak(scene.say), wait(scene.minMs)]);
      }
      if (!cancelled) {
        finish();
      }
    };
    void run();
    return () => {
      cancelled = true;
      stopSpeaking();
    };
    // The story never changes while it is on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const scene = INTRO_SCENES[index] as IntroSceneData;
  // A slow camera move, and the scene's sound effects.
  useEffect(() => {
    const { camera, minMs } = scene;
    zoom.value = camera.zoomFrom;
    pan.value = camera.panFrom;
    zoom.value = withTiming(camera.zoomTo, { duration: minMs, easing: Easing.linear });
    pan.value = withTiming(camera.panTo, { duration: minMs, easing: Easing.linear });
    const timers = scene.sounds.flatMap((cue) => cueTimes(cue, minMs).map((at) => setTimeout(() => playSfx(cue.sfx), at)));
    return () => timers.forEach(clearTimeout);
  }, [scene, zoom, pan]);
  // The school bell rings as Oban arrives.
  useEffect(() => {
    if (scene.id !== 'school') {
      setRinging(false);
      return undefined;
    }
    setRinging(true);
    const stop = setTimeout(() => setRinging(false), 1500);
    return () => clearTimeout(stop);
  }, [scene.id]);
  const camera = useAnimatedStyle(() => ({ transform: [{ scale: zoom.value }] }));
  const onLayout = (e: LayoutChangeEvent) =>
    setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });
  return (
    <View style={styles.root} onLayout={onLayout} testID="intro" accessibilityLabel="Oban goes to Math School">
      {size.width > 0 ? (
        <Animated.View style={[StyleSheet.absoluteFill, camera]} testID="intro-camera">
          <Layer pan={pan} factor={0.05} size={size}>
            <Sky size={size} />
            <Sun size={size} />
            <Cloud size={size} x={0.08} y={0.08} scale={1} ms={6000} />
            <Cloud size={size} x={0.5} y={0.2} scale={0.7} ms={8000} />
          </Layer>
          <Layer pan={pan} factor={0.3} size={size}>
            <Hills size={size} base={0.6} rise={0.07} fill="#BDE9C4" />
          </Layer>
          <Layer pan={pan} factor={0.6} size={size}>
            <Hills size={size} base={0.67} rise={0.05} fill="#97DDA6" />
          </Layer>
          <Layer pan={pan} factor={1} size={size}>
            <Ground size={size} />
            <HomeTree size={size} />
            {scene.school ? (
              <>
                <Vines size={size} />
                <School size={size} />
                <SchoolBell size={size} ringing={ringing} />
              </>
            ) : null}
            <Butterfly size={size} />
            <Oban scene={scene} size={size} />
            {scene.teacher ? <Teacher size={size} talking={scene.speaker === 'teacher'} /> : null}
          </Layer>
        </Animated.View>
      ) : null}
      <View style={styles.skip}>
        <Button label="Skip" tone="plain" fontSize={22} onPress={finish} />
      </View>
      <Animated.View key={scene.id} entering={FadeIn} style={styles.captionBox}>
        <Text style={styles.caption}>{scene.caption}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.sky, overflow: 'hidden' },
  actor: { position: 'absolute', left: 0, top: 0 },
  skip: { position: 'absolute', top: 16, right: 16, zIndex: 2 },
  captionBox: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 32,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 3,
    borderColor: colors.ink,
    backgroundColor: colors.card,
  },
  caption: { fontSize: 28, fontWeight: '800', color: colors.ink, textAlign: 'center' },
});
