import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { setSfxEnabled } from './src/audio/sfx';
import { setSpeechEnabled } from './src/audio/speech';
import { Startup, errorMessage, startApp } from './src/services';
import { LevelState, Profile, StoreError } from './src/store/store';
import { Monkey } from './src/ui/art';
import { AVATARS } from './src/ui/avatars';
import { IntroScene } from './src/ui/IntroScene';
import { LevelMapScreen } from './src/ui/LevelMapScreen';
import { PlayScreen } from './src/ui/PlayScreen';
import { ProfilesScreen } from './src/ui/ProfilesScreen';
import { SettingsModal } from './src/ui/SettingsModal';
import { colors } from './src/ui/theme';

export const CREATE_FAILED = 'Something went wrong. Please try again.';

type Screen =
  | { name: 'profiles' }
  | { name: 'map'; profile: Profile }
  | { name: 'play'; profile: Profile; level: number };

/** The app once the database is open. */
function MonkeyMath({ services, profiles: initialProfiles, sfxOn: initialSfx, speechOn: initialSpeech }: Startup) {
  const { store } = services;
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [states, setStates] = useState<LevelState[]>([]);
  const [screen, setScreen] = useState<Screen>({ name: 'profiles' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sfxOn, setSfxOn] = useState(initialSfx);
  const [speechOn, setSpeechOn] = useState(initialSpeech);

  const showMap = async (profile: Profile) => {
    setStates(await store.levelStates(profile.id));
    setScreen({ name: 'map', profile });
  };

  const play = async (profile: Profile, level: number) => {
    setStates(await store.levelStates(profile.id));
    setScreen({ name: 'play', profile, level });
  };

  const leaveProfile = async () => {
    setProfiles(await store.listProfiles());
    setScreen({ name: 'profiles' });
  };

  const create = async (nickname: string, avatar: string): Promise<string | null> => {
    try {
      const created = await store.createProfile(nickname, avatar);
      setProfiles(await store.listProfiles());
      await showMap(created);
      return null;
    } catch (err) {
      return err instanceof StoreError ? err.message : CREATE_FAILED;
    }
  };

  const remove = async (profile: Profile) => {
    await store.deleteProfile(profile.id);
    setProfiles(await store.listProfiles());
  };

  const changeSfx = (on: boolean) => {
    setSfxOn(on);
    setSfxEnabled(on);
    void store.setKv('sfx_on', on ? '1' : '0');
  };
  const changeSpeech = (on: boolean) => {
    setSpeechOn(on);
    setSpeechEnabled(on);
    void store.setKv('speech_on', on ? '1' : '0');
  };

  let body: React.ReactNode;
  if (screen.name === 'profiles') {
    body = (
      <ProfilesScreen
        profiles={profiles}
        onPick={(p) => void showMap(p)}
        onCreate={create}
        onDelete={(p) => void remove(p)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
    );
  } else if (screen.name === 'map') {
    body = (
      <LevelMapScreen
        profile={screen.profile}
        states={states}
        onPlay={(level) => void play(screen.profile, level)}
        onSwitch={() => void leaveProfile()}
      />
    );
  } else {
    body = (
      <PlayScreen
        key={`${screen.profile.id}-${screen.level}`}
        services={services}
        profile={screen.profile}
        level={screen.level}
        // levelStates always lists every level in order, so this entry exists.
        state={states[screen.level - 1] as LevelState}
        onExit={() => void showMap(screen.profile)}
        onNextLevel={(level) => void play(screen.profile, level)}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        <StatusBar style="dark" />
        {body}
        <SettingsModal
          visible={settingsOpen}
          sfxOn={sfxOn}
          speechOn={speechOn}
          onSfx={changeSfx}
          onSpeech={changeSpeech}
          onClose={() => setSettingsOpen(false)}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/**
 * Plays "Oban goes to Math School" at every start while the database opens,
 * then shows the app. Shows a message if opening the database fails.
 */
export default function App() {
  const [startup, setStartup] = useState<Startup | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    startApp().then(
      (s) => {
        if (!cancelled) {
          setStartup(s);
        }
      },
      (err: unknown) => {
        if (!cancelled) {
          setFailed(errorMessage(err));
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  if (!introDone) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.root}>
          <StatusBar style="dark" />
          <IntroScene onDone={() => setIntroDone(true)} />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }
  if (failed) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Oops, Oban Learns Math could not start.</Text>
        <Text style={styles.errorBody}>{failed}</Text>
      </View>
    );
  }
  if (!startup) {
    return (
      <View style={styles.center} accessibilityLabel="Loading">
        <Monkey avatar={AVATARS[0] as (typeof AVATARS)[number]} size={140} />
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }
  return <MonkeyMath {...startup} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, backgroundColor: colors.background, padding: 24 },
  errorTitle: { fontSize: 28, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  errorBody: { fontSize: 18, color: colors.inkSoft, textAlign: 'center' },
});
