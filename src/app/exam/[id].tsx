// Exam runner: placement, weekly tests and level exams. Skill-based scoring.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { ExerciseRunner, type RunStats } from '@/components/exercises/ExerciseRunner';
import { AudioPlayer } from '@/components/AudioPlayer';
import { SessionShell } from '@/components/SessionShell';
import { SpeakPair } from '@/components/SpeakButton';
import { Button, Card, Field, Icon, Pill, ProgressBar, Row, Text } from '@/components/ui';
import type { Exam, ExamSection, Skill, SpeakingTask, WritingTask } from '@/content/types';
import { saveExam, saveSpeaking, saveWriting, setRemedialPlan, topicStats, updateSettings, type AttemptSource } from '@/db/repo';
import { recognitionAvailable, useRecognizer } from '@/hooks/useRecognizer';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { today } from '@/lib/dates';
import { placementSummary, PRODUCTIVE_WEIGHT, scoreExam, writingScore, type SectionResult } from '@/lib/examScore';
import { LEVEL_EXAM_WEEK, PASS_MARK, type LevelBand } from '@/lib/program';
import { similarity, wordCount } from '@/lib/text';
import { weakestTopics } from '@/lib/weak';
import { examById, topicTitle } from '@/services/content';
import { finishBlock, SKILL_TR } from '@/services/progress';
import { stopSpeaking } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function ExamWriting({ task, onDone, onActivity }: { task: WritingTask; onDone: (score: number) => void; onActivity: () => void }) {
  const { c } = useTheme();
  const [text, setText] = useState('');
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const n = wordCount(text);
  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
      <Card tone="primary" style={{ gap: 6 }}>
        <Text v="bodyStrong">{task.task}</Text>
        <Text v="small" muted>
          {task.tr}
        </Text>
        <Pill label={`${task.minWords}–${task.maxWords} kelime`} fg={c.primary} bg={c.bg} />
      </Card>
      <Field
        value={text}
        onChangeText={(t) => {
          setText(t);
          onActivity();
        }}
        multiline
        style={{ minHeight: 200 }}
        placeholder="Cevabını buraya yaz…"
      />
      <Text v="smallStrong" color={n >= task.minWords && n <= task.maxWords ? c.success : c.warning}>
        {n} kelime
      </Text>
      <Text v="h3">Kontrol listesi (dürüstçe işaretle)</Text>
      {task.checklist.map((item) => (
        <Pressable key={item} onPress={() => setChecks({ ...checks, [item]: !checks[item] })} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
          <Icon name={checks[item] ? 'checkbox' : 'square-outline'} color={checks[item] ? c.success : c.textMuted} />
          <Text v="small" style={{ flex: 1 }}>
            {item}
          </Text>
        </Pressable>
      ))}
      <Button
        title="Yazma bölümünü bitir"
        disabled={n < Math.min(15, task.minWords)}
        onPress={() => {
          const checked = Object.values(checks).filter(Boolean).length;
          void saveWriting(task.id, text, n, checks);
          onDone(writingScore(checked, task.checklist.length, n, task.minWords, task.maxWords));
        }}
      />
    </ScrollView>
  );
}

function ExamSpeaking({ task, band, onDone, onActivity }: { task: SpeakingTask; band: string; onDone: (score: number) => void; onActivity: () => void }) {
  const { c } = useTheme();
  const rec = useRecognizer();
  const [available] = useState(recognitionAvailable);
  const [idx, setIdx] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [rating, setRating] = useState<number | null>(null);
  const item = task.items[idx];
  const minWords = band === 'A2' ? 10 : band === 'B1' ? 20 : 35;
  const next = () => {
    onActivity();
    let s: number;
    if (!available || !rec.final) s = rating !== null ? [0.4, 0.7, 0.9][rating] : 0.3;
    else if (task.kind === 'repeat') s = similarity(item, rec.final);
    else s = Math.min(1, wordCount(rec.final) / minWords);
    const all = [...scores, s];
    setScores(all);
    void saveSpeaking(task.id, rec.final, Math.round(s * 100));
    rec.reset();
    setRating(null);
    if (idx + 1 >= task.items.length) onDone(all.reduce((a, b) => a + b, 0) / all.length);
    else setIdx(idx + 1);
  };
  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 140 }}>
      <Text v="small" muted>
        {task.tr}
      </Text>
      <Text v="caption" muted>
        {idx + 1}/{task.items.length}
      </Text>
      <Text v="h3">{item}</Text>
      <SpeakPair text={item} onPlay={onActivity} />
      {available ? (
        <Button
          title={rec.listening ? 'Durdur' : 'Konuşmaya başla'}
          icon={rec.listening ? 'stop' : 'mic'}
          kind={rec.listening ? 'danger' : 'primary'}
          onPress={() => {
            stopSpeaking();
            if (rec.listening) rec.stop();
            else void rec.start({ continuous: task.kind !== 'repeat' });
          }}
        />
      ) : (
        <Text v="small" color={c.warning}>
          Konuşma tanıma yok: yüksek sesle cevap ver ve kendini değerlendir.
        </Text>
      )}
      {rec.transcript ? (
        <Card>
          <Text>{rec.transcript}</Text>
        </Card>
      ) : null}
      {rec.error ? (
        <Text v="small" color={c.danger}>
          {rec.error}
        </Text>
      ) : null}
      {(!available || (!rec.final && !rec.listening)) && (
        <Row gap={space.sm}>
          {['Zorlandım', 'Orta', 'Rahat'].map((l, i) => (
            <Button key={l} title={l} small kind={rating === i ? 'primary' : 'secondary'} onPress={() => setRating(i)} style={{ flex: 1 }} />
          ))}
        </Row>
      )}
      <Button title={idx + 1 >= task.items.length ? 'Konuşma bölümünü bitir' : 'Sonraki'} disabled={rec.listening || (!rec.final && rating === null)} onPress={next} />
    </ScrollView>
  );
}

function SectionView({
  section,
  source,
  band,
  onDone,
  onActivity,
}: {
  section: ExamSection;
  source: AttemptSource;
  band: string;
  onDone: (r: { score: number; weight: number; stats?: RunStats }) => void;
  onActivity: () => void;
}) {
  const { c } = useTheme();
  const [showText, setShowText] = useState(true);
  if (section.writing) return <ExamWriting task={section.writing} onActivity={onActivity} onDone={(s) => onDone({ score: s, weight: PRODUCTIVE_WEIGHT })} />;
  if (section.speaking)
    return <ExamSpeaking task={section.speaking} band={band} onActivity={onActivity} onDone={(s) => onDone({ score: s, weight: PRODUCTIVE_WEIGHT })} />;
  const p = section.passage;
  const header = p ? (
    p.mode === 'listening' ? (
      <AudioPlayer paragraphs={p.text} onActivity={onActivity} />
    ) : (
      <Card style={{ gap: space.sm }}>
        <Pressable onPress={() => setShowText(!showText)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text v="h3">{p.title}</Text>
            <Icon name={showText ? 'chevron-up' : 'chevron-down'} color={c.primary} />
          </Row>
        </Pressable>
        {showText &&
          p.text.map((t, i) => (
            <Text key={i} v="body">
              {section.exercises.some((e) => e.type === 'heading') ? `${i + 1}. ` : ''}
              {t}
            </Text>
          ))}
      </Card>
    )
  ) : null;
  return (
    <ExerciseRunner
      exercises={section.exercises}
      source={source}
      header={header}
      paragraphs={p?.text}
      retryWrong={false}
      summary={false}
      onActivity={onActivity}
      onFinish={(s) => onDone({ score: s.total ? s.correct / s.total : 0, weight: Math.max(1, s.total), stats: s })}
    />
  );
}

export default function ExamScreen() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const exam: Exam | null = examById(id);
  const timer = useStudyTimer(exam?.kind === 'placement' ? 'placement' : exam?.kind === 'weekly' ? 'test' : 'exam', exam?.week || undefined, 7);
  const [stage, setStage] = useState<'intro' | 'run' | 'result'>('intro');
  const [si, setSi] = useState(0);
  const results = useRef<SectionResult[]>([]);
  const topicAcc = useRef<Record<string, [number, number]>>({});
  const [final, setFinal] = useState<{ total: number; skills: Partial<Record<Skill, number>>; passed: boolean; remedial: string[] } | null>(null);
  const startedAt = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (stage !== 'run') return;
    const t = setInterval(() => setElapsed(Math.round((Date.now() - startedAt.current) / 60000)), 15000);
    return () => clearInterval(t);
  }, [stage]);

  if (!exam)
    return (
      <SessionShell title="Sınav bulunamadı" onActivity={timer.tick} confirmClose={false}>
        <View style={{ padding: space.lg }}>
          <Text>Bu sınavın içeriği henüz hazır değil.</Text>
        </View>
      </SessionShell>
    );

  const band = exam.kind === 'placement' ? 'A2' : exam.week <= 4 ? 'A2' : exam.week <= 16 ? 'B1' : 'B2';
  const source: AttemptSource = exam.kind === 'placement' ? 'placement' : exam.kind === 'weekly' ? 'test' : 'exam';
  const levelBand = exam.kind === 'level' ? (exam.id.replace('level-', '').toUpperCase() as LevelBand) : null;

  const finishExam = async () => {
    const sc = scoreExam(results.current);
    const passMark = exam.passMark || PASS_MARK;
    const passed = exam.kind === 'level' ? sc.total >= passMark : true;
    await timer.finish();
    await saveExam(exam.id, sc.total, sc.skills, passed, { topics: topicAcc.current });
    let remedial: string[] = [];
    if (exam.kind === 'placement') {
      const sum = placementSummary(sc.skills, topicAcc.current, sc.total);
      await updateSettings({ placement: { date: today(), score: sc.total, level: sum.level, skills: sc.skills, weak: sum.weak } });
    } else if (exam.kind === 'weekly') {
      await finishBlock({ week: exam.week, day: 7 }, 'test');
    } else if (levelBand) {
      await finishBlock({ week: LEVEL_EXAM_WEEK[levelBand], day: 7 }, 'test');
      if (!passed) {
        // Weakest grammar topics in this exam first, then overall history.
        const examWeak = Object.entries(topicAcc.current)
          .filter(([t, [ok, n]]) => t.startsWith('g') && n > 0 && ok / n < 0.7)
          .sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])
          .map(([t]) => t);
        const hist = weakestTopics(await topicStats(), exam.week, { limit: 4 }).map((x) => x.topic);
        remedial = [...new Set([...examWeak, ...hist])].slice(0, 4);
        if (!remedial.length) remedial = [`g${String(exam.week).padStart(2, '0')}`];
        await setRemedialPlan(levelBand, remedial);
      } else {
        await setRemedialPlan(levelBand, []);
      }
    }
    setFinal({ ...sc, passed, remedial });
    setStage('result');
  };

  const onSection = (r: { score: number; weight: number; stats?: RunStats }) => {
    timer.tick();
    const sec = exam.sections[si];
    results.current.push({ skill: sec.skill, score: r.score, weight: r.weight });
    if (r.stats)
      for (const [t, [ok, n]] of Object.entries(r.stats.byTopic)) {
        const cur = (topicAcc.current[t] = topicAcc.current[t] ?? [0, 0]);
        cur[0] += ok;
        cur[1] += n;
      }
    if (si + 1 >= exam.sections.length) void finishExam();
    else setSi(si + 1);
  };

  const sec = exam.sections[si];

  return (
    <SessionShell
      title={exam.title}
      subtitle={stage === 'run' ? `${SKILL_TR[sec.skill]} · Bölüm ${si + 1}/${exam.sections.length} · ${elapsed}/${exam.minutes} dk` : undefined}
      onActivity={timer.tick}
      confirmClose={stage === 'run'}>
      {stage === 'intro' && (
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 100 }}>
          <Animated.View entering={FadeIn} style={{ gap: space.md }}>
            <Pill label={exam.kind === 'placement' ? 'Seviye tespit' : exam.kind === 'weekly' ? 'Haftalık test' : 'Seviye sınavı'} fg={c.primary} bg={c.primarySoft} />
            <Text v="h1">{exam.title}</Text>
            <Text muted>{exam.intro}</Text>
            <Row>
              <Icon name="time-outline" color={c.textMuted} />
              <Text muted>Yaklaşık {exam.minutes} dakika</Text>
            </Row>
            {exam.kind === 'level' && (
              <Card tone="primary">
                <Text v="smallStrong">Geçme notu %{exam.passMark || PASS_MARK}. Altında kalırsan sana özel bir tekrar planı hazırlanır ve plan bitince sınavı tekrar alabilirsin.</Text>
              </Card>
            )}
            <Card style={{ gap: space.sm }}>
              {exam.sections.map((s, i) => (
                <Row key={i}>
                  <Text v="smallStrong" style={{ width: 24 }}>
                    {i + 1}.
                  </Text>
                  <Text v="small" style={{ flex: 1 }}>
                    {s.title}
                  </Text>
                  <Text v="caption" muted>
                    {s.writing ? 'yazma' : s.speaking ? 'konuşma' : `${s.exercises.length} soru`}
                  </Text>
                </Row>
              ))}
            </Card>
            <Button
              title="Başla"
              icon="play"
              onPress={() => {
                startedAt.current = Date.now();
                setStage('run');
              }}
            />
          </Animated.View>
        </ScrollView>
      )}
      {stage === 'run' && (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm }}>
            <ProgressBar value={si / exam.sections.length} height={4} color={c.b1} />
            <Text v="h3" style={{ marginTop: space.sm }}>
              {sec.title}
            </Text>
          </View>
          <SectionView key={si} section={sec} source={source} band={band} onDone={onSection} onActivity={timer.tick} />
        </View>
      )}
      {stage === 'result' && final && (
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 100 }}>
          <View style={{ alignItems: 'center', gap: space.md }}>
            <Animated.View entering={ZoomIn.springify()}>
              <View
                style={{
                  width: 140,
                  height: 140,
                  borderRadius: 70,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: exam.kind === 'level' ? (final.passed ? c.successSoft : c.warningSoft) : c.primarySoft,
                }}>
                <Text v="display" color={exam.kind === 'level' ? (final.passed ? c.success : c.warning) : c.primary}>
                  %{final.total}
                </Text>
              </View>
            </Animated.View>
            <Text v="h2" center>
              {exam.kind === 'placement'
                ? 'Seviye tespiti tamam'
                : exam.kind === 'weekly'
                  ? 'Haftalık test tamam!'
                  : final.passed
                    ? `Tebrikler, ${levelBand} seviyesini geçtin! 🎉`
                    : 'Bu sefer olmadı — ama plan hazır'}
            </Text>
          </View>
          <Card style={{ gap: space.md }}>
            <Text v="h3">Beceri bazlı puan</Text>
            {(Object.entries(final.skills) as [Skill, number][]).map(([k, v]) => (
              <View key={k} style={{ gap: 4 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text v="smallStrong">{SKILL_TR[k]}</Text>
                  <Text v="smallStrong" color={v >= 70 ? c.success : v >= 50 ? c.warning : c.danger}>
                    %{v}
                  </Text>
                </Row>
                <ProgressBar value={v / 100} color={v >= 70 ? c.success : v >= 50 ? c.warning : c.danger} />
              </View>
            ))}
          </Card>
          {exam.kind === 'level' && !final.passed && (
            <Card tone="primary" style={{ gap: space.sm }}>
              <Text v="h3">Sana özel tekrar planı</Text>
              <Text v="small" muted>
                Aşağıdaki konuların her birinden bir “Zayıf Konu Takviyesi” tamamla (en az %60 başarı). Plan bitince sınavı tekrar alabilirsin.
              </Text>
              {final.remedial.map((t) => (
                <Row key={t}>
                  <Icon name="ellipse-outline" size={16} color={c.primary} />
                  <Text v="small">{topicTitle(t)}</Text>
                </Row>
              ))}
            </Card>
          )}
          {exam.kind === 'placement' && (
            <Card tone="primary">
              <Text v="small">
                Sonuçlarına göre zayıf alanların not edildi. Program 1. haftadan başlayacak; ilk haftalarda bu konular için takviye içerikleri öne çıkacak.
              </Text>
            </Card>
          )}
          <Button
            title={exam.kind === 'weekly' ? 'Haftalık özeti gör' : 'Devam'}
            onPress={() => {
              if (exam.kind === 'weekly') router.replace({ pathname: '/week/[week]', params: { week: String(exam.week), summary: '1' } });
              else router.back();
            }}
          />
        </ScrollView>
      )}
    </SessionShell>
  );
}

