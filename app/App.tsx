import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { setSfxEnabled } from './src/audio/sfx';
import { setSpeechEnabled } from './src/audio/speech';
import { Services, createServices } from './src/services';
import { LevelState, Profile, StoreError } from './src/store/store';
import { Monkey } from './src/ui/art';
import { AVATARS } from './src/ui/avatars';
import { LevelMapScreen } from './src/ui/LevelMapScreen';
import { PlayScreen } from './src/ui/PlayScreen';
import { ProfilesScreen } from './src/ui/ProfilesScreen';
import { SettingsModal } from './src/ui/SettingsModal';
import { colors } from './src/ui/theme';

type Screen = { name: 'profiles' } | { name: 'map' } | { name: 'play'; level: number };

export default function App() {
  const [services, setServices] = useState<Services | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [states, setStates] = useState<LevelState[]>([]);
  const [screen, setScreen] = useState<Screen>({ name: 'profiles' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [speechOn, setSpeechOn] = useState(true);

  // Open the database and read saved settings.
  useEffect(() => {
    let cancelled = false;
    createServices()
      .then(async (s) => {
        const [sfx, speech] = await Promise.all([s.store.getKv('sfx_on'), s.store.getKv('speech_on')]);
        if (cancelled) {
          return;
        }
        setSfxOn(sfx !== '0');
        setSpeechOn(speech !== '0');
        setSfxEnabled(sfx !== '0');
        setSpeechEnabled(speech !== '0');
        setProfiles(await s.store.listProfiles());
        s.sync.start();
        setServices(s);
      })
      .catch((err: unknown) => setFailed(err instanceof Error ? err.message : String(err)));
    return () => {
      cancelled = true;
    };
  }, []);

  // End the session when the app has been away for more than a minute.
  useEffect(() => {
    if (!services) {
      return undefined;
    }
    const sub = AppState.addEventListener('change', (next) => {
      const now = Date.now();
      if (next === 'background' || next === 'inactive') {
        void services.sessions.onBackground(now);
      } else if (next === 'active') {
        void services.sessions.onForeground(now).then((expired) => {
          if (expired && profile && screen.name !== 'profiles') {
            void services.sessions.start(profile.id, now);
          }
        });
      }
    });
    return () => sub.remove();
  }, [services, profile, screen.name]);

  const reloadStates = useCallback(
    async (p: Profile) => {
      if (services) {
        setStates(await services.store.levelStates(p.id));
      }
    },
    [services],
  );

  const pick = useCallback(
    async (p: Profile) => {
      if (!services) {
        return;
      }
      setProfile(p);
      await services.sessions.start(p.id, Date.now());
      await reloadStates(p);
      setScreen({ name: 'map' });
    },
    [services, reloadStates],
  );

  const leaveProfile = useCallback(async () => {
    if (!services) {
      return;
    }
    await services.sessions.end();
    void services.sync.trigger();
    setProfile(null);
    setProfiles(await services.store.listProfiles());
    setScreen({ name: 'profiles' });
  }, [services]);

  const create = useCallback(
    async (nickname: string, avatar: string): Promise<string | null> => {
      if (!services) {
        return 'Not ready yet';
      }
      try {
        const created = await services.store.createProfile(nickname, avatar);
        setProfiles(await services.store.listProfiles());
        await pick(created);
        return null;
      } catch (err) {
        if (err instanceof StoreError) {
          return err.message;
        }
        throw err;
      }
    },
    [services, pick],
  );

  const remove = useCallback(
    async (p: Profile) => {
      if (services) {
        await services.store.deleteProfile(p.id);
        setProfiles(await services.store.listProfiles());
      }
    },
    [services],
  );

  const changeSfx = (on: boolean) => {
    setSfxOn(on);
    setSfxEnabled(on);
    void services?.store.setKv('sfx_on', on ? '1' : '0');
  };
  const changeSpeech = (on: boolean) => {
    setSpeechOn(on);
    setSpeechEnabled(on);
    void services?.store.setKv('speech_on', on ? '1' : '0');
  };

  if (failed) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Oops, Monkey Math could not start.</Text>
        <Text style={styles.errorBody}>{failed}</Text>
      </View>
    );
  }
  if (!services) {
    return (
      <View style={styles.center}>
        <Monkey avatar={AVATARS[0] as (typeof AVATARS)[number]} size={140} />
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  const currentLevel = screen.name === 'play' ? screen.level : null;
  const levelState = states.find((s) => s.level === currentLevel);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} onTouchStart={() => void services.sessions.touch(Date.now())}>
        <StatusBar style="dark" />
        {screen.name === 'profiles' || !profile ? (
          <ProfilesScreen
            profiles={profiles}
            onPick={(p) => void pick(p)}
            onCreate={create}
            onDelete={(p) => void remove(p)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        ) : screen.name === 'map' ? (
          <LevelMapScreen
            profile={profile}
            states={states}
            onPlay={(level) => setScreen({ name: 'play', level })}
            onSwitch={() => void leaveProfile()}
          />
        ) : levelState ? (
          <PlayScreen
            key={`${profile.id}-${screen.level}`}
            services={services}
            profile={profile}
            level={screen.level}
            state={levelState}
            onExit={() => {
              void reloadStates(profile).then(() => setScreen({ name: 'map' }));
            }}
            onNextLevel={(level) => {
              void reloadStates(profile).then(() => setScreen({ name: 'play', level }));
            }}
          />
        ) : null}
        <SettingsModal
          visible={settingsOpen}
          sfxOn={sfxOn}
          speechOn={speechOn}
          onSfx={changeSfx}
          onSpeech={changeSpeech}
          sync={services.sync}
          onClose={() => setSettingsOpen(false)}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, backgroundColor: colors.background, padding: 24 },
  errorTitle: { fontSize: 28, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  errorBody: { fontSize: 18, color: colors.inkSoft, textAlign: 'center' },
});
