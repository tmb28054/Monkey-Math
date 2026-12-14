import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Monkey } from './art';
import { Avatar, CHRISTMAS_AVATARS, MONKEY_AVATARS, isChristmasSeason } from './avatars';
import { Button } from './Button';
import { colors, radius } from './theme';
interface PickerProps {
  selected: string;
  onSelect: (avatarId: string) => void;
  size?: number;
}
function Faces({ faces, selected, onSelect, size }: PickerProps & { faces: readonly Avatar[]; size: number }) {
  return (
    <View style={styles.row}>
      {faces.map((a) => (
        <Pressable
          key={a.id}
          onPress={() => onSelect(a.id)}
          accessibilityRole="button"
          accessibilityLabel={a.name}
          accessibilityState={{ selected: selected === a.id }}
          style={[styles.choice, selected === a.id && styles.chosen]}
        >
          <Monkey avatar={a} size={size} />
        </Pressable>
      ))}
    </View>
  );
}
/** Every monkey face to choose from. The Christmas faces show from 1 December to 6 January. */
export function FacePicker({ selected, onSelect, size = 72 }: PickerProps) {
  const christmas = isChristmasSeason(Date.now());
  return (
    <View style={styles.picker}>
      <Text style={styles.heading}>Monkeys</Text>
      <Faces faces={MONKEY_AVATARS} selected={selected} onSelect={onSelect} size={size} />
      {christmas ? (
        <>
          <Text style={styles.heading}>Christmas</Text>
          <Faces faces={CHRISTMAS_AVATARS} selected={selected} onSelect={onSelect} size={size} />
        </>
      ) : null}
    </View>
  );
}
/** A pop-up for changing a monkey's face. Choosing a face saves it and closes the pop-up. */
export function FaceModal({
  visible,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selected: string;
  onSelect: (avatarId: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Pick your face</Text>
          <ScrollView contentContainerStyle={styles.scroll}>
            <FacePicker selected={selected} onSelect={onSelect} />
          </ScrollView>
          <Button label="Close" tone="plain" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  picker: { gap: 8, alignItems: 'center' },
  heading: { fontSize: 22, fontWeight: '800', color: colors.greenDark },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  choice: { padding: 6, borderRadius: radius.card, borderWidth: 4, borderColor: 'transparent' },
  chosen: { borderColor: colors.green, backgroundColor: colors.leaf },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '92%',
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 4,
    borderColor: colors.ink,
  },
  title: { fontSize: 30, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  scroll: { paddingBottom: 8 },
});
