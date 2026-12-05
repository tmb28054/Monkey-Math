import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { speechFailed } from '../audio/speech';
import { EFFECTIVE_DATE, PRIVACY_SECTIONS, PRIVACY_TITLE } from '../privacy';
import { Button } from './Button';
import { colors, radius } from './theme';

interface Props {
  visible: boolean;
  sfxOn: boolean;
  speechOn: boolean;
  onSfx: (on: boolean) => void;
  onSpeech: (on: boolean) => void;
  onClose: () => void;
}

function PrivacyPolicy({ onBack }: { onBack: () => void }) {
  return (
    <>
      <ScrollView style={styles.policy} contentContainerStyle={styles.policyBody}>
        <Text style={styles.title}>{PRIVACY_TITLE}</Text>
        <Text style={styles.body}>Effective date: {EFFECTIVE_DATE}</Text>
        {PRIVACY_SECTIONS.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text style={styles.heading}>{section.heading}</Text>
            {section.paragraphs.map((p) => (
              <Text key={p} style={styles.policyText}>
                {p}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
      <View style={styles.buttons}>
        <Button label="Back" tone="green" onPress={onBack} />
      </View>
    </>
  );
}

/** Grown-up settings, opened with a long press on the gear. */
export function SettingsModal({ visible, sfxOn, speechOn, onSfx, onSpeech, onClose }: Props) {
  const [showPolicy, setShowPolicy] = useState(false);
  const close = () => {
    setShowPolicy(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={[styles.card, showPolicy && styles.cardTall]}>
          {showPolicy ? (
            <PrivacyPolicy onBack={() => setShowPolicy(false)} />
          ) : (
            <>
              <Text style={styles.title}>Settings</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Sound effects</Text>
                <Switch value={sfxOn} onValueChange={onSfx} accessibilityLabel="Sound effects" />
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Read aloud</Text>
                <Switch value={speechOn} onValueChange={onSpeech} accessibilityLabel="Read aloud" />
              </View>
              {speechFailed() ? (
                <Text style={styles.warn}>This tablet has no voice installed, so reading aloud is silent.</Text>
              ) : null}
              <Text style={styles.body}>Progress is saved only on this tablet. Nothing is sent anywhere.</Text>
              <View style={styles.buttons}>
                <Button label="Privacy" tone="yellow" onPress={() => setShowPolicy(true)} />
                <Button label="Close" tone="green" onPress={close} />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  card: {
    width: '90%',
    maxWidth: 560,
    gap: 12,
    padding: 22,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 4,
    borderColor: colors.ink,
  },
  cardTall: { maxHeight: '90%' },
  title: { fontSize: 30, fontWeight: '900', color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  label: { fontSize: 24, color: colors.ink },
  heading: { fontSize: 20, fontWeight: '800', color: colors.ink },
  body: { fontSize: 18, color: colors.inkSoft },
  warn: { fontSize: 18, color: '#B3261E' },
  buttons: { flexDirection: 'row', gap: 12, justifyContent: 'flex-end', marginTop: 8 },
  policy: { flexGrow: 0 },
  policyBody: { gap: 10, paddingBottom: 8 },
  section: { gap: 6 },
  policyText: { fontSize: 17, lineHeight: 24, color: colors.ink },
});
