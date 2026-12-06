import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { playSfx } from '../audio/sfx';
import { speak, stopSpeaking } from '../audio/speech';
import { Lesson } from '../lessons/types';
import { Monkey } from './art';
import { Button } from './Button';
import { Avatar } from './avatars';
import { VisualView } from './visuals';
import { colors, radius } from './theme';

/** The child may skip only after this long, so the lesson is not dismissed by accident. */
export const MIN_VIEW_MS = 2000;
const PAUSE_AFTER_SPEECH_MS = 700;
/** Spoken when the lesson is over, so children who cannot read yet know what to do. */
export const CONTINUE_PROMPT = 'Tap Continue when you are ready.';

interface Props {
  lesson: Lesson;
  avatar: Avatar;
  /** Spoken kindly before the first frame. */
  intro: string;
  /** Called when the child taps Continue. */
  onDone: () => void;
}

/**
 * Plays a teaching animation frame by frame, reading each caption aloud.
 * The last frame (the answer) stays on screen until the child taps Continue,
 * so there is time to take it in. Tapping during the lesson skips to that frame.
 */
export function LessonPlayer({ lesson, avatar, intro, onDone }: Props) {
  const [index, setIndex] = useState(-1);
  const [ended, setEnded] = useState(false);
  const startedAt = useRef(Date.now());
  const finished = useRef(false);
  const skipped = useRef(false);

  /** Show the answer frame and wait for Continue. */
  const end = () => {
    setIndex(lesson.length - 1);
    setEnded(true);
    void speak(CONTINUE_PROMPT);
  };

  const finish = () => {
    if (!finished.current) {
      finished.current = true;
      stopSpeaking();
      onDone();
    }
  };

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      await speak(intro);
      for (let i = 0; i < lesson.length; i += 1) {
        if (cancelled || skipped.current) {
          return;
        }
        setIndex(i);
        playSfx('hop');
        await speak((lesson[i] as Lesson[number]).say);
        await new Promise((r) => setTimeout(r, PAUSE_AFTER_SPEECH_MS));
      }
      if (!cancelled && !skipped.current) {
        end();
      }
    };
    void run();
    return () => {
      cancelled = true;
      stopSpeaking();
    };
    // The lesson never changes while it is on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const frame = index >= 0 ? lesson[index] : undefined;
  const onTap = () => {
    if (!ended && Date.now() - startedAt.current >= MIN_VIEW_MS) {
      skipped.current = true;
      stopSpeaking();
      end();
    }
  };

  return (
    <Pressable
      style={styles.root}
      onPress={onTap}
      accessibilityLabel={ended ? 'Lesson finished' : 'Lesson. Tap to skip.'}
    >
      <View style={styles.header}>
        <Monkey avatar={avatar} size={84} mood="kind" />
        <View style={styles.bubble}>
          <Text style={styles.bubbleText}>{frame ? frame.text : intro}</Text>
        </View>
      </View>
      <View style={styles.stage}>
        {frame ? (
          <Animated.View key={index} entering={FadeIn.duration(250)} style={styles.stageInner}>
            <VisualView visual={frame.visual} />
          </Animated.View>
        ) : null}
      </View>
      {ended ? (
        <Button label="Continue" tone="green" fontSize={28} style={styles.continue} onPress={finish} />
      ) : (
        <Text style={styles.hint}>Tap to skip</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 16, gap: 12, backgroundColor: colors.leaf, borderRadius: radius.card },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bubble: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 3,
    borderColor: colors.ink,
    padding: 14,
    minHeight: 64,
    justifyContent: 'center',
  },
  bubbleText: { fontSize: 26, fontWeight: '800', color: colors.ink },
  stage: { flex: 1, justifyContent: 'center' },
  stageInner: { width: '100%', alignItems: 'center' },
  hint: { textAlign: 'center', fontSize: 16, color: colors.inkSoft },
  continue: { alignSelf: 'center', minWidth: 220 },
});
