import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { playSfx } from '../audio/sfx';
import { colors, radius } from './theme';

interface Props {
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
  tone?: 'green' | 'yellow' | 'orange' | 'red' | 'plain';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  fontSize?: number;
  silent?: boolean;
  accessibilityLabel?: string;
  /** For choice buttons: tells screen readers which option is chosen. */
  selected?: boolean;
}

const BG = {
  green: colors.green,
  yellow: colors.banana,
  orange: colors.orange,
  red: colors.red,
  plain: colors.card,
} as const;

/** Buttons shrink a little while a finger is on them. */
export function pressScale(pressed: boolean): number {
  return pressed ? 0.96 : 1;
}

/** A large, easy-to-hit button (at least 56 dp tall). */
export function Button({
  label,
  onPress,
  onLongPress,
  tone = 'yellow',
  disabled = false,
  style,
  fontSize = 24,
  silent = false,
  accessibilityLabel,
  selected,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={() => {
        if (!silent) {
          playSfx('tap');
        }
        onPress();
      }}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: BG[tone], opacity: disabled ? 0.45 : 1, transform: [{ scale: pressScale(pressed) }] },
        style,
      ]}
    >
      <Text style={[styles.label, { fontSize, color: tone === 'green' || tone === 'red' ? '#fff' : colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    minWidth: 56,
    borderRadius: radius.button,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.ink,
  },
  label: {
    fontWeight: '800',
    textAlign: 'center',
  },
});
