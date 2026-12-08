import React, { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';
import { speak, stopSpeaking } from '../audio/speech';
import { INTRO_SCENES, IntroSceneData, OBAN_AVATAR_ID, Pose, TEACHER_AVATAR_ID } from '../intro/script';
import { Banana, Monkey } from './art';
import { avatarById } from './avatars';
import { Button } from './Button';
import { colors, radius } from './theme';

interface Size {
  width: number;
  height: number;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The jungle, Oban's home tree, the vines and Math School. */
function Background({ size, scene }: { size: Size; scene: IntroSceneData }) {
  const { width: w, height: h } = size;
  const m = Math.min(w, h);
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} testID="intro-background">
      <Rect x={0} y={0} width={w} height={h} fill={colors.sky} />
      <Circle cx={0.86 * w} cy={0.12 * h} r={0.08 * m} fill={colors.banana} />
      <Rect x={0} y={0.72 * h} width={w} height={0.28 * h} fill={colors.tone.result} />
      {/* Oban's home tree */}
      <Rect x={0.165 * w} y={0.3 * h} width={0.09 * w} height={0.42 * h} fill={colors.brown} />
      <Circle cx={0.21 * w} cy={0.26 * h} r={0.16 * m} fill={colors.green} />
      <Circle cx={0.11 * w} cy={0.33 * h} r={0.1 * m} fill={colors.green} />
      <Circle cx={0.31 * w} cy={0.33 * h} r={0.1 * m} fill={colors.green} />
      {scene.school ? (
        <>
          {/* Vines from home to school */}
          <Path
            d={`M${0.28 * w} ${0.36 * h} Q${0.47 * w} ${0.62 * h} ${0.66 * w} ${0.36 * h}`}
            stroke={colors.greenDark}
            strokeWidth={0.012 * m}
            fill="none"
            testID="intro-vine"
          />
          {/* Math School treehouse */}
          <Rect x={0.73 * w} y={0.44 * h} width={0.09 * w} height={0.28 * h} fill={colors.brown} />
          <Rect x={0.62 * w} y={0.28 * h} width={0.31 * w} height={0.18 * h} fill={colors.orangeSoft} stroke={colors.ink} strokeWidth={3} />
          <Path d={`M${0.6 * w} ${0.29 * h} L${0.775 * w} ${0.16 * h} L${0.95 * w} ${0.29 * h} Z`} fill="#C0392B" />
          <Rect x={0.645 * w} y={0.48 * h} width={0.26 * w} height={0.08 * h} rx={8} fill={colors.card} stroke={colors.ink} strokeWidth={3} />
          <SvgText
            x={0.775 * w}
            y={0.535 * h}
            fontSize={0.045 * m}
            fontWeight="bold"
            fill={colors.ink}
            textAnchor="middle"
          >
            Math School
          </SvgText>
        </>
      ) : null}
    </Svg>
  );
}

/** A small blue backpack, drawn beside Oban. */
function Backpack({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" testID="intro-backpack">
      <Rect x={6} y={8} width={28} height={30} rx={8} fill="#3B82F6" stroke={colors.ink} strokeWidth={2} />
      <Rect x={12} y={22} width={16} height={10} rx={3} fill="#2563EB" />
      <Path d="M14 8 Q20 0 26 8" stroke={colors.ink} strokeWidth={3} fill="none" />
    </Svg>
  );
}

function place(pose: Pose, size: Size) {
  const side = pose.size * Math.min(size.width, size.height);
  return { left: pose.x * size.width - side / 2, top: pose.y * size.height - side / 2, side };
}

/** Oban, moving from the scene's start pose to its end pose. */
function Oban({ scene, size }: { scene: IntroSceneData; size: Size }) {
  const start = place(scene.from, size);
  const end = place(scene.to, size);
  const x = useSharedValue(start.left);
  const y = useSharedValue(start.top);
  const bounce = useSharedValue(0);

  useEffect(() => {
    const moving = scene.from !== scene.to;
    x.value = withTiming(end.left, { duration: moving ? 2500 : 300 });
    y.value = withTiming(end.top, { duration: moving ? 2500 : 300 });
    // Hop along the vines while travelling; otherwise a gentle bob.
    const hop = scene.id === 'travel' ? -0.12 * end.side : -0.04 * end.side;
    bounce.value = withRepeat(withSequence(withTiming(hop, { duration: 350 }), withTiming(0, { duration: 350 })), -1);
    // end.* follow from the scene and the stage size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, size.width, size.height]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value + bounce.value }],
  }));

  return (
    <Animated.View style={[styles.actor, { width: end.side, height: end.side }, style]} testID="intro-oban">
      <Monkey avatar={avatarById(OBAN_AVATAR_ID)} size={end.side} mood={scene.id === 'wake' ? 'think' : 'cheer'} />
      {scene.backpack ? (
        <View style={[styles.prop, { left: -end.side * 0.3, top: end.side * 0.45 }]}>
          <Backpack size={end.side * 0.45} />
        </View>
      ) : null}
      {scene.banana ? (
        <View style={[styles.prop, { left: end.side * 0.8, top: end.side * 0.5 }]} testID="intro-banana">
          <Banana size={end.side * 0.4} />
        </View>
      ) : null}
    </Animated.View>
  );
}

function Teacher({ size }: { size: Size }) {
  const spot = place({ x: 0.775, y: 0.37, size: 0.18 }, size);
  const wave = useSharedValue(0);
  useEffect(() => {
    wave.value = withRepeat(withSequence(withTiming(-10, { duration: 300 }), withTiming(10, { duration: 300 })), -1);
  }, [wave]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${wave.value}deg` }] }));
  return (
    <Animated.View
      entering={FadeIn}
      style={[styles.actor, { left: spot.left, top: spot.top }, style]}
      testID="intro-teacher"
    >
      <Monkey avatar={avatarById(TEACHER_AVATAR_ID)} size={spot.side} mood="cheer" />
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
  const finished = useRef(false);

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
  const onLayout = (e: LayoutChangeEvent) =>
    setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });

  return (
    <View style={styles.root} onLayout={onLayout} testID="intro" accessibilityLabel="Oban goes to Math School">
      {size.width > 0 ? (
        <>
          <Background size={size} scene={scene} />
          <Oban scene={scene} size={size} />
          {scene.teacher ? <Teacher size={size} /> : null}
        </>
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
  prop: { position: 'absolute' },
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
