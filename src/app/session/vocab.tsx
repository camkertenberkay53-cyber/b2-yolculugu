// Vocabulary block: new words (cards + practice) followed by SM-2 reviews.
// mode=core (week, day) · mode=review (Tekrar Turu) · mode=practice (ids)
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { FeedbackPanel, GapSentence } from '@/components/exercises/ExerciseView';
import { ContextView } from '@/components/ContextView';
import { ReviewDeck } from '@/components/ReviewDeck';
import { SessionShell } from '@/components/SessionShell';
import { SpeakButton, SpeakPair } from '@/components/SpeakButton';
import { WordDetails } from '@/components/WordCard';
import { Button, Field, Loading, ProgressBar, Row, Text } from '@/components/ui';
import type { Word } from '@/content/types';
import { allCards, getCards, logExtra, recordAttempt, reviewsDoneToday, saveCard } from '@/db/repo';
import { background, invalidate } from '@/db/store';
import { today } from '@/lib/dates';
import { type GradeResult } from '@/lib/grade';
import { CORE_REVIEW_CAP, EXTRA_REVIEW_CAP, planReviews, weakestCards } from '@/lib/reviews';
import { rngFor } from '@/lib/rng';
import { newCard, review, type Grade, type SrsCard } from '@/lib/sm2';
import { typedVerdict } from '@/lib/text';
import { buildVocabSteps, type VocabStep } from '@/lib/vocabSession';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { allWords, getWeek, word as wordById, wordsOfDay, wordsUpTo } from '@/services/content';
import { feedbackHaptic } from '@/services/haptics';
import { finishBlock } from '@/services/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function OptionList({ options, answer, onPick, picked }: { options: string[]; answer: string; picked: string | null; onPick: (o: string) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      {options.map((o) => {
        const state = picked === null ? 'idle' : o === answer ? 'ok' : o === picked ? 'bad' : 'idle';
        return (
          <Button
            key={o}
            title={o}
            kind={state === 'ok' ? 'success' : state === 'bad' ? 'danger' : 'secondary'}
            disabled={picked !== null && state === 'idle'}
            onPress={() => picked === null && onPick(o)}
          />
        );
      })}
      {picked === null ? null : <View style={{ height: 1, backgroundColor: c.border }} />}
    </View>
  );
}

function StepView({ step, onDone }: { step: VocabStep; onDone: (correct: boolean | null) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [result, setResult] = useState<GradeResult | null>(null);
  const w = step.word;
  const exp = `${w.en} = ${w.tr}. ${w.ex}`;

  const finishChoice = (ok: boolean, expected: string) => {
    void feedbackHaptic(ok);
    setResult({ correct: ok, verdict: ok ? 'correct' : 'wrong', expected });
  };

  if (step.kind === 'card')
    return (
      <Animated.View entering={FadeIn} style={{ gap: space.lg }}>
        <Text v="label" muted>
          Yeni kelime
        </Text>
        <WordDetails word={w} />
        <Button title="Öğrendim, devam" icon="arrow-forward" onPress={() => onDone(null)} />
      </Animated.View>
    );

  return (
    <Animated.View entering={FadeIn} style={{ gap: space.lg }}>
      {step.kind === 'tr2en' && (
        <>
          <Text v="label" muted>
            İngilizcesi hangisi?
          </Text>
          <Text v="h1">{w.tr}</Text>
          <OptionList
            options={step.options}
            answer={w.en}
            picked={picked}
            onPick={(o) => {
              setPicked(o);
              finishChoice(o === w.en, w.en);
            }}
          />
        </>
      )}
      {step.kind === 'en2tr' && (
        <>
          <Text v="label" muted>
            Türkçe anlamı hangisi?
          </Text>
          <Row>
            <Text v="h1" style={{ flex: 1 }}>
              {w.en}
            </Text>
            <SpeakButton text={w.en} />
          </Row>
          <OptionList
            options={step.options}
            answer={w.tr}
            picked={picked}
            onPick={(o) => {
              setPicked(o);
              finishChoice(o === w.tr, w.tr);
            }}
          />
        </>
      )}
      {step.kind === 'gap' && (
        <>
          <Text v="label" muted>
            Cümledeki boşluğu doldur
          </Text>
          <GapSentence text={step.sentence} filled={result ? text : undefined} state={result ? (result.correct ? 'ok' : 'bad') : undefined} />
          <Text v="small" muted>
            İpucu: “{w.tr}” · {step.answer[0]}{'_'.repeat(Math.max(0, step.answer.length - 1))}
          </Text>
          {!result && (
            <>
              <Field value={text} onChangeText={setText} autoCapitalize="none" autoCorrect={false} placeholder="Kelimeyi yaz" />
              <Button
                title="Kontrol et"
                disabled={!text.trim()}
                onPress={() => {
                  const v = typedVerdict(text, [step.answer]);
                  void feedbackHaptic(v !== 'wrong');
                  setResult({ correct: v !== 'wrong', verdict: v, expected: step.answer });
                }}
              />
            </>
          )}
        </>
      )}
      {step.kind === 'listen' && (
        <>
          <Text v="label" muted>
            Dinle ve yaz
          </Text>
          <SpeakPair text={w.en} />
          {!result && (
            <>
              <Field value={text} onChangeText={setText} autoCapitalize="none" autoCorrect={false} placeholder="Duyduğun kelime" />
              <Button
                title="Kontrol et"
                disabled={!text.trim()}
                onPress={() => {
                  const v = typedVerdict(text, [w.en]);
                  void feedbackHaptic(v !== 'wrong');
                  setResult({ correct: v !== 'wrong', verdict: v, expected: w.en });
                }}
              />
            </>
          )}
        </>
      )}
      {result && <FeedbackPanel result={result} exp={exp} onNext={() => onDone(result.correct)} />}
    </Animated.View>
  );
}

function NewWords({ words, onFinish, onActivity }: { words: Word[]; onFinish: (mistakes: Map<string, number>) => void; onActivity: () => void }) {
  const steps = useMemo(() => {
    const pool = wordsUpTo(words[0]?.week ?? 1).length > 8 ? wordsUpTo(words[0]?.week ?? 1) : allWords;
    return buildVocabSteps(words, pool, rngFor(`vocab-${today()}-${words[0]?.id}`));
  }, [words]);
  const [pos, setPos] = useState(0);
  const mistakes = useRef(new Map<string, number>());
  const scroll = useRef<ScrollView>(null);
  const step = steps[pos];
  return (
    <ScrollView ref={scroll} contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
      <Row>
        <View style={{ flex: 1 }}>
          <ProgressBar value={pos / steps.length} />
        </View>
        <Text v="caption" muted>
          {pos + 1}/{steps.length}
        </Text>
      </Row>
      <StepView
        key={pos}
        step={step}
        onDone={(ok) => {
          onActivity();
          if (ok !== null) {
            const { week: wk, id } = step.word;
            background(() => recordAttempt(`v${String(wk).padStart(2, '0')}`, id, ok, 'core'));
            if (!ok) mistakes.current.set(step.word.id, (mistakes.current.get(step.word.id) ?? 0) + 1);
          }
          if (pos + 1 >= steps.length) onFinish(mistakes.current);
          else {
            setPos(pos + 1);
            scroll.current?.scrollTo({ y: 0, animated: false });
          }
        }}
      />
    </ScrollView>
  );
}

type Phase = 'loading' | 'context' | 'new' | 'review' | 'done';

export default function VocabSession() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ mode?: string; week?: string; day?: string; ids?: string }>();
  const mode = (params.mode ?? 'core') as 'core' | 'review' | 'practice';
  const week = Number(params.week ?? 0);
  const day = Number(params.day ?? 0);
  const timer = useStudyTimer(mode === 'core' ? 'core-vocab' : mode === 'review' ? 'extra-review' : 'practice-vocab', week || undefined, day || undefined);
  const [phase, setPhase] = useState<Phase>('loading');
  const [newWords, setNewWords] = useState<Word[]>([]);
  const [reviews, setReviews] = useState<{ card: SrsCard; word: Word }[]>([]);
  const [summary, setSummary] = useState({ learned: 0, reviewed: 0 });
  const [freePractice, setFreePractice] = useState(false);

  useEffect(() => {
    void (async () => {
      const t = today();
      const cards = await allCards();
      const toItems = (cs: SrsCard[]) => cs.flatMap((card) => {
        const w = wordById(card.wordId);
        return w ? [{ card, word: w }] : [];
      });
      if (mode === 'core') {
        const words = wordsOfDay(week, day);
        const existing = await getCards(words.map((w) => w.id));
        const fresh = words.filter((w) => !existing.has(w.id));
        setNewWords(fresh);
        const plan = planReviews(cards.filter((x) => !words.some((w) => w.id === x.wordId)), t, await reviewsDoneToday());
        setReviews(toItems(plan.core.slice(0, CORE_REVIEW_CAP)));
        setPhase(fresh.length ? 'context' : 'review');
      } else if (mode === 'review') {
        const plan = planReviews(cards, t, await reviewsDoneToday());
        const list = [...plan.core, ...plan.overflow].slice(0, EXTRA_REVIEW_CAP);
        if (list.length) setReviews(toItems(list));
        else {
          // Nothing is due: practise the weakest cards without touching their schedule.
          setFreePractice(true);
          setReviews(toItems(weakestCards(cards, 30)));
        }
        setPhase('review');
      } else {
        const ids = (params.ids ?? '').split(',').filter(Boolean);
        const map = await getCards(ids);
        setReviews(ids.flatMap((id) => {
          const w = wordById(id);
          return w ? [{ card: map.get(id) ?? newCard(id, t), word: w }] : [];
        }));
        setPhase('review');
      }
    })();
  }, [mode, week, day, params.ids]);

  const saveNew = async (mistakes: Map<string, number>) => {
    const t = today();
    for (const w of newWords) {
      const m = mistakes.get(w.id) ?? 0;
      const g: Grade = m === 0 ? 'easy' : m === 1 ? 'hard' : 'again';
      await saveCard(review(newCard(w.id, t), g, t), false);
    }
    invalidate();
    setSummary((s) => ({ ...s, learned: newWords.length }));
    setPhase('review');
  };

  const finish = async (reviewed: number) => {
    setSummary((s) => ({ ...s, reviewed }));
    await timer.finish();
    if (mode === 'core') await finishBlock({ week, day }, 'vocab');
    if (mode === 'review') await logExtra('review', week || 0);
    invalidate();
    setPhase('done');
  };

  const title = mode === 'core' ? 'Kelime' : mode === 'review' ? 'Tekrar Turu' : 'Kelime pratiği';
  const subtitle = mode === 'core' ? `Hafta ${week} · Gün ${day}` : undefined;

  return (
    <SessionShell title={title} subtitle={subtitle} onActivity={timer.tick} confirmClose={phase !== 'done'}>
      {phase === 'loading' && <Loading />}
      {phase === 'context' && getWeek(week)?.days[day - 1]?.context && (
        <ContextView context={getWeek(week)!.days[day - 1].context} words={newWords} onNext={() => { timer.tick(); setPhase('new'); }} />
      )}
      {phase === 'new' && <NewWords words={newWords} onActivity={timer.tick} onFinish={(m) => void saveNew(m)} />}
      {phase === 'review' && (
        <View style={{ flex: 1 }}>
          {freePractice && (
            <View style={{ paddingHorizontal: space.lg, paddingTop: space.md }}>
              <View style={{ backgroundColor: c.surface, borderRadius: radius.md, padding: space.md }}>
                <Text v="small" muted>
                  Şu an vadesi gelen kart yok. En zayıf kelimelerini pratik ediyorsun; tekrar takvimleri değişmez.
                </Text>
              </View>
            </View>
          )}
          {mode === 'core' && reviews.length > 0 && (
            <View style={{ paddingHorizontal: space.lg, paddingTop: space.md }}>
              <View style={{ backgroundColor: c.primarySoft, borderRadius: radius.md, padding: space.md }}>
                <Text v="smallStrong" color={c.primary}>
                  Aralıklı tekrar: {reviews.length} kart
                </Text>
              </View>
            </View>
          )}
          <ReviewDeck items={reviews} practice={mode === 'practice' || freePractice} onActivity={timer.tick} onFinish={(s) => void finish(s.reviewed)} />
        </View>
      )}
      {phase === 'done' && (
        <View style={{ padding: space.lg, gap: space.lg, alignItems: 'center' }}>
          <Text v="display">🎉</Text>
          <Text v="h2" center>
            {mode === 'core' ? 'Kelime bloğu tamam!' : 'Tekrar tamam!'}
          </Text>
          <Text muted center>
            {summary.learned ? `${summary.learned} yeni kelime · ` : ''}
            {summary.reviewed} tekrar kartı
          </Text>
          <Button title="Devam" onPress={() => router.back()} />
        </View>
      )}
    </SessionShell>
  );
}
