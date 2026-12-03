import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Switch, Text, View } from 'react-native';
import { speechFailed } from '../audio/speech';
import { config } from '../config';
import { SyncInfo, SyncManager } from '../sync/manager';
import { Button } from './Button';
import { colors, radius } from './theme';

interface Props {
  visible: boolean;
  sfxOn: boolean;
  speechOn: boolean;
  onSfx: (on: boolean) => void;
  onSpeech: (on: boolean) => void;
  sync: SyncManager;
  onClose: () => void;
}

function describe(info: SyncInfo, configured: boolean): string {
  if (!configured) {
    return 'Not connected to the cloud. Progress stays on this tablet.';
  }
  switch (info.status) {
    case 'syncing':
      return 'Sending progress…';
    case 'retry':
      return 'Offline or busy. Will try again soon.';
    case 'blocked':
      return 'The cloud refused this app. It may need an update.';
    case 'ok':
      return info.pending === 0 ? 'All progress is saved in the cloud.' : 'Sending the rest soon.';
    default:
      return 'Waiting to send progress.';
  }
}

/** Grown-up settings, opened with a long press on the gear. */
export function SettingsModal({ visible, sfxOn, speechOn, onSfx, onSpeech, sync, onClose }: Props) {
  const [info, setInfo] = useState<SyncInfo>({ status: 'idle', pending: 0, lastSuccess: null });
  useEffect(() => (visible ? sync.subscribe(setInfo) : undefined), [visible, sync]);
  const configured = config.API_URL.length > 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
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
          <Text style={styles.heading}>Cloud</Text>
          <Text style={styles.body}>{describe(info, configured)}</Text>
          <Text style={styles.body}>
            Waiting to send: {info.pending}
            {info.lastSuccess ? `  ·  Last sent: ${new Date(info.lastSuccess).toLocaleTimeString()}` : ''}
          </Text>
          <View style={styles.buttons}>
            <Button
              label="Sync now"
              tone="yellow"
              disabled={!configured || info.status === 'syncing'}
              onPress={() => void sync.trigger(true)}
            />
            <Button label="Close" tone="green" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  card: {
    width: '90%',
    maxWidth: 520,
    gap: 12,
    padding: 22,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 4,
    borderColor: colors.ink,
  },
  title: { fontSize: 32, fontWeight: '900', color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  label: { fontSize: 24, color: colors.ink },
  heading: { fontSize: 24, fontWeight: '800', color: colors.ink, marginTop: 6 },
  body: { fontSize: 18, color: colors.inkSoft },
  warn: { fontSize: 18, color: '#B3261E' },
  buttons: { flexDirection: 'row', gap: 12, justifyContent: 'flex-end', marginTop: 8 },
});
