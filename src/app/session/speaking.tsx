// Speaking task: repeat (pronunciation check) · answer · describe · opinion.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { SessionShell } from '@/components/SessionShell';
import { SpeakPair } from '@/components/SpeakButton';
import { Button, Card, Chip, Icon, Pill, ProgressBar, Row, Text } from '@/components/ui';
import type { SpeakingTask } from '@/content/types';
import { logExtra, markSeen, saveSpeaking } from '@/db/repo';
import { recognitionAvailable, useRecognizer } from '@/hooks/useRecognizer';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { heardWords, similarity, wordCount } from '@/lib/text';
import { analyzeWriting } from '@/lib/writingCheck';
import { findSpeakingTask, getWeek, weekInfo } from '@/services/content';
import { LessonView } from '@/components/LessonView';
import { feedbackHaptic } from '@/services/haptics';
import { finishBlock } from '@/services/progress';
import { stopSpeaking } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const KIND_TR: Record<SpeakingTask['kind'], string> = {
  repeat: 'Tekrar et (telaffuz)',
  answer: 'Soruya sesli cevap',
  describe: 'Durum / resim anlat',
  opinion: 'Görüş bildir',
};

const MIN_WORDS: Record<string, Record<SpeakingTask['kind'], number>> = {
  A2: { repeat: 0, answer: 6, describe: 20, opinion: 25 },
  B1: { repeat: 0, answer: 12, describe: 35, opinion: 40 },
  B2: { repeat: 0, answer: 20, describe: 50, opinion: 60 },
};

function MicButton({ listening, onPress, disabled }: { listening: boolean; onPress: () => void; disabled?: boolean }) {
  const { c } = useTheme();
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = listening ? withRepeat(withTiming(1.15, { duration: 600 }), -1, true) : withTiming(1, { duration: 150 });
  }, [listening, pulse]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <Pressable disabled={disabled} onPress={onPress} accessibilityLabel={listening ? 'Kaydı durdur' : 'Konuşmaya başla'}>
      <Animated.View
        style={[
          { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: listening ? c.danger : c.primary, opacity: disabled ? 0.4 : 1 },
          anim,
        ]}>
        <Icon name={listening ? 'stop' : 'mic'} size={38} color="#FFFFFF" />
      </Animated.View>
    </Pressable>
  );
}

function SelfRating({ value, onChange }: { value: number | null; onChange: (n: number) => void }) {
  const labels = ['Zorlandım', 'Fena değil', 'Rahat konuştum'];
  return (
    <Row gap={space.sm}>
      {labels.map((l, i) => (
        <View key={l} style={{ flex: 1 }}>
          <Chip label={l} selected={value === i} onPress={() => onChange(i)} />
        </View>
      ))}
    </Row>
  );
}

export default function SpeakingSession() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ id: string; mode?: string; week?: string; day?: string }>();
  const mode = params.mode ?? 'core';
  const task = findSpeakingTask(params.id);
  const week = Number(params.week ?? task?.week ?? 0);
  const day = Number(params.day ?? 0);
  const timer = useStudyTimer(mode === 'core' ? 'core-speaking' : mode === 'extra' ? 'extra-speaking' : 'practice-speaking', week || undefined, day || undefined);
  const dayOut = mode === 'core' ? getWeek(week)?.days[day - 1]?.output : undefined;
  const lesson = dayOut?.type === 'speaking' ? dayOut.lesson : undefined;
  const [lessonOpen, setLessonOpen] = useState(!!lesson);
  const rec = useRecognizer();
  const available = useMemo(() => recognitionAvailable(), []);
  const [idx, setIdx] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [transcripts, setTranscripts] = useState<string[]>([]);
  const [rating, setRating] = useState<number | null>(null);
  const [showModel, setShowModel] = useState(false);
  const [done, setDone] = useState(false);
  const hints = useMemo(() => (task ? [...task.items.flatMap((x) => x.split(/\s+/)), ...task.phrases].filter((w) => w.length > 3) : []), [task]);

  if (!task)
    return (
      <SessionShell title="Görev bulunamadı" onActivity={timer.tick} confirmClose={false}>
        <View />
      </SessionShell>
    );

  const band = weekInfo(task.week)?.band ?? 'B1';
  const isRepeat = task.kind === 'repeat';
  const item = task.items[idx];
  const said = rec.transcript;
  const sim = isRepeat && rec.final ? similarity(item, rec.final) : null;
  const minWords = MIN_WORDS[band][task.kind];
  const n = wordCount(said);
  const stats = analyzeWriting(said);

  const toggleMic = () => {
    timer.tick();
    stopSpeaking();
    if (rec.listening) rec.stop();
    else void rec.start({ continuous: !isRepeat && task.kind !== 'answer', hints });
  };

  const nextItem = () => {
    timer.tick();
    const score = isRepeat ? (sim ?? 0) : available ? Math.min(1, n / Math.max(1, minWords)) : rating !== null ? [0.5, 0.75, 1][rating] : 0.5;
    if (isRepeat) void feedbackHaptic(score >= 0.8);
    const s = [...scores, score];
    const t = [...transcripts, said];
    setScores(s);
    setTranscripts(t);
    rec.reset();
    setShowModel(false);
    if (idx + 1 >= task.items.length) void finish(s, t);
    else setIdx(idx + 1);
  };

  const finish = async (s: number[], t: string[]) => {
    const avg = s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0;
    await saveSpeaking(task.id, t.join(' | '), Math.round(avg * 100));
    await timer.finish();
    if (mode === 'core') await finishBlock({ week, day }, 'output');
    if (mode === 'extra') await logExtra('speaking', week, task.id);
    await markSeen(task.id);
    setDone(true);
  };

  const avg = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) : 0;

  if (lesson && lessonOpen)
    return (
      <SessionShell title={lesson.title} subtitle={`Ders · Hafta ${week} · Gün ${day}`} onActivity={timer.tick}>
        <LessonView lesson={lesson} onActivity={timer.tick} finishLabel="Konuşma görevine geç" onFinish={() => setLessonOpen(false)} />
      </SessionShell>
    );

  return (
    <SessionShell
      title={task.title}
      subtitle={`Konuşma · ${KIND_TR[task.kind]}${mode === 'core' ? ` · Hafta ${week} · Gün ${day}` : ''}`}
      onActivity={timer.tick}
      confirmClose={!done}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 140 }}>
        {!done ? (
          <>
            <Row>
              <View style={{ flex: 1 }}>
                <ProgressBar value={idx / task.items.length} />
              </View>
              <Text v="caption" muted>
                {idx + 1}/{task.items.length}
              </Text>
            </Row>
            <Card tone="primary" style={{ gap: space.sm }}>
              <Pill label={KIND_TR[task.kind]} fg={c.primary} bg={c.bg} />
              <Text v="small">{task.tr}</Text>
            </Card>

            <Animated.View key={idx} entering={FadeIn} style={{ gap: space.md }}>
              <Text v={isRepeat ? 'h2' : 'h3'}>{item}</Text>
              <SpeakPair text={item} onPlay={timer.tick} />
              {!isRepeat && task.phrases.length > 0 && (
                <View style={{ gap: 6 }}>
                  <Text v="label" muted>
                    Faydalı kalıplar
                  </Text>
                  <Row style={{ flexWrap: 'wrap' }}>
                    {task.phrases.map((p) => (
                      <Chip key={p} small label={p} />
                    ))}
                  </Row>
                </View>
              )}
            </Animated.View>

            {available ? (
              <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
                <MicButton listening={rec.listening} onPress={toggleMic} />
                <Text v="caption" muted>
                  {rec.listening ? 'Dinliyorum… bitince durdur' : isRepeat ? 'Önce dinle, sonra mikrofona dokunup cümleyi söyle' : `Mikrofona dokun ve konuş (en az ${minWords} kelime hedefle)`}
                </Text>
              </View>
            ) : (
              <Card style={{ gap: space.sm }}>
                <Row>
                  <Icon name="mic-off" color={c.warning} />
                  <Text v="smallStrong" color={c.warning}>
                    Bu cihazda konuşma tanıma kullanılamıyor
                  </Text>
                </Row>
                <Text v="small" muted>
                  Cevabını yüksek sesle söyle, model cevapla karşılaştır ve kendini değerlendir. (Android’de Google uygulaması, iPhone’da Dikte açık olmalı.)
                </Text>
              </Card>
            )}

            {rec.error ? (
              <Text v="small" color={c.danger}>
                {rec.error}
              </Text>
            ) : null}

            {said ? (
              <Card style={{ gap: space.sm }}>
                <Text v="label" muted>
                  Duyulan
                </Text>
                {isRepeat && rec.final ? (
                  <Text v="en">
                    {heardWords(item, rec.final).map((w, i) => (
                      <Text key={i} v="en" color={w.heard ? c.success : c.danger}>
                        {w.word}{' '}
                      </Text>
                    ))}
                  </Text>
                ) : (
                  <Text v="body">{said}</Text>
                )}
                {sim !== null && (
                  <Text v="smallStrong" color={sim >= 0.8 ? c.success : sim >= 0.5 ? c.warning : c.danger}>
                    Eşleşme: %{Math.round(sim * 100)} {sim >= 0.9 ? '— harika telaffuz!' : sim >= 0.8 ? '— çok iyi' : '— kırmızı kelimeleri tekrar dinleyip dene'}
                  </Text>
                )}
                {!isRepeat && (
                  <Row style={{ flexWrap: 'wrap' }}>
                    <Chip small label={`${n} kelime`} />
                    <Chip small label={`${stats.connectors.length} bağlaç`} />
                  </Row>
                )}
              </Card>
            ) : null}

            {!isRepeat && (
              <Card tone="outline" style={{ gap: space.sm }}>
                <Pressable onPress={() => setShowModel(!showModel)}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text v="h3">Örnek cevap</Text>
                    <Text v="smallStrong" color={c.primary}>
                      {showModel ? 'Gizle' : 'Göster'}
                    </Text>
                  </Row>
                </Pressable>
                {showModel && task.model ? (
                  <>
                    <Text v="body">{task.model}</Text>
                    <SpeakPair text={task.model} onPlay={timer.tick} />
                  </>
                ) : null}
              </Card>
            )}

            {!available && (
              <View style={{ gap: space.sm }}>
                <Text v="smallStrong">Nasıldı?</Text>
                <SelfRating value={rating} onChange={setRating} />
              </View>
            )}

            <Row gap={space.sm}>
              {said ? <Button title="Tekrar dene" kind="secondary" icon="refresh" onPress={() => rec.reset()} style={{ flex: 1 }} /> : null}
              <Button
                title={idx + 1 >= task.items.length ? 'Bitir' : 'Sonraki'}
                icon="arrow-forward"
                disabled={rec.listening || (!available && rating === null)}
                onPress={nextItem}
                style={{ flex: 1 }}
              />
            </Row>
          </>
        ) : (
          <View style={{ gap: space.lg, alignItems: 'center' }}>
            <Text v="display">🎤</Text>
            <Text v="h2" center>
              Konuşma görevi tamam!
            </Text>
            <Text muted center>
              {isRepeat ? `Ortalama telaffuz eşleşmesi: %${avg}` : `Hedef uzunluğa ulaşma: %${avg}`}
            </Text>
            <View style={{ alignSelf: 'stretch', backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm }}>
              <Text v="small" muted>
                İpucu: Aynı görevi birkaç gün sonra Konuşma modülünden tekrar yapmak akıcılığı çok artırır.
              </Text>
            </View>
            <Button title="Devam" onPress={() => router.back()} />
          </View>
        )}
      </ScrollView>
    </SessionShell>
  );
}
