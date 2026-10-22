// Renders one exercise of any type, collects the answer and shows instant feedback.
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import type { Exercise } from '@/content/types';
import { grade, orderChips, type GradeResult, type Response } from '@/lib/grade';
import { rngFor, scramble } from '@/lib/rng';
import { router } from 'expo-router';

import { lessonLinkFor } from '@/services/content';
import { feedbackHaptic, tapHaptic } from '@/services/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { SpeakButton, SpeakPair } from '../SpeakButton';
import { Button, Field, Icon, Pill, Row, Text } from '../ui';

const PROMPT: Record<Exercise['type'], string> = {
  mcq: 'Doğru seçeneği işaretle',
  gap: 'Boşluğu doldur',
  order: 'Kelimeleri doğru sıraya koy',
  fix: 'Hatalı cümleyi düzelt',
  kwt: 'Anahtar kelimeyi kullanarak ikinci cümleyi tamamla (2–5 kelime)',
  tf: 'Doğru mu, yanlış mı?',
  heading: 'Paragraf için en uygun başlığı seç',
  vic: 'Metindeki kelimenin anlamını seç',
  dict: 'Dinle ve yaz',
};

export function GapSentence({ text, filled, state }: { text: string; filled?: string; state?: 'ok' | 'bad' }) {
  const { c } = useTheme();
  const [a, b] = text.split('___');
  const color = state === 'ok' ? c.success : state === 'bad' ? c.danger : c.primary;
  return (
    <Text v="en">
      {a}
      <Text v="en" color={color} style={{ textDecorationLine: 'underline' }}>
        {filled ? ` ${filled} ` : ' ______ '}
      </Text>
      {b}
    </Text>
  );
}

function OptionButton({ label, state, onPress, disabled }: { label: string; state: 'idle' | 'selected' | 'correct' | 'wrong'; onPress: () => void; disabled: boolean }) {
  const { c } = useTheme();
  const border = state === 'correct' ? c.success : state === 'wrong' ? c.danger : state === 'selected' ? c.primary : c.border;
  const bg = state === 'correct' ? c.successSoft : state === 'wrong' ? c.dangerSoft : state === 'selected' ? c.primarySoft : c.bg;
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        borderWidth: 2,
        borderColor: border,
        backgroundColor: bg,
        borderRadius: radius.md,
        padding: space.md,
        opacity: pressed ? 0.8 : 1,
      })}>
      <Row>
        <Text v="bodyStrong" style={{ flex: 1 }}>
          {label}
        </Text>
        {state === 'correct' && <Icon name="checkmark-circle" color={c.success} />}
        {state === 'wrong' && <Icon name="close-circle" color={c.danger} />}
      </Row>
    </Pressable>
  );
}

export function FeedbackPanel({
  result,
  exp,
  onNext,
  nextLabel = 'Devam',
  link,
}: {
  result: GradeResult;
  exp: string;
  onNext: () => void;
  nextLabel?: string;
  /** "Konuya dön": the lesson section that teaches this point. */
  link?: { title: string; onPress: () => void } | null;
}) {
  const { c } = useTheme();
  const ok = result.correct;
  const title = result.verdict === 'almost' ? 'Neredeyse! Küçük bir yazım farkı var.' : ok ? 'Doğru! 🎉' : 'Yanlış';
  return (
    <Animated.View
      entering={FadeInDown.duration(250)}
      style={{ backgroundColor: ok ? c.successSoft : c.dangerSoft, borderRadius: radius.lg, padding: space.lg, gap: space.sm, marginTop: space.lg }}>
      <Row>
        <Icon name={ok ? 'checkmark-circle' : 'close-circle'} color={ok ? c.success : c.danger} size={26} />
        <Text v="h3" color={ok ? c.success : c.danger}>
          {title}
        </Text>
      </Row>
      {(!ok || result.verdict === 'almost') && (
        <View style={{ gap: 4 }}>
          <Text v="caption" muted>
            Doğru cevap
          </Text>
          <Row>
            <Text v="bodyStrong" style={{ flex: 1 }}>
              {result.expected}
            </Text>
            {/[a-z]/i.test(result.expected) && result.expected !== 'Doğru' && result.expected !== 'Yanlış' && <SpeakButton text={result.expected} size={16} />}
          </Row>
        </View>
      )}
      <Text v="small">{exp}</Text>
      {!ok && link ? (
        <Pressable onPress={link.onPress} accessibilityRole="link" hitSlop={6}>
          <Row gap={6}>
            <Icon name="book-outline" size={16} color={c.primary} />
            <Text v="smallStrong" color={c.primary} style={{ textDecorationLine: 'underline', flex: 1 }}>
              Konuya dön → {link.title}
            </Text>
          </Row>
        </Pressable>
      ) : null}
      <Button title={nextLabel} kind={ok ? 'success' : 'danger'} onPress={onNext} style={{ marginTop: space.sm }} />
    </Animated.View>
  );
}

function lessonLink(e: Exercise) {
  const l = lessonLinkFor(e);
  return l ? { title: l.title, onPress: () => router.push({ pathname: '/lesson/[id]', params: { id: l.lessonId, s: l.section } }) } : null;
}

export function ExerciseView({
  exercise: e,
  onDone,
  paragraphs,
}: {
  exercise: Exercise;
  /** Called when the learner presses "Devam" after seeing feedback. */
  onDone: (correct: boolean) => void;
  /** Passage paragraphs (for heading questions). */
  paragraphs?: string[];
}) {
  const { c } = useTheme();
  const [choice, setChoice] = useState<number | boolean | null>(null);
  const [text, setText] = useState(e.type === 'fix' ? e.q : '');
  const [picked, setPicked] = useState<number[]>([]);
  const [result, setResult] = useState<GradeResult | null>(null);

  const chips = useMemo(() => (e.type === 'order' ? scramble(orderChips(e.answer), rngFor(e.id)) : []), [e]);

  const response: Response | null =
    e.type === 'mcq' || e.type === 'heading' || e.type === 'vic' || e.type === 'tf'
      ? choice
      : e.type === 'order'
        ? picked.length === chips.length
          ? picked.map((i) => chips[i])
          : null
        : text.trim()
          ? text
          : null;

  const check = (r: Response | null = response) => {
    if (r === null || result) return;
    const g = grade(e, r);
    setResult(g);
    void feedbackHaptic(g.correct);
  };

  const answered = !!result;

  const optionState = (i: number | boolean): 'idle' | 'selected' | 'correct' | 'wrong' => {
    if (!result) return choice === i ? 'selected' : 'idle';
    const correctAns = e.type === 'tf' ? e.answer : 'answer' in e ? e.answer : null;
    if (i === correctAns) return 'correct';
    if (i === choice) return 'wrong';
    return 'idle';
  };

  return (
    <Animated.View entering={FadeIn.duration(200)} style={{ gap: space.lg }}>
      <Text v="label" muted>
        {PROMPT[e.type]}
      </Text>

      {e.type === 'mcq' && (e.q.includes('___') ? <GapSentence text={e.q} /> : <Text v="en">{e.q}</Text>)}
      {e.type === 'tf' && <Text v="en">{e.q}</Text>}
      {e.type === 'heading' && (
        <View style={{ gap: space.sm }}>
          <Text v="bodyStrong">Paragraf {e.paragraph}</Text>
          {paragraphs?.[e.paragraph - 1] ? (
            <Text v="small" muted numberOfLines={6}>
              {paragraphs[e.paragraph - 1]}
            </Text>
          ) : null}
        </View>
      )}
      {e.type === 'vic' && (
        <Text v="en">
          Metindeki <Text v="en" color={c.primary}>“{e.word}”</Text> ne anlama geliyor?
        </Text>
      )}

      {(e.type === 'mcq' || e.type === 'heading' || e.type === 'vic') && (
        <View style={{ gap: space.sm }}>
          {e.options.map((o, i) => (
            <OptionButton
              key={i}
              label={o}
              state={optionState(i)}
              disabled={answered}
              onPress={() => {
                void tapHaptic();
                setChoice(i);
              }}
            />
          ))}
        </View>
      )}

      {e.type === 'tf' && (
        <Row gap={space.sm}>
          {[true, false].map((v) => (
            <View key={String(v)} style={{ flex: 1 }}>
              <OptionButton label={v ? 'Doğru' : 'Yanlış'} state={optionState(v)} disabled={answered} onPress={() => setChoice(v)} />
            </View>
          ))}
        </Row>
      )}

      {e.type === 'gap' && (
        <>
          <GapSentence text={e.q} filled={answered ? text : undefined} state={result ? (result.correct ? 'ok' : 'bad') : undefined} />
          {!answered && <Field value={text} onChangeText={setText} placeholder="Cevabını yaz" autoCapitalize="none" autoCorrect={false} onSubmitEditing={() => check()} />}
        </>
      )}

      {e.type === 'fix' && (
        <>
          <View style={{ gap: 4 }}>
            <Pill label="Hatalı cümle" fg={c.danger} bg={c.dangerSoft} />
            <Text v="en" style={{ textDecorationLine: answered ? 'line-through' : 'none' }}>
              {e.q}
            </Text>
          </View>
          {!answered && <Field value={text} onChangeText={setText} multiline autoCorrect={false} autoCapitalize="sentences" />}
        </>
      )}

      {e.type === 'kwt' && (
        <View style={{ gap: space.md }}>
          <Text v="en">{e.q}</Text>
          <Row>
            <Pill label={e.key} fg={c.onPrimary} bg={c.primary} />
            <Text v="small" muted>
              Bu kelimeyi değiştirmeden kullan
            </Text>
          </Row>
          <GapSentence text={e.prompt} filled={answered ? text : undefined} state={result ? (result.correct ? 'ok' : 'bad') : undefined} />
          {!answered && <Field value={text} onChangeText={setText} placeholder="Boşluğa gelecek kısım" autoCapitalize="none" autoCorrect={false} />}
        </View>
      )}

      {e.type === 'order' && (
        <View style={{ gap: space.md }}>
          <View
            style={{
              minHeight: 60,
              borderBottomWidth: 2,
              borderColor: c.border,
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 6,
              paddingBottom: space.sm,
            }}>
            {picked.map((i, k) => (
              <Pressable key={`${i}-${k}`} disabled={answered} onPress={() => setPicked(picked.filter((_, j) => j !== k))}>
                <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.md, backgroundColor: c.primarySoft }}>
                  <Text v="bodyStrong" color={c.primary}>
                    {chips[i]}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {chips.map((w, i) => {
              const used = picked.includes(i);
              return (
                <Pressable key={i} disabled={used || answered} onPress={() => setPicked([...picked, i])}>
                  <View
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: radius.md,
                      borderWidth: 1,
                      borderColor: c.border,
                      backgroundColor: used ? c.surfaceAlt : c.bg,
                      opacity: used ? 0.35 : 1,
                    }}>
                    <Text v="bodyStrong">{w}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {e.type === 'dict' && (
        <View style={{ gap: space.md }}>
          <SpeakPair text={e.answer} />
          {!answered ? (
            <Field value={text} onChangeText={setText} multiline placeholder="Duyduğun cümleyi yaz" autoCapitalize="sentences" autoCorrect={false} />
          ) : (
            <Text v="en" color={result?.correct ? c.success : c.danger}>
              {text}
            </Text>
          )}
        </View>
      )}

      {!result ? (
        <Button title="Kontrol et" onPress={() => check()} disabled={response === null} />
      ) : (
        <FeedbackPanel result={result} exp={e.exp} onNext={() => onDone(result.correct)} link={lessonLink(e)} />
      )}
    </Animated.View>
  );
}
