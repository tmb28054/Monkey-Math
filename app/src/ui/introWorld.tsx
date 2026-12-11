/**
 * The scenery for "Oban goes to Math School": sky, sun, clouds, hills, tree, vines, the treehouse school and a butterfly.
 * Everything is drawn in code with thick dark outlines to match the rest of the app, and a few things move all the time.
 */
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { pivotAt, pivotTop } from '../intro/motion';
import { colors } from './theme';

export interface Size {
  width: number;
  height: number;
}

const INK = colors.ink;
const OUTLINE = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' } as const;

/** Where the ground starts, as a fraction of the stage height. */
export const GROUND = 0.72;

/** Moves its children sideways as the camera pans. Layers further back move less, which gives depth. */
export function Layer({
  pan,
  factor,
  size,
  children,
}: {
  pan: { value: number };
  factor: number;
  size: Size;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -pan.value * size.width * factor }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      {children}
    </Animated.View>
  );
}

export function Sky({ size }: { size: Size }) {
  return (
    <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} testID="intro-sky">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#86D0FF" />
          <Stop offset="1" stopColor="#E6F6FF" />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={size.width} height={size.height} fill="url(#sky)" />
    </Svg>
  );
}

/** A happy sun whose rays turn slowly. */
export function Sun({ size }: { size: Size }) {
  const m = Math.min(size.width, size.height);
  const r = 0.07 * m;
  const box = 4 * r;
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.value = withRepeat(withTiming(360, { duration: 24000, easing: Easing.linear }), -1);
  }, [spin]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const position = { position: 'absolute', left: 0.58 * size.width - box / 2, top: 0.13 * size.height - box / 2, width: box, height: box } as const;
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <>
      <Animated.View style={[position, style]} testID="intro-sun-rays">
        <Svg width={box} height={box} viewBox="-50 -50 100 100">
          {rays.map((deg) => (
            <Path key={deg} d="M-5 -34 L0 -48 L5 -34 Z" fill="#FFC21A" {...OUTLINE} strokeWidth={1.6} transform={`rotate(${deg})`} />
          ))}
        </Svg>
      </Animated.View>
      <Svg width={box} height={box} viewBox="-50 -50 100 100" style={position} testID="intro-sun">
        <Circle cx={0} cy={0} r={28} fill={colors.banana} {...OUTLINE} />
        <Circle cx={-9} cy={-5} r={3.2} fill={INK} />
        <Circle cx={9} cy={-5} r={3.2} fill={INK} />
        <Path d="M-10 6 Q0 17 10 6" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
        <Circle cx={-16} cy={4} r={4} fill="#FFA94D" opacity={0.6} />
        <Circle cx={16} cy={4} r={4} fill="#FFA94D" opacity={0.6} />
      </Svg>
    </>
  );
}

/** A cloud that floats gently to and fro. */
export function Cloud({ size, x, y, scale, ms }: { size: Size; x: number; y: number; scale: number; ms: number }) {
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.value = withRepeat(withSequence(withTiming(1, { duration: ms }), withTiming(-1, { duration: ms })), -1);
  }, [drift, ms]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: drift.value * 0.06 * size.width }] }));
  const w = 0.3 * Math.min(size.width, size.height) * scale;
  return (
    <Animated.View
      style={[styles.abs, { left: x * size.width, top: y * size.height, width: w, height: w * 0.5 }, style]}
      testID="intro-cloud"
    >
      <Svg width={w} height={w * 0.5} viewBox="0 0 120 60">
        <G fill="#FFFFFF" stroke="#BFE3F8" strokeWidth={3}>
          <Circle cx={36} cy={38} r={20} />
          <Circle cx={62} cy={28} r={24} />
          <Circle cx={88} cy={38} r={18} />
          <Rect x={30} y={38} width={66} height={18} rx={9} stroke="none" />
        </G>
        <Rect x={32} y={36} width={62} height={18} rx={9} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

/** A band of rolling hills, wider than the stage so it can slide without showing an edge. */
export function Hills({ size, base, rise, fill }: { size: Size; base: number; rise: number; fill: string }) {
  const { width: w, height: h } = size;
  const total = 1.3 * w;
  const y = base * h;
  const up = rise * h;
  return (
    <Svg
      width={total}
      height={h}
      style={[styles.abs, { left: -0.15 * w, top: 0 }]}
      testID="intro-hills"
    >
      <Path
        d={`M0 ${h} L0 ${y} Q${total * 0.15} ${y - up} ${total * 0.3} ${y} T${total * 0.6} ${y} T${total * 0.9} ${y} T${total} ${y} L${total} ${h} Z`}
        fill={fill}
      />
    </Svg>
  );
}

/** Grass, a path for Oban to walk along, and flowers. */
export function Ground({ size }: { size: Size }) {
  const { width: w, height: h } = size;
  const m = Math.min(w, h);
  const top = GROUND * h;
  const flowers: Array<[number, number, string]> = [
    [0.08, 0.8, '#FF6FA5'],
    [0.46, 0.93, '#FFFFFF'],
    [0.62, 0.78, '#FF8FB1'],
    [0.9, 0.9, '#FFFFFF'],
    [0.27, 0.95, '#FF6FA5'],
  ];
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} testID="intro-ground">
      <Path
        d={`M-10 ${top} Q${0.25 * w} ${top - 0.02 * h} ${0.5 * w} ${top} T${w + 10} ${top} L${w + 10} ${h} L-10 ${h} Z`}
        fill={colors.tone.result}
        {...OUTLINE}
      />
      <Ellipse cx={0.52 * w} cy={0.88 * h} rx={0.42 * w} ry={0.035 * h} fill="#EBCB8B" />
      {flowers.map(([fx, fy, color]) => (
        <G key={`${fx}-${fy}`}>
          <Path d={`M${fx * w} ${fy * h} l0 ${0.03 * h}`} stroke={colors.greenDark} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={fx * w} cy={fy * h} r={0.012 * m} fill={color} {...OUTLINE} strokeWidth={2} />
          <Circle cx={fx * w} cy={fy * h} r={0.005 * m} fill={colors.banana} />
        </G>
      ))}
    </Svg>
  );
}

/** Oban's home tree: an outlined trunk, and leaves that sway. */
export function HomeTree({ size }: { size: Size }) {
  const { width: w, height: h } = size;
  const m = Math.min(w, h);
  const sway = useSharedValue(0);
  useEffect(() => {
    sway.value = withRepeat(withSequence(withTiming(1, { duration: 1800 }), withTiming(-1, { duration: 1800 })), -1);
  }, [sway]);
  const pivotX = 0.21 * w - w / 2;
  const pivotY = 0.4 * h - h / 2;
  const style = useAnimatedStyle(() => ({ transform: pivotAt(pivotX, pivotY, 1.4 * sway.value) }));
  const puffs: Array<[number, number, number]> = [
    [0.21, 0.26, 0.16],
    [0.11, 0.33, 0.1],
    [0.31, 0.33, 0.1],
    [0.15, 0.17, 0.08],
    [0.28, 0.18, 0.08],
  ];
  return (
    <>
      <Svg width={w} height={h} style={StyleSheet.absoluteFill} testID="intro-tree">
        <Path
          d={`M${0.165 * w} ${0.3 * h} L${0.255 * w} ${0.3 * h} Q${0.235 * w} ${0.55 * h} ${0.285 * w} ${GROUND * h} L${0.135 * w} ${GROUND * h} Q${0.185 * w} ${0.55 * h} ${0.165 * w} ${0.3 * h} Z`}
          fill={colors.brown}
          {...OUTLINE}
        />
        <Path d={`M${0.19 * w} ${0.45 * h} q${0.012 * w} ${0.03 * h} 0 ${0.06 * h}`} stroke="#6B4220" strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path d={`M${0.225 * w} ${0.55 * h} q${-0.01 * w} ${0.03 * h} 0 ${0.06 * h}`} stroke="#6B4220" strokeWidth={3} fill="none" strokeLinecap="round" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none" testID="intro-leaves">
        <Svg width={w} height={h}>
          {puffs.map(([cx, cy, r]) => (
            <Circle key={`o${cx}-${cy}`} cx={cx * w} cy={cy * h} r={r * m} fill={INK} stroke={INK} strokeWidth={7} />
          ))}
          {puffs.map(([cx, cy, r]) => (
            <Circle key={`f${cx}-${cy}`} cx={cx * w} cy={cy * h} r={r * m} fill={colors.green} />
          ))}
          {puffs.map(([cx, cy, r]) => (
            <Circle key={`h${cx}-${cy}`} cx={(cx - r * 0.3) * w} cy={(cy - r * 0.3) * h} r={r * 0.4 * m} fill="#4CC26B" opacity={0.8} />
          ))}
        </Svg>
      </Animated.View>
    </>
  );
}

/** Two vines from Oban's tree to the school, with leaves. */
export function Vines({ size }: { size: Size }) {
  const { width: w, height: h } = size;
  const m = Math.min(w, h);
  const curve = (dy: number) => `M${0.28 * w} ${0.36 * h} Q${0.47 * w} ${(0.62 + dy) * h} ${0.66 * w} ${0.36 * h}`;
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * 0.28 * w + 2 * (1 - t) * t * 0.47 * w + t * t * 0.66 * w,
    y: (1 - t) * (1 - t) * 0.36 * h + 2 * (1 - t) * t * 0.62 * h + t * t * 0.36 * h,
  });
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} testID="intro-vine">
      {[0, 0.05].map((dy) => (
        <G key={dy}>
          <Path d={curve(dy)} stroke={INK} strokeWidth={0.02 * m} fill="none" strokeLinecap="round" />
          <Path d={curve(dy)} stroke={colors.greenDark} strokeWidth={0.012 * m} fill="none" strokeLinecap="round" />
        </G>
      ))}
      {[0.2, 0.4, 0.6, 0.8].map((t) => (
        <Ellipse key={t} cx={at(t).x} cy={at(t).y + 0.02 * h} rx={0.02 * m} ry={0.012 * m} fill={colors.green} {...OUTLINE} strokeWidth={2} />
      ))}
    </Svg>
  );
}

/** The Math School treehouse: trunk, ladder, deck, house with a chalkboard window, roof, flag and a sign. */
export function School({ size }: { size: Size }) {
  const { width: w, height: h } = size;
  const m = Math.min(w, h);
  const wood = colors.orangeSoft;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} testID="intro-school">
      {/* trunk and ladder */}
      <Path
        d={`M${0.745 * w} ${0.5 * h} L${0.805 * w} ${0.5 * h} Q${0.8 * w} ${0.62 * h} ${0.84 * w} ${GROUND * h} L${0.71 * w} ${GROUND * h} Q${0.75 * w} ${0.62 * h} ${0.745 * w} ${0.5 * h} Z`}
        fill={colors.brown}
        {...OUTLINE}
      />
      <G stroke={INK} strokeWidth={4} strokeLinecap="round">
        <Path d={`M${0.65 * w} ${0.52 * h} L${0.64 * w} ${GROUND * h}`} />
        <Path d={`M${0.69 * w} ${0.52 * h} L${0.68 * w} ${GROUND * h}`} />
        {[0.57, 0.62, 0.67].map((y) => (
          <Path key={y} d={`M${0.652 * w} ${y * h} L${0.688 * w} ${y * h}`} />
        ))}
      </G>
      {/* deck */}
      <Rect x={0.62 * w} y={0.5 * h} width={0.32 * w} height={0.025 * h} rx={6} fill="#C58B4E" {...OUTLINE} />
      {/* house */}
      <Rect x={0.64 * w} y={0.3 * h} width={0.28 * w} height={0.2 * h} fill={wood} {...OUTLINE} />
      {[0.34, 0.38, 0.42, 0.46].map((y) => (
        <Path key={y} d={`M${0.64 * w} ${y * h} L${0.92 * w} ${y * h}`} stroke="#E8C79B" strokeWidth={2} />
      ))}
      {/* chalkboard window */}
      <Rect x={0.66 * w} y={0.335 * h} width={0.1 * w} height={0.09 * h} rx={6} fill="#2F6B4F" stroke="#8B5A2B" strokeWidth={5} />
      <SvgText x={0.71 * w} y={0.39 * h} fontSize={0.03 * m} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
        1+1=2
      </SvgText>
      {/* round window */}
      <Circle cx={0.865 * w} cy={0.36 * h} r={0.025 * m} fill="#BDE6FF" stroke="#8B5A2B" strokeWidth={5} />
      {/* roof and flag */}
      <Path d={`M${0.61 * w} ${0.31 * h} L${0.78 * w} ${0.17 * h} L${0.95 * w} ${0.31 * h} Z`} fill="#D9473A" {...OUTLINE} />
      <Path d={`M${0.78 * w} ${0.17 * h} L${0.78 * w} ${0.11 * h}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <Path d={`M${0.78 * w} ${0.11 * h} L${0.84 * w} ${0.13 * h} L${0.78 * w} ${0.15 * h} Z`} fill={colors.banana} {...OUTLINE} strokeWidth={2} />
      {/* sign */}
      <Path d={`M${0.73 * w} ${0.525 * h} L${0.73 * w} ${0.55 * h} M${0.9 * w} ${0.525 * h} L${0.9 * w} ${0.55 * h}`} stroke={INK} strokeWidth={3} />
      <Rect x={0.7 * w} y={0.55 * h} width={0.23 * w} height={0.065 * h} rx={10} fill={colors.card} {...OUTLINE} />
      <SvgText x={0.815 * w} y={0.595 * h} fontSize={0.036 * m} fontWeight="bold" fill={INK} textAnchor="middle">
        Math School
      </SvgText>
    </Svg>
  );
}

/** The school bell, which swings when it rings. */
export function SchoolBell({ size, ringing }: { size: Size; ringing: boolean }) {
  const swing = useSharedValue(0);
  useEffect(() => {
    swing.value = ringing
      ? withRepeat(withSequence(withTiming(1, { duration: 160 }), withTiming(-1, { duration: 160 })), -1)
      : withTiming(0, { duration: 200 });
  }, [swing, ringing]);
  const side = 0.07 * Math.min(size.width, size.height);
  const style = useAnimatedStyle(() => ({ transform: pivotTop(side, 22 * swing.value) }));
  return (
    <Animated.View
      style={[styles.abs, { left: 0.925 * size.width, top: 0.3 * size.height, width: side, height: side }, style]}
      testID="intro-bell"
    >
      <Svg width={side} height={side} viewBox="0 0 40 40">
        <Path d="M20 2 L20 8" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <Path d="M8 28 Q8 10 20 8 Q32 10 32 28 Z" fill={colors.banana} {...OUTLINE} strokeWidth={2.5} />
        <Circle cx={20} cy={32} r={4} fill={colors.bananaDark} stroke={INK} strokeWidth={2} />
      </Svg>
    </Animated.View>
  );
}

/** A butterfly that flutters about, flapping its wings. */
export function Butterfly({ size }: { size: Size }) {
  const fly = useSharedValue(0);
  const flap = useSharedValue(0);
  useEffect(() => {
    fly.value = withRepeat(withSequence(withTiming(1, { duration: 2600 }), withTiming(-1, { duration: 2600 })), -1);
    flap.value = withRepeat(withSequence(withTiming(1, { duration: 140 }), withTiming(-1, { duration: 140 })), -1);
  }, [fly, flap]);
  const path = useAnimatedStyle(() => ({
    transform: [{ translateX: fly.value * 0.14 * size.width }, { translateY: -Math.abs(fly.value) * 0.05 * size.height }],
  }));
  const wings = useAnimatedStyle(() => ({ transform: [{ scaleX: 0.55 + 0.45 * Math.abs(flap.value) }] }));
  const box = 0.06 * Math.min(size.width, size.height);
  return (
    <Animated.View style={[styles.abs, { left: 0.42 * size.width, top: 0.27 * size.height, width: box, height: box }, path]} testID="intro-butterfly">
      <Animated.View style={wings}>
        <Svg width={box} height={box} viewBox="0 0 40 40">
          <Ellipse cx={11} cy={14} rx={9} ry={11} fill="#FF8FB1" {...OUTLINE} strokeWidth={2} />
          <Ellipse cx={29} cy={14} rx={9} ry={11} fill="#FF8FB1" {...OUTLINE} strokeWidth={2} />
          <Ellipse cx={12} cy={27} rx={6} ry={7} fill="#FFB35C" {...OUTLINE} strokeWidth={2} />
          <Ellipse cx={28} cy={27} rx={6} ry={7} fill="#FFB35C" {...OUTLINE} strokeWidth={2} />
          <Rect x={18} y={8} width={4} height={26} rx={2} fill={INK} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
});
