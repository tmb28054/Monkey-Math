import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { REQUIRED_CORRECT, levelInfo } from '../engine/levels';
import { LevelState, Profile, Store } from '../store/store';
import { Banana, Monkey } from './art';
import { avatarById } from './avatars';
import { Button } from './Button';
import { FaceModal } from './FacePicker';
import { screenLayout } from './layout';
import { colors, radius } from './theme';

interface Props {
  profile: Profile;
  states: LevelState[];
  onPlay: (level: number) => void;
  onSwitch: () => void;
  onChangeFace: (avatarId: string) => void;
}

function Tile({
  state,
  locked,
  current,
  onPress,
}: {
  state: LevelState;
  locked: boolean;
  current: boolean;
  onPress: () => void;
}) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (current) {
      pulse.value = withRepeat(withSequence(withTiming(1.06, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
    }
  }, [current, pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const info = levelInfo(state.level);

  return (
    <Animated.View style={style}>
      <Pressable
        disabled={locked}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ disabled: locked }}
        accessibilityLabel={`Level ${state.level}, ${info.title}${locked ? ', locked' : ''}${state.completed ? ', done' : ''}`}
        style={[
          styles.tile,
          locked && styles.locked,
          state.completed && styles.done,
          current && styles.current,
        ]}
      >
        <Text style={styles.number}>{locked ? '🔒' : state.level}</Text>
        <Text style={styles.name} numberOfLines={2}>
          {info.title}
        </Text>
        {state.completed ? (
          <Banana size={30} />
        ) : !locked && state.correctCount > 0 ? (
          <Text style={styles.count}>
            {state.correctCount}/{REQUIRED_CORRECT}
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

/** A profile named "adult" (any capitals) has every level open. */
export function isAdult(profile: Profile): boolean {
  return profile.nickname.trim().toLowerCase() === 'adult';
}
/** A jungle path of 21 levels. The next level to play pulses. */
export function LevelMapScreen({ profile, states, onPlay, onSwitch, onChangeFace }: Props) {
  const [picking, setPicking] = useState(false);
  const { width, height } = useWindowDimensions();
  const layout = screenLayout(width, height);
  const unlocked = isAdult(profile) ? states.length : Store.unlockedLevel(states);
  const firstOpen = states.find((s) => !s.completed)?.level ?? states.length;
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Monkey avatar={avatarById(profile.avatar)} size={layout.mapMonkey} />
        <View style={styles.headerText}>
          <Text style={[styles.hello, { fontSize: layout.helloFont }]} numberOfLines={1} adjustsFontSizeToFit>
            Hi {profile.nickname}!
          </Text>
          <Text style={[styles.sub, { fontSize: layout.subFont }]} numberOfLines={1}>
            Pick a level
          </Text>
        </View>
        <View style={styles.headerButtons}>
          <Button label="Change face" tone="plain" fontSize={layout.switchFont} onPress={() => setPicking(true)} />
          <Button label="Switch monkey" tone="plain" fontSize={layout.switchFont} onPress={onSwitch} />
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.grid}>
        {states.map((s) => (
          <Tile
            key={s.level}
            state={s}
            locked={s.level > unlocked}
            current={s.level === Math.min(firstOpen, unlocked)}
            onPress={() => onPlay(s.level)}
          />
        ))}
      </ScrollView>
      <FaceModal
        visible={picking}
        selected={profile.avatar}
        onSelect={(id) => {
          setPicking(false);
          onChangeFace(id);
        }}
        onClose={() => setPicking(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerText: { flex: 1 },
  headerButtons: { gap: 8 },
  hello: { fontSize: 34, fontWeight: '900', color: colors.greenDark },
  sub: { fontSize: 20, color: colors.inkSoft },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14, paddingBottom: 24 },
  tile: {
    width: 150,
    minHeight: 150,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 4,
    borderColor: colors.ink,
  },
  locked: { backgroundColor: colors.locked, opacity: 0.7 },
  done: { backgroundColor: colors.leaf },
  current: { backgroundColor: colors.banana },
  number: { fontSize: 44, fontWeight: '900', color: colors.ink },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  count: { fontSize: 18, fontWeight: '800', color: colors.greenDark },
});
