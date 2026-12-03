import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { primeTiles } from '../engine/levels';
import { Button } from './Button';
import { colors, radius } from './theme';

export const MAX_DIGITS = 4;

interface PadProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

/** Big on-screen number pad: digits, backspace and a Go button. */
export function NumberPad({ value, onChange, onSubmit, disabled = false }: PadProps) {
  const press = (digit: string) => {
    if (value.length < MAX_DIGITS) {
      // No leading zeros except a single zero.
      onChange(value === '0' ? digit : value + digit);
    }
  };
  return (
    <View style={styles.pad}>
      {ROWS.map((row) => (
        <View key={row.join('')} style={styles.row}>
          {row.map((d) => (
            <Button key={d} label={d} tone="plain" style={styles.key} fontSize={34} disabled={disabled} onPress={() => press(d)} />
          ))}
        </View>
      ))}
      <View style={styles.row}>
        <Button
          label="⌫"
          accessibilityLabel="Backspace"
          tone="orange"
          style={styles.key}
          fontSize={30}
          disabled={disabled || value.length === 0}
          onPress={() => onChange(value.slice(0, -1))}
        />
        <Button label="0" tone="plain" style={styles.key} fontSize={34} disabled={disabled} onPress={() => press('0')} />
        <Button
          label="Go"
          tone="green"
          style={styles.key}
          fontSize={30}
          disabled={disabled || value.length === 0}
          onPress={onSubmit}
        />
      </View>
    </View>
  );
}

interface TilesProps {
  n: number;
  chosen: number[];
  onChange: (next: number[]) => void;
  onSubmit: () => void;
  disabled?: boolean;
}

/** Levels 10 and 11: tap prime tiles to build the factor list, then Go. */
export function PrimeTiles({ n, chosen, onChange, onSubmit, disabled = false }: TilesProps) {
  return (
    <View style={styles.tiles}>
      <View style={styles.tileRow}>
        {primeTiles(n).map((p) => (
          <Button
            key={p}
            label={String(p)}
            tone="yellow"
            style={styles.tile}
            fontSize={30}
            disabled={disabled || chosen.length >= 6}
            onPress={() => onChange([...chosen, p])}
          />
        ))}
      </View>
      <View style={styles.row}>
        <Button
          label="⌫"
          accessibilityLabel="Remove last"
          tone="orange"
          style={styles.key}
          fontSize={30}
          disabled={disabled || chosen.length === 0}
          onPress={() => onChange(chosen.slice(0, -1))}
        />
        <Button
          label="Go"
          tone="green"
          style={[styles.key, styles.goWide]}
          fontSize={30}
          disabled={disabled || chosen.length === 0}
          onPress={onSubmit}
        />
      </View>
    </View>
  );
}

/** Shows what the child has entered so far. */
export function AnswerBox({ text, placeholder }: { text: string; placeholder: string }) {
  return (
    <View style={styles.box} accessibilityLabel={text ? `Your answer ${text}` : 'Your answer is empty'}>
      <Text style={[styles.boxText, !text && styles.boxPlaceholder]}>{text || placeholder}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  key: { width: 92, height: 72 },
  goWide: { width: 194 },
  tiles: { gap: 14, alignItems: 'center' },
  tileRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', maxWidth: 360 },
  tile: { width: 76, height: 66, paddingHorizontal: 0 },
  box: {
    minWidth: 220,
    minHeight: 84,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 4,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  boxText: { fontSize: 52, fontWeight: '800', color: colors.ink, letterSpacing: 2 },
  boxPlaceholder: { color: colors.locked },
});
