import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ENCOURAGE, PRAISE, pickLine } from '../audio/praise';
import { playSfx } from '../audio/sfx';
import { speak, stopSpeaking } from '../audio/speech';
import { LEVEL_COUNT, REQUIRED_CORRECT, checkAnswer, levelInfo } from '../engine/levels';
import { QuestionSource } from '../engine/source';
import { Question } from '../engine/types';
import { buildLesson } from '../lessons';
import { Services } from '../services';
import { LevelState, Profile } from '../store/store';
import { Banana, Monkey } from './art';
import { avatarById } from './avatars';
import { Button } from './Button';
import { Celebration } from './Celebration';
import { AnswerBox, NumberPad, PrimeTiles } from './inputs';
import { LessonPlayer } from './LessonPlayer';
import { colors, radius } from './theme';
import { StoryText } from './visuals';
import { screenLayout } from './layout';

type Phase = 'ask' | 'right' | 'lesson' | 'done';

interface Props {
  services: Services;
  profile: Profile;
  level: number;
  state: LevelState;
  onExit: () => void;
  onNextLevel: (level: number) => void;
}

/** The question screen: ask, check, celebrate or teach, repeat. */
export function PlayScreen({ services, profile, level, state, onExit, onNextLevel }: Props) {
  const { width, height } = useWindowDimensions();
  const layout = screenLayout(width, height);
  const { landscape } = layout;
  const avatar = avatarById(profile.avatar);
  const info = levelInfo(level);

  const source = useRef(new QuestionSource(level, services.rng));
  const [question, setQuestion] = useState<Question>(() => source.current.next());
  const [typed, setTyped] = useState('');
  const [primes, setPrimes] = useState<number[]>([]);
  const [phase, setPhase] = useState<Phase>('ask');
  // A completed level is replayed as practice, so its bar starts empty.
  const [correct, setCorrect] = useState(state.completed ? 0 : Math.min(state.correctCount, REQUIRED_CORRECT));
  const [line, setLine] = useState('');
  const lastPraise = useRef<string | undefined>(undefined);
  const busy = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stopSpeaking();
    };
  }, []);

  // Read each new question aloud.
  useEffect(() => {
    void speak(question.spoken);
  }, [question]);

  const isPrimeLevel = question.op === 'prime';
  const answerText = isPrimeLevel ? primes.join(' × ') : typed;
  const lesson = useMemo(() => (phase === 'lesson' ? buildLesson(question) : []), [phase, question]);

  const nextQuestion = useCallback(() => {
    if (!alive.current) {
      return;
    }
    setTyped('');
    setPrimes([]);
    setPhase('ask');
    setQuestion(source.current.next());
    busy.current = false;
  }, []);

  const submit = useCallback(async () => {
    // Go is disabled while the answer is empty or the screen is not asking,
    // so only a quick second tap before the screen updates can arrive here twice.
    if (busy.current) {
      return;
    }
    const input = isPrimeLevel ? primes : Number(typed);
    busy.current = true;
    const ok = checkAnswer(question, input);
    const result = await services.store.recordAnswer(profile.id, question, ok);
    source.current.record(question, ok);
    if (!alive.current) {
      return;
    }
    if (ok) {
      const praise = pickLine(PRAISE, services.rng, lastPraise.current);
      lastPraise.current = praise;
      setCorrect((c) => Math.min(REQUIRED_CORRECT, c + 1));
      if (result.completedNow) {
        const finished = `You finished level ${level}! Great job!`;
        setLine(finished);
        setPhase('done');
        playSfx('complete');
        void speak(finished);
        busy.current = false;
        return;
      }
      setLine(praise);
      setPhase('right');
      playSfx('correct');
      await speak(praise);
      await new Promise((r) => setTimeout(r, 400));
      nextQuestion();
    } else {
      setLine(pickLine(ENCOURAGE, services.rng));
      setPhase('lesson');
      playSfx('oops');
    }
  }, [isPrimeLevel, primes, typed, question, services, profile.id, level, nextQuestion]);

  const header = (
    <View style={styles.header}>
      <Button label="Back" tone="plain" fontSize={layout.backFont} onPress={onExit} />
      <View style={styles.titleBox}>
        <Text style={[styles.title, { fontSize: layout.titleFont }]} numberOfLines={1} adjustsFontSizeToFit>
          Level {level}: {info.title}
        </Text>
        <View style={[styles.progress, { gap: layout.slotGap }]} accessibilityLabel={`${correct} of ${REQUIRED_CORRECT} correct`}>
          {Array.from({ length: REQUIRED_CORRECT }, (_, i) => (
            <View
              key={i}
              style={[
                styles.slot,
                { width: layout.slot, height: layout.slot, borderRadius: layout.slot / 2 },
                i < correct && styles.slotFull,
              ]}
            >
              {i < correct ? <Banana size={layout.slotBanana} /> : null}
            </View>
          ))}
        </View>
      </View>
      <Monkey avatar={avatar} size={layout.headerMonkey} mood="happy" />
    </View>
  );

  if (phase === 'lesson') {
    return (
      <View style={styles.root}>
        {header}
        <View style={styles.lessonWrap}>
          <LessonPlayer lesson={lesson} avatar={avatar} intro={line} onDone={nextQuestion} />
        </View>
      </View>
    );
  }

  const question$ = (
    <View style={[styles.questionBox, { padding: layout.questionPadding, gap: layout.questionGap }]}>
      {question.story ? (
        <View style={styles.storyPrompt} accessibilityLabel={question.spoken}>
          <StoryText parts={question.story} size={layout.storyFont} />
        </View>
      ) : (
        <Text style={[styles.prompt, { fontSize: layout.promptFont }]} accessibilityLabel={question.spoken}>
          {question.prompt}
        </Text>
      )}
      <Button label="🔊 Hear it" accessibilityLabel="Hear the question again" tone="plain" fontSize={layout.hearFont} onPress={() => void speak(question.spoken)} />
      <AnswerBox text={answerText} placeholder={isPrimeLevel ? 'tap primes' : '?'} layout={layout} />
    </View>
  );

  const input = isPrimeLevel ? (
    <PrimeTiles
      n={question.operands[0] as number}
      chosen={primes}
      onChange={setPrimes}
      onSubmit={() => void submit()}
      disabled={phase !== 'ask'}
      layout={layout}
    />
  ) : (
    <NumberPad value={typed} onChange={setTyped} onSubmit={() => void submit()} disabled={phase !== 'ask'} layout={layout} />
  );

  return (
    <View style={styles.root}>
      {header}
      <View style={[styles.body, landscape && styles.bodyLandscape]}>
        {question$}
        {input}
      </View>
      {phase === 'right' ? <Celebration avatar={avatar} line={line} /> : null}
      {phase === 'done' ? (
        <Celebration avatar={avatar} line={line} big>
          <View style={styles.doneButtons}>
            {level < LEVEL_COUNT ? (
              <Button label={`Level ${level + 1}`} tone="green" onPress={() => onNextLevel(level + 1)} />
            ) : null}
            <Button label="Level map" tone="yellow" onPress={onExit} />
          </View>
        </Celebration>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, padding: 14, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titleBox: { flex: 1, gap: 6 },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink },
  progress: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  slot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotFull: { backgroundColor: colors.leaf },
  body: { flex: 1, justifyContent: 'space-evenly', alignItems: 'center', gap: 8 },
  bodyLandscape: { flexDirection: 'row' },
  questionBox: {
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: colors.leaf,
  },
  prompt: { fontSize: 56, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  storyPrompt: { maxWidth: 480 },
  lessonWrap: { flex: 1 },
  doneButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
