import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { BodyMotion, bodyMotion, limbAngle, pivotBottom, pivotTop } from '../intro/motion';
import { ObanAction } from '../intro/script';
import { Banana, Monkey, Mood } from './art';
import { Avatar } from './avatars';
import { colors } from './theme';

/** The whole figure is this many times as tall as the head is wide. */
export const FIGURE_HEIGHT = 1.5;

const LINE = { stroke: colors.ink, strokeWidth: 2.5 } as const;

/** Blink every few seconds: the eyes close for a moment. */
function useBlink(): boolean {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    let reopen: ReturnType<typeof setTimeout> | undefined;
    const id = setInterval(() => {
      setBlink(true);
      reopen = setTimeout(() => setBlink(false), 140);
    }, 2600);
    return () => {
      clearInterval(id);
      clearTimeout(reopen);
    };
  }, []);
  return blink;
}

/** While `talking`, the mouth opens and closes. Otherwise it keeps the given mood. */
function useMouth(talking: boolean, mood: Mood): Mood {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!talking) {
      setOpen(false);
      return undefined;
    }
    const id = setInterval(() => setOpen((o) => !o), 200);
    return () => clearInterval(id);
  }, [talking]);
  if (!talking) {
    return mood;
  }
  return open ? 'cheer' : 'happy';
}

/** A swing value that runs back and forth between -1 and 1 for as long as the figure is on screen. */
function useSwing(swingMs: number) {
  const swing = useSharedValue(0);
  useEffect(() => {
    swing.value = withRepeat(
      withSequence(withTiming(1, { duration: swingMs }), withTiming(-1, { duration: swingMs })),
      -1,
    );
  }, [swing, swingMs]);
  return swing;
}

interface LimbProps {
  motion: BodyMotion;
  swing: { value: number };
  side: number;
  fur: string;
  belly: string;
}

function Arm({
  which,
  motion,
  swing,
  side,
  fur,
  belly,
  holding,
}: LimbProps & { which: 'left' | 'right'; holding?: React.ReactNode }) {
  const w = 0.17 * side;
  const h = 0.42 * side;
  const limb = which === 'left' ? motion.leftArm : motion.rightArm;
  const style = useAnimatedStyle(() => ({ transform: pivotTop(h, limbAngle(limb, swing.value)) }));
  return (
    <Animated.View
      style={[styles.part, { left: (which === 'left' ? 0.07 : 0.76) * side, top: 0.76 * side, width: w, height: h }, style]}
      testID={`intro-arm-${which}`}
    >
      <Svg width={w} height={h} viewBox="0 0 17 42">
        <Rect x={2.5} y={1.5} width={12} height={34} rx={6} fill={fur} {...LINE} />
        <Circle cx={8.5} cy={34} r={7} fill={belly} {...LINE} />
      </Svg>
      {holding}
    </Animated.View>
  );
}

function Leg({ which, motion, swing, side, fur, belly }: LimbProps & { which: 'left' | 'right' }) {
  const w = 0.22 * side;
  const h = 0.4 * side;
  // The legs swing opposite to each other.
  const sign = which === 'left' ? 1 : -1;
  const style = useAnimatedStyle(() => ({ transform: pivotTop(h, sign * limbAngle(motion.leg, swing.value)) }));
  return (
    <Animated.View
      style={[styles.part, { left: (which === 'left' ? 0.24 : 0.54) * side, top: 1.1 * side, width: w, height: h }, style]}
      testID={`intro-leg-${which}`}
    >
      <Svg width={w} height={h} viewBox="0 0 22 40">
        <Rect x={3.5} y={1.5} width={15} height={29} rx={7} fill={fur} {...LINE} />
        <Ellipse cx={11} cy={34} rx={10} ry={5} fill={belly} {...LINE} />
      </Svg>
    </Animated.View>
  );
}

function Tail({ motion, swing, side, fur }: Omit<LimbProps, 'belly'>) {
  const w = 0.3 * side;
  const h = 0.5 * side;
  const style = useAnimatedStyle(() => ({ transform: pivotBottom(h, limbAngle(motion.tail, swing.value)) }));
  return (
    <Animated.View style={[styles.part, { left: 0.66 * side, top: 0.98 * side, width: w, height: h }, style]} testID="intro-tail">
      <Svg width={w} height={h} viewBox="0 0 30 50">
        <Path d="M4 47 C 30 43, 2 18, 24 5" fill="none" stroke={colors.ink} strokeWidth={10} strokeLinecap="round" />
        <Path d="M4 47 C 30 43, 2 18, 24 5" fill="none" stroke={fur} strokeWidth={6} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** A small blue backpack, worn on the back. */
function Backpack({ side }: { side: number }) {
  const size = 0.5 * side;
  return (
    <View style={[styles.part, { left: -0.16 * side, top: 0.74 * side }]} testID="intro-backpack">
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Path d="M14 9 Q20 -1 26 9" stroke={colors.ink} strokeWidth={3} fill="none" />
        <Rect x={5} y={8} width={30} height={30} rx={9} fill="#3B82F6" stroke={colors.ink} strokeWidth={2.5} />
        <Rect x={11} y={22} width={18} height={11} rx={4} fill="#2563EB" stroke={colors.ink} strokeWidth={2} />
        <Path d="M10 14 Q14 11 18 13" stroke="#93C5FD" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

interface Props {
  avatar: Avatar;
  /** Width of the head. The whole figure is FIGURE_HEIGHT times as tall. */
  side: number;
  action: ObanAction;
  mood: Mood;
  /** The mouth moves while true. */
  talking?: boolean;
  /** Where the eyes look, from -1 (left) to 1 (right). */
  look?: number;
  /** Whether the body, legs and tail show. Without them only the head and arms do. */
  body?: boolean;
  backpack?: boolean;
  banana?: boolean;
}

/** A full cartoon monkey: outlined head, body, swinging arms and legs, a swaying tail, blinking eyes and a talking mouth. */
export function CartoonMonkey({
  avatar,
  side,
  action,
  mood,
  talking = false,
  look = 0,
  body = true,
  backpack = false,
  banana = false,
}: Props) {
  const motion = bodyMotion(action);
  const swing = useSwing(motion.swingMs);
  const blink = useBlink();
  const mouth = useMouth(talking, mood);
  const limb = { motion, swing, side, fur: avatar.fur, belly: avatar.belly };
  return (
    <View style={{ width: side, height: FIGURE_HEIGHT * side }}>
      {body ? (
        <>
          <View style={[styles.part, styles.shadow, { left: 0.1 * side, top: 1.42 * side, width: 0.8 * side, height: 0.12 * side }]} />
          <Tail {...limb} />
          {backpack ? <Backpack side={side} /> : null}
          <Leg which="left" {...limb} />
          <Leg which="right" {...limb} />
          <Svg
            width={0.64 * side}
            height={0.62 * side}
            viewBox="0 0 64 62"
            style={[styles.part, { left: 0.18 * side, top: 0.7 * side }]}
          >
            <Ellipse cx={32} cy={32} rx={28} ry={29} fill={avatar.fur} {...LINE} />
            <Ellipse cx={32} cy={37} rx={18} ry={20} fill={avatar.belly} />
          </Svg>
        </>
      ) : null}
      <Arm which="left" {...limb} />
      <Arm
        which="right"
        {...limb}
        holding={
          banana ? (
            <View style={[styles.part, { left: -0.05 * side, top: 0.3 * side }]} testID="intro-banana">
              <Banana size={0.4 * side} />
            </View>
          ) : null
        }
      />
      <View style={styles.part}>
        <Monkey avatar={avatar} size={side} mood={mouth} outline look={look} blink={blink} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  part: { position: 'absolute' },
  shadow: { backgroundColor: 'rgba(59,42,26,0.18)', borderRadius: 999 },
});
