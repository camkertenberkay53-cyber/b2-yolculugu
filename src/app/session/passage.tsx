// Reading / listening block. Listening: text is hidden until the questions are done.
// params: id (passage id), mode=core|extra|practice, week, day
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { ExerciseRunner, type RunStats } from '@/components/exercises/ExerciseRunner';
import { SessionShell } from '@/components/SessionShell';
import { Button, Card, Icon, Pill, Row, Text } from '@/components/ui';
import { logExtra, markSeen } from '@/db/repo';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { findPassage } from '@/services/content';
import { finishBlock } from '@/services/progress';
import { speakLong, stopSpeaking } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export function AudioPlayer({ paragraphs, onActivity }: { paragraphs: string[]; onActivity?: () => void }) {
  const { c } = useTheme();
  const [playing, setPlaying] = useState<null | 'normal' | 'slow'>(null);
  const [plays, setPlays] = useState(0);
  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => {
    if (!playing || !onActivity) return;
    const id = setInterval(onActivity, 20_000);
    return () => clearInterval(id);
  }, [playing, onActivity]);
  const play = (speed: 'normal' | 'slow') => {
    if (playing) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    setPlaying(speed);
    setPlays((p) => p + 1);
    onActivity?.();
    void speakLong(paragraphs, { speed, onDone: () => setPlaying(null) });
  };
  return (
    <Card style={{ gap: space.md, alignItems: 'center' }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={playing ? 'pulse' : 'headset'} size={34} color={c.primary} />
      </View>
      <Row gap={space.sm}>
        <Button title={playing === 'normal' ? 'Durdur' : 'Dinle'} icon={playing === 'normal' ? 'stop' : 'play'} small full={false} onPress={() => play('normal')} disabled={playing === 'slow'} />
        <Button title={playing === 'slow' ? 'Durdur' : 'Yavaş dinle'} icon={playing === 'slow' ? 'stop' : 'hourglass-outline'} kind="secondary" small full={false} onPress={() => play('slow')} disabled={playing === 'normal'} />
      </Row>
      <Text v="caption" muted>
        {plays ? `${plays} kez dinledin` : 'İstediğin kadar tekrar dinleyebilirsin'}
      </Text>
    </Card>
  );
}

export default function PassageSession() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ id: string; mode?: string; week?: string; day?: string }>();
  const mode = params.mode ?? 'core';
  const ref = findPassage(params.id);
  const p = ref?.passage;
  const week = Number(params.week ?? ref?.week ?? 0);
  const day = Number(params.day ?? 0);
  const timer = useStudyTimer(mode === 'core' ? `core-${p?.mode ?? 'reading'}` : mode === 'extra' ? 'extra-passage' : `practice-${p?.mode ?? 'reading'}`, week || undefined, day || undefined);
  const [stage, setStage] = useState<'read' | 'questions' | 'done'>('read');
  const [showText, setShowText] = useState(true);
  const [stats, setStats] = useState<RunStats | null>(null);

  if (!p)
    return (
      <SessionShell title="Metin bulunamadı" onActivity={timer.tick} confirmClose={false}>
        <View style={{ padding: space.lg }}>
          <Text>Bu metin bulunamadı.</Text>
        </View>
      </SessionShell>
    );

  const listening = p.mode === 'listening';

  const finish = async (s: RunStats) => {
    setStats(s);
    await timer.finish();
    await markSeen(p.id);
    if (mode === 'core') await finishBlock({ week, day }, 'passage');
    if (mode === 'extra') await logExtra('passage', week, p.id);
    setStage('done');
  };

  const TextBlock = (
    <View style={{ gap: space.md }}>
      {p.text.map((para, i) => (
        <Text key={i} v="body" style={{ fontSize: 17, lineHeight: 27 }}>
          {p.questions.some((q) => q.type === 'heading') ? <Text v="bodyStrong" color={c.primary}>{`${i + 1}. `}</Text> : null}
          {para}
        </Text>
      ))}
    </View>
  );

  return (
    <SessionShell
      title={p.title}
      subtitle={`${listening ? 'Dinleme' : 'Okuma'}${mode === 'core' ? ` · Hafta ${week} · Gün ${day}` : ''}`}
      onActivity={timer.tick}
      confirmClose={stage !== 'done'}>
      {stage === 'read' && (
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 100 }} onScroll={timer.tick} scrollEventThrottle={2000}>
          <Pill label={listening ? 'Dinleme' : 'Okuma'} fg={c.primary} bg={c.primarySoft} />
          <Text v="h1">{p.title}</Text>
          {listening ? (
            <>
              <Text muted>
                Önce metni dikkatle dinle. Sorulara geçtiğinde de tekrar dinleyebilirsin; metnin yazılı hâli sorulardan sonra açılır.
              </Text>
              <AudioPlayer paragraphs={p.text} onActivity={timer.tick} />
            </>
          ) : (
            <>
              <AudioPlayer paragraphs={p.text} onActivity={timer.tick} />
              {TextBlock}
            </>
          )}
          <Button title={`Sorulara geç (${p.questions.length})`} icon="arrow-forward" onPress={() => setStage('questions')} />
        </ScrollView>
      )}
      {stage === 'questions' && (
        <View style={{ flex: 1 }}>
          {!listening ? (
            <Pressable onPress={() => setShowText(!showText)} style={{ paddingHorizontal: space.lg, paddingTop: space.sm }}>
              <Row>
                <Icon name={showText ? 'chevron-up' : 'chevron-down'} size={18} color={c.primary} />
                <Text v="smallStrong" color={c.primary}>
                  {showText ? 'Metni gizle' : 'Metni göster'}
                </Text>
              </Row>
            </Pressable>
          ) : null}
          {!listening && showText ? (
            <ScrollView style={{ maxHeight: 220, marginHorizontal: space.lg, marginTop: space.sm, borderRadius: radius.md, backgroundColor: c.surface }} contentContainerStyle={{ padding: space.md }}>
              {TextBlock}
            </ScrollView>
          ) : null}
          {listening ? (
            <View style={{ paddingHorizontal: space.lg, paddingTop: space.md }}>
              <AudioPlayer paragraphs={p.text} onActivity={timer.tick} />
            </View>
          ) : null}
          <ExerciseRunner
            exercises={p.questions}
            paragraphs={p.text}
            source={mode === 'core' ? 'core' : mode === 'extra' ? 'extra' : 'practice'}
            onActivity={timer.tick}
            retryWrong={false}
            onFinish={(s) => void finish(s)}
            finishLabel="Bitir"
          />
        </View>
      )}
      {stage === 'done' && (
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 100 }}>
          <Card tone="primary">
            <Text v="h2">{listening ? 'Dinleme' : 'Okuma'} tamam ✅</Text>
            {stats ? (
              <Text muted>
                {stats.total} sorudan {stats.correct} doğru.
              </Text>
            ) : null}
          </Card>
          {listening && (
            <>
              <Text v="h3">Metnin yazılı hâli</Text>
              {TextBlock}
            </>
          )}
          <Button title="Devam" onPress={() => router.back()} />
        </ScrollView>
      )}
    </SessionShell>
  );
}
