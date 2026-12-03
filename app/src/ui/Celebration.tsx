import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  ZoomIn,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Banana, Monkey } from './art';
import { Avatar } from './avatars';
import { colors, radius } from './theme';

function Falling({ x, delay, size, height }: { x: number; delay: number; size: number; height: number }) {
  const y = useSharedValue(-80);
  const spin = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(delay, withTiming(height + 80, { duration: 2600 }));
    spin.value = withDelay(delay, withTiming(360, { duration: 2600 }));
    return () => {
      cancelAnimation(y);
      cancelAnimation(spin);
    };
  }, [delay, height, spin, y]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { rotate: `${spin.value}deg` }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.falling, { left: x }, style]}>
      <Banana size={size} />
    </Animated.View>
  );
}

interface Props {
  avatar: Avatar;
  /** The praise line, also spoken by the caller. */
  line: string;
  /** A bigger celebration for finishing a level. */
  big?: boolean;
  children?: React.ReactNode;
}

/** Cheering monkey with bananas raining down. */
export function Celebration({ avatar, line, big = false, children }: Props) {
  const { width, height } = useWindowDimensions();
  const count = big ? 22 : 12;
  const bananas = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i * 97) % 100) / 100 * (width - 50),
        delay: (i % 8) * 140,
        size: 36 + ((i * 13) % 24),
      })),
    [count, width],
  );
  const hop = useSharedValue(0);
  useEffect(() => {
    hop.value = withRepeat(withSequence(withTiming(-22, { duration: 260 }), withTiming(0, { duration: 260 })), -1);
    return () => cancelAnimation(hop);
  }, [hop]);
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {bananas.map((b, i) => (
        <Falling key={i} x={b.x} delay={b.delay} size={b.size} height={height} />
      ))}
      <Animated.View entering={ZoomIn.springify()} style={styles.card}>
        <Animated.View style={hopStyle}>
          <Monkey avatar={avatar} size={big ? 170 : 130} mood="cheer" />
        </Animated.View>
        <Text style={[styles.line, big && styles.lineBig]}>{line}</Text>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 243, 196, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 4,
    borderColor: colors.ink,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    maxWidth: 560,
    marginHorizontal: 24,
  },
  line: { fontSize: 30, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  lineBig: { fontSize: 38, color: colors.greenDark },
  falling: { position: 'absolute', top: 0 },
});
