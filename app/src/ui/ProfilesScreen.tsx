import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { speak } from '../audio/speech';
import { Profile, MAX_NICKNAME } from '../store/store';
import { Monkey } from './art';
import { AVATARS, avatarById } from './avatars';
import { Button, pressScale } from './Button';
import { colors, radius } from './theme';

interface Props {
  profiles: Profile[];
  onPick: (profile: Profile) => void;
  onCreate: (nickname: string, avatar: string) => Promise<string | null>;
  onDelete: (profile: Profile) => void;
  onOpenSettings: () => void;
}

function CreateForm({
  onCreate,
  onCancel,
}: {
  onCreate: Props['onCreate'];
  onCancel: (() => void) | null;
}) {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState((AVATARS[0] as (typeof AVATARS)[number]).id);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const problem = await onCreate(name, avatar);
    setError(problem);
  };

  return (
    <View style={styles.form}>
      <Text style={styles.formTitle}>Who is learning?</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Type your name"
        maxLength={MAX_NICKNAME}
        style={styles.input}
        autoCapitalize="words"
        autoCorrect={false}
        accessibilityLabel="Nickname"
      />
      <Text style={styles.formLabel}>Pick your monkey</Text>
      <View style={styles.avatarRow}>
        {AVATARS.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => setAvatar(a.id)}
            accessibilityRole="button"
            accessibilityLabel={`Monkey ${a.id.slice(-1)}`}
            style={[styles.avatarChoice, avatar === a.id && styles.avatarChosen]}
          >
            <Monkey avatar={a} size={72} />
          </Pressable>
        ))}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.formButtons}>
        {onCancel ? <Button label="Cancel" tone="plain" onPress={onCancel} /> : null}
        <Button label="Let's go!" tone="green" disabled={name.trim().length === 0} onPress={() => void save()} />
      </View>
    </View>
  );
}

/** Pick a monkey profile, or add one. No login or PIN. */
export function ProfilesScreen({ profiles, onPick, onCreate, onDelete, onOpenSettings }: Props) {
  const [adding, setAdding] = useState(false);

  const confirmDelete = (profile: Profile) => {
    Alert.alert(
      `Remove ${profile.nickname}?`,
      'This deletes the monkey and all its progress from this tablet. Ask a grown-up first.',
      [
        { text: 'Keep', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => onDelete(profile) },
      ],
    );
  };

  if (profiles.length === 0 || adding) {
    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
          Oban Learns Math
        </Text>
        <CreateForm
          onCreate={async (n, a) => {
            const problem = await onCreate(n, a);
            if (!problem) {
              setAdding(false);
            }
            return problem;
          }}
          onCancel={profiles.length > 0 ? () => setAdding(false) : null}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Pressable
        accessibilityLabel="Settings. Press and hold."
        onLongPress={onOpenSettings}
        delayLongPress={1000}
        style={styles.gear}
      >
        <Text style={styles.gearText}>⚙</Text>
        <Text style={styles.gearHint}>Hold</Text>
      </Pressable>
      <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
          Oban Learns Math
        </Text>
      <Text style={styles.subtitle}>Tap your monkey to play</Text>
      <View style={styles.grid}>
        {profiles.map((p, i) => (
          <Animated.View key={p.id} entering={ZoomIn.delay(i * 80).springify()}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Play as ${p.nickname}`}
              onPress={() => {
                void speak(`Hi ${p.nickname}!`);
                onPick(p);
              }}
              onLongPress={() => confirmDelete(p)}
              delayLongPress={1200}
              style={({ pressed }) => [styles.tile, { transform: [{ scale: pressScale(pressed) }] }]}
            >
              <Monkey avatar={avatarById(p.avatar)} size={120} />
              <Text style={styles.tileName} numberOfLines={1}>
                {p.nickname}
              </Text>
            </Pressable>
          </Animated.View>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a monkey"
          onPress={() => setAdding(true)}
          style={[styles.tile, styles.addTile]}
        >
          <Text style={styles.plus}>+</Text>
          <Text style={styles.tileName} numberOfLines={1} adjustsFontSizeToFit>
            Add monkey
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, alignItems: 'center', padding: 24, gap: 16, backgroundColor: colors.background },
  title: { fontSize: 48, fontWeight: '900', color: colors.greenDark },
  subtitle: { fontSize: 24, color: colors.inkSoft },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 20 },
  tile: {
    width: 190,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 4,
    borderColor: colors.ink,
  },
  addTile: { justifyContent: 'center', backgroundColor: colors.leaf },
  plus: { fontSize: 72, fontWeight: '900', color: colors.greenDark },
  tileName: { fontSize: 26, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  gear: { alignSelf: 'flex-end', alignItems: 'center', padding: 8 },
  gearHint: { fontSize: 14, color: colors.inkSoft },
  gearText: { fontSize: 32, color: colors.inkSoft },
  form: {
    width: '100%',
    maxWidth: 560,
    gap: 14,
    padding: 20,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: 4,
    borderColor: colors.ink,
  },
  formTitle: { fontSize: 30, fontWeight: '800', color: colors.ink },
  formLabel: { fontSize: 20, color: colors.inkSoft },
  input: {
    fontSize: 30,
    minHeight: 64,
    borderWidth: 3,
    borderColor: colors.ink,
    borderRadius: radius.button,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
    color: colors.ink,
  },
  avatarRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  avatarChoice: { padding: 6, borderRadius: radius.card, borderWidth: 4, borderColor: 'transparent' },
  avatarChosen: { borderColor: colors.green, backgroundColor: colors.leaf },
  error: { fontSize: 20, color: '#B3261E' },
  formButtons: { flexDirection: 'row', gap: 12, justifyContent: 'flex-end' },
});
