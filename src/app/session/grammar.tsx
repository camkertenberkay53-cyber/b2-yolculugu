// Grammar block. mode=core (week, day) · mode=topic (topic) · mode=weak [topic]
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';

import { ExerciseRunner, type RunStats } from '@/components/exercises/ExerciseRunner';
import { LessonView } from '@/components/LessonView';
import { SessionShell } from '@/components/SessionShell';
import { Button, Card, EmptyState, Loading, Row, Text } from '@/components/ui';
import type { Exercise, GrammarPart } from '@/content/types';
import { getHistory, getSettings, logExtra, markRemedialDone, topicStats } from '@/db/repo';
import { pickCumulative } from '@/lib/cumulative';
import { today } from '@/lib/dates';
import { currentDay } from '@/lib/program';
import { rngFor, sample, shuffle } from '@/lib/rng';
import { weakestTopics } from '@/lib/weak';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { availableWeeks, exercisesForTopic, getWeek, grammarPool, topicTitle } from '@/services/content';
import { finishBlock } from '@/services/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

interface Plan {
  part: GrammarPart | null;
  exercises: Exercise[];
  title: string;
  subtitle?: string;
  topic?: string;
}

/** Placement weaknesses matter in the first weeks only. */
async function placementBoost(week: number): Promise<Record<string, number>> {
  const s = await getSettings();
  if (!s.placement || week > 6) return {};
  return s.placement.weak;
}

async function buildPlan(mode: string, week: number, day: number, topicParam?: string): Promise<Plan> {
  const rnd = rngFor(`${mode}-${week}-${day}-${topicParam ?? ''}-${today()}`);
  const stats = await topicStats();
  if (mode === 'core') {
    const w = getWeek(week)!;
    const d = w.days[day - 1];
    const pools: Record<number, Exercise[]> = {};
    for (const n of availableWeeks()) if (n < week) pools[n] = grammarPool(n);
    const cum = pickCumulative(week, pools, stats, 2, rnd);
    return { part: d.grammar.part, exercises: [...d.grammar.exercises, ...cum], title: 'Gramer', subtitle: `Hafta ${week} · Gün ${day}` };
  }
  if (mode === 'topic' && topicParam) {
    const ex = exercisesForTopic(topicParam);
    const w = getWeek(Number(topicParam.slice(1, 3)));
    const part = topicParam.includes('.') ? (w?.days[Number(topicParam.split('.')[1]) - 1]?.grammar.part ?? null) : null;
    return { part, exercises: sample(ex, 12, rnd), title: topicTitle(topicParam), subtitle: 'Konu pratiği', topic: topicParam };
  }
  // weak topic reinforcement
  const h = await getHistory();
  const cur = currentDay(h);
  const curWeek = Math.max(1, Math.min(cur?.week ?? 26, Math.max(...availableWeeks(), 1)));
  let topic = topicParam;
  if (!topic) {
    const weak = weakestTopics(stats, curWeek, { boost: await placementBoost(curWeek), limit: 1 });
    topic = weak[0]?.topic ?? `g${String(curWeek).padStart(2, '0')}`;
  }
  let ex = exercisesForTopic(topic);
  if (ex.length < 8) {
    const wk = Number(topic.slice(1, 3));
    ex = [...ex, ...grammarPool(wk).filter((e) => !ex.includes(e))];
  }
  return { part: null, exercises: shuffle(ex, rnd).slice(0, 12), title: 'Zayıf Konu Takviyesi', subtitle: topicTitle(topic), topic };
}

export default function GrammarSession() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ mode?: string; week?: string; day?: string; topic?: string }>();
  const mode = params.mode ?? 'core';
  const week = Number(params.week ?? 0);
  const day = Number(params.day ?? 0);
  const timer = useStudyTimer(mode === 'core' ? 'core-grammar' : mode === 'weak' ? 'extra-weak' : 'practice-grammar', week || undefined, day || undefined);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [stage, setStage] = useState<'explain' | 'practice' | 'done'>('explain');
  const [result, setResult] = useState<RunStats | null>(null);

  useEffect(() => {
    void buildPlan(mode, week, day, params.topic).then((p) => {
      setPlan(p);
      if (!p.part) setStage('practice');
    });
  }, [mode, week, day, params.topic]);

  const done = async (s: RunStats) => {
    setResult(s);
    await timer.finish();
    if (mode === 'core') await finishBlock({ week, day }, 'grammar');
    if (mode === 'weak') {
      await logExtra('weak', Number(plan?.topic?.slice(1, 3) ?? 0), plan?.topic);
      if (plan?.topic && s.total && s.correct / s.total >= 0.6) await markRemedialDone(plan.topic);
    }
    // The runner already showed the score; go straight back to the plan.
    router.back();
  };

  if (!plan)
    return (
      <SessionShell title="Gramer" onActivity={timer.tick}>
        <Loading />
      </SessionShell>
    );

  return (
    <SessionShell title={plan.title} subtitle={plan.subtitle} onActivity={timer.tick} confirmClose={stage !== 'done'}>
      {stage === 'explain' && plan.part && (
        <LessonView
          lesson={plan.part.lesson}
          onActivity={timer.tick}
          finishLabel={`Alıştırmalara geç (${plan.exercises.length})`}
          onFinish={() => setStage('practice')}
          topNote={
            <Card tone="primary" style={{ marginBottom: space.lg, gap: space.sm }}>
              <Text v="smallStrong" color={c.primary}>
                Ders akışı: Konu anlatımı → Örnekler → Mini kontrol → Alıştırmalar → Gün sonu özeti
              </Text>
              <Text v="small">
                Önerimiz: Alıştırmalardan önce anlatımı sonuna kadar oku ({plan.part.lesson.sections.length} ekran, yaklaşık 12–15 dk).
              </Text>
              <Row>
                <Button
                  title="Anlatımı atla"
                  kind="ghost"
                  small
                  onPress={() =>
                    Alert.alert('Anlatımı atlamak istiyor musun?', 'Konuyu biliyorsan doğrudan alıştırmalara geçebilirsin. Yanlış yaptığın sorularda “Konuya dön” bağlantısıyla ilgili bölüme dönebilirsin.', [
                      { text: 'Anlatımı oku', style: 'cancel' },
                      { text: 'Alıştırmalara geç', onPress: () => setStage('practice') },
                    ])
                  }
                />
              </Row>
            </Card>
          }
        />
      )}
      {stage === 'practice' &&
        (plan.exercises.length ? (
          <ExerciseRunner
            exercises={plan.exercises}
            source={mode === 'core' ? 'core' : mode === 'weak' ? 'extra' : 'practice'}
            onActivity={timer.tick}
            onFinish={(s) => void done(s)}
            finishLabel="Bloğu bitir"
          />
        ) : (
          <EmptyState icon="construct-outline" title="Bu konu için alıştırma yok" />
        ))}
      {stage === 'done' && (
        <View style={{ padding: space.lg, gap: space.lg }}>
          <Card tone="primary">
            <Text v="h2">Gramer bloğu tamam ✅</Text>
            {result ? (
              <Text muted>
                İlk denemede {result.total} sorudan {result.correct} doğru.
              </Text>
            ) : null}
          </Card>
          <Button title="Devam" onPress={() => router.back()} />
        </View>
      )}
    </SessionShell>
  );
}
