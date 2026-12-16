import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { primeTiles } from '../engine/levels';
import { Button } from './Button';
import { ScreenLayout, screenLayout } from './layout';
import { colors, radius } from './theme';

export const MAX_DIGITS = 4;

/** Tablet sizes, used when no layout is passed. */
const DEFAULT_LAYOUT = screenLayout(800, 1280);

interface PadProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  layout?: ScreenLayout;
}

/** A rubout symbol over the word, so the key cannot be mistaken for anything else. */
const DELETE_LABEL = '⌫\nDelete';
const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

/** Big on-screen number pad: digits, a red Delete key and a Go button. */
export function NumberPad({ value, onChange, onSubmit, disabled = false, layout = DEFAULT_LAYOUT }: PadProps) {
  // No side padding: labels like "Go" must fit inside narrow phone keys.
  const key = { width: layout.keyWidth, height: layout.keyHeight, paddingHorizontal: 0 };
  const row = [styles.row, { gap: layout.keyGap }];
  const press = (digit: string) => {
    if (value.length < MAX_DIGITS) {
      // No leading zeros except a single zero.
      onChange(value === '0' ? digit : value + digit);
    }
  };
  return (
    <View style={[styles.pad, { gap: layout.keyGap }]}>
      {ROWS.map((digits) => (
        <View key={digits.join('')} style={row}>
          {digits.map((d) => (
            <Button key={d} label={d} tone="plain" style={key} fontSize={layout.keyFont} disabled={disabled} onPress={() => press(d)} />
          ))}
        </View>
      ))}
      <View style={row}>
        <Button
          label={DELETE_LABEL}
          accessibilityLabel="Delete"
          tone="red"
          style={[key, styles.deleteKey]}
          fontSize={layout.keyFont - 14}
          disabled={disabled || value.length === 0}
          onPress={() => onChange(value.slice(0, -1))}
        />
        <Button label="0" tone="plain" style={key} fontSize={layout.keyFont} disabled={disabled} onPress={() => press('0')} />
        <Button
          label="Go"
          tone="green"
          style={key}
          fontSize={layout.keyFont - 4}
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
  layout?: ScreenLayout;
}

/** Levels 14 and 15: tap prime tiles to build the factor list, then Go. */
export function PrimeTiles({ n, chosen, onChange, onSubmit, disabled = false, layout = DEFAULT_LAYOUT }: TilesProps) {
  const key = { width: layout.keyWidth, height: layout.keyHeight, paddingHorizontal: 0 };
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
          label={DELETE_LABEL}
          accessibilityLabel="Remove last"
          tone="red"
          style={[key, styles.deleteKey]}
          fontSize={20}
          disabled={disabled || chosen.length === 0}
          onPress={() => onChange(chosen.slice(0, -1))}
        />
        <Button
          label="Go"
          tone="green"
          style={[key, { width: layout.keyWidth * 2 + layout.keyGap }]}
          fontSize={30}
          disabled={disabled || chosen.length === 0}
          onPress={onSubmit}
        />
      </View>
    </View>
  );
}

/** Shows what the child has entered so far. */
export function AnswerBox({
  text,
  placeholder,
  layout = DEFAULT_LAYOUT,
}: {
  text: string;
  placeholder: string;
  layout?: ScreenLayout;
}) {
  return (
    <View
      style={[styles.box, { minHeight: layout.answerHeight, minWidth: layout.answerWidth }]}
      accessibilityLabel={text ? `Your answer ${text}` : 'Your answer is empty'}
    >
      <Text style={[styles.boxText, { fontSize: layout.answerFont }, !text && styles.boxPlaceholder]}>
        {text || placeholder}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Two lines of text need the whole key height, so no top and bottom padding.
  deleteKey: { paddingVertical: 0 },
  pad: { gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  tiles: { gap: 14, alignItems: 'center' },
  tileRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', maxWidth: 360 },
  tile: { width: 76, height: 66, paddingHorizontal: 0 },
  box: {
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 4,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  boxText: { fontWeight: '800', color: colors.ink, letterSpacing: 2 },
  boxPlaceholder: { color: colors.locked },
});
