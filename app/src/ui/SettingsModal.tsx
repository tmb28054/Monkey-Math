import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { speechFailed } from '../audio/speech';
import { INTRO_MODES, INTRO_MODE_LABELS, IntroMode } from '../intro/schedule';
import { EFFECTIVE_DATE, PRIVACY_SECTIONS, PRIVACY_TITLE } from '../privacy';
import { Profile } from '../store/store';
import { Button } from './Button';
import { colors, radius } from './theme';

/** Required notice for the bundled open-source voice parts (see docs/third-party-notices.md). */
export const LICENSE_NOTE =
  'The reading voice uses Kokoro and sherpa-onnx (Apache License 2.0) and espeak-ng (GNU GPL 3.0). ' +
  'Licences and source code: github.com/tmb28054/Oban-Learns-Math/blob/main/docs/third-party-notices.md';
interface Props {
  visible: boolean;
  sfxOn: boolean;
  speechOn: boolean;
  onSfx: (on: boolean) => void;
  onSpeech: (on: boolean) => void;
  profiles: Profile[];
  onIntroMode: (profileId: string, mode: IntroMode) => void;
  onClose: () => void;
}

/** For each child: when they see "Oban goes to School" after picking their monkey. */
function IntroChoices({ profiles, onIntroMode }: Pick<Props, 'profiles' | 'onIntroMode'>) {
  return (
    <View style={styles.introSection}>
      <Text style={styles.heading}>Oban's story</Text>
      <Text style={styles.body}>Plays after a child taps their monkey.</Text>
      {profiles.map((p) => (
        <View key={p.id} style={styles.childRow}>
          <Text style={styles.childName} numberOfLines={1}>
            {p.nickname}
          </Text>
          <View style={styles.choices}>
            {INTRO_MODES.map((mode) => (
              <Button
                key={mode}
                label={INTRO_MODE_LABELS[mode]}
                accessibilityLabel={`${p.nickname}: ${INTRO_MODE_LABELS[mode]}`}
                selected={p.introMode === mode}
                tone={p.introMode === mode ? 'green' : 'plain'}
                fontSize={15}
                style={styles.choice}
                onPress={() => onIntroMode(p.id, mode)}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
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
export function SettingsModal({ visible, sfxOn, speechOn, onSfx, onSpeech, profiles, onIntroMode, onClose }: Props) {
  const [showPolicy, setShowPolicy] = useState(false);
  const close = () => {
    setShowPolicy(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {showPolicy ? (
            <PrivacyPolicy onBack={() => setShowPolicy(false)} />
          ) : (
            <ScrollView contentContainerStyle={styles.settingsBody}>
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
              {profiles.length > 0 ? <IntroChoices profiles={profiles} onIntroMode={onIntroMode} /> : null}
              <Text style={styles.body}>Progress is saved only on this tablet. Nothing is sent anywhere.</Text>
              <Text style={styles.body}>{LICENSE_NOTE}</Text>
              <View style={styles.buttons}>
                <Button label="Privacy" tone="yellow" onPress={() => setShowPolicy(true)} />
                <Button label="Close" tone="green" onPress={close} />
              </View>
            </ScrollView>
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
    maxHeight: '90%',
  },
  settingsBody: { gap: 12 },
  introSection: { gap: 8, marginTop: 4 },
  childRow: { gap: 6 },
  childName: { fontSize: 20, fontWeight: '700', color: colors.ink },
  choices: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  choice: { paddingHorizontal: 12, minWidth: 0 },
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
