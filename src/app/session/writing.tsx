// Writing task: write → automatic hints + self-assessment checklist → model answer
// → optional AI feedback (user's own API key).
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AiFeedbackView } from '@/components/AiFeedbackView';
import { SessionShell } from '@/components/SessionShell';
import { Button, Card, Chip, Field, Icon, Pill, Row, Text } from '@/components/ui';
import { logExtra, markSeen, saveWriting, updateWritingAi } from '@/db/repo';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { wordCount } from '@/lib/text';
import { analyzeWriting } from '@/lib/writingCheck';
import { hasApiKey, writingFeedback } from '@/services/ai';
import { findWritingTask, getWeek, weekInfo } from '@/services/content';
import { LessonView } from '@/components/LessonView';
import { finishBlock } from '@/services/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const KIND_TR: Record<string, string> = {
  message: 'Mesaj',
  note: 'Not',
  email: 'E-posta',
  story: 'Hikâye',
  essay: 'Görüş yazısı',
  article: 'Makale',
  review: 'Eleştiri',
  report: 'Rapor',
  letter: 'Mektup',
  blog: 'Blog yazısı',
};

export default function WritingSession() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ id: string; mode?: string; week?: string; day?: string }>();
  const mode = params.mode ?? 'core';
  const task = findWritingTask(params.id);
  const week = Number(params.week ?? task?.week ?? 0);
  const day = Number(params.day ?? 0);
  const timer = useStudyTimer(mode === 'core' ? 'core-writing' : mode === 'extra' ? 'extra-writing' : 'practice-writing', week || undefined, day || undefined);
  const dayOut = mode === 'core' ? getWeek(week)?.days[day - 1]?.output : undefined;
  const lesson = dayOut?.type === 'writing' ? dayOut.lesson : undefined;
  const [lessonOpen, setLessonOpen] = useState(!!lesson);
  const [text, setText] = useState('');
  const [stage, setStage] = useState<'write' | 'check' | 'done'>('write');
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [savedId, setSavedId] = useState<number | null>(null);
  const [ai, setAi] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState<string | null>(null);
  const [keyOk, setKeyOk] = useState(false);
  const [showModel, setShowModel] = useState(false);

  useEffect(() => {
    void hasApiKey().then(setKeyOk);
  }, []);

  const n = wordCount(text);
  const stats = useMemo(() => analyzeWriting(text), [text]);

  if (!task)
    return (
      <SessionShell title="Görev bulunamadı" onActivity={timer.tick} confirmClose={false}>
        <View />
      </SessionShell>
    );

  const level = weekInfo(task.week)?.band ?? 'B1';
  const inRange = n >= task.minWords && n <= task.maxWords;
  const countColor = n === 0 ? c.textMuted : inRange ? c.success : n < task.minWords ? c.warning : c.danger;

  const submit = async () => {
    const id = await saveWriting(task.id, text, n, checks);
    setSavedId(id);
    await timer.finish();
    if (mode === 'core') await finishBlock({ week, day }, 'output');
    if (mode === 'extra') await logExtra('writing', week, task.id);
    await markSeen(task.id);
    setStage('done');
    setShowModel(true);
  };

  const askAi = async () => {
    setAiBusy(true);
    setAiErr(null);
    try {
      const fb = await writingFeedback(task, level, text);
      setAi(fb);
      if (savedId) await updateWritingAi(savedId, fb);
    } catch (e) {
      setAiErr(e instanceof Error ? e.message : 'Hata');
    } finally {
      setAiBusy(false);
    }
  };

  const Hints = (
    <Card style={{ gap: space.sm }}>
      <Text v="label" muted>
        Otomatik ipuçları
      </Text>
      <Row style={{ flexWrap: 'wrap' }}>
        <Chip small icon="text" label={`${n} kelime`} />
        <Chip small icon="git-branch-outline" label={`${stats.connectors.length} farklı bağlaç`} />
        <Chip small icon="color-palette-outline" label={`Çeşitlilik %${Math.round(stats.variety * 100)}`} />
        <Chip small icon="reorder-three-outline" label={`${stats.sentences} cümle`} />
      </Row>
      {stats.connectors.length > 0 && (
        <Text v="small" muted>
          Kullandığın bağlaçlar: {stats.connectors.join(', ')}
        </Text>
      )}
      {stats.repeated.length > 0 && (
        <Text v="small" color={c.warning}>
          Sık tekrar edilen kelimeler: {stats.repeated.join(', ')} — eş anlamlı bir kelime deneyebilirsin.
        </Text>
      )}
      {stats.avgSentence > 25 && <Text v="small" color={c.warning}>Cümlelerin çok uzun; bazılarını bölmeyi dene.</Text>}
    </Card>
  );

  if (lesson && lessonOpen)
    return (
      <SessionShell title={lesson.title} subtitle={`Ders · Hafta ${week} · Gün ${day}`} onActivity={timer.tick}>
        <LessonView lesson={lesson} onActivity={timer.tick} finishLabel="Yazma görevine geç" onFinish={() => setLessonOpen(false)} />
      </SessionShell>
    );

  return (
    <SessionShell
      title={task.title}
      subtitle={`Yazma · ${KIND_TR[task.kind] ?? task.kind}${mode === 'core' ? ` · Hafta ${week} · Gün ${day}` : ''}`}
      onActivity={timer.tick}
      confirmClose={stage !== 'done'}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <Card tone="primary" style={{ gap: space.sm }}>
          <Row>
            <Pill label={KIND_TR[task.kind] ?? task.kind} fg={c.primary} bg={c.bg} />
            <Pill label={`${task.minWords}–${task.maxWords} kelime`} fg={c.primary} bg={c.bg} />
          </Row>
          <Text v="bodyStrong">{task.task}</Text>
          <Text v="small" muted>
            {task.tr}
          </Text>
        </Card>

        {stage === 'write' && (
          <>
            <Field
              value={text}
              onChangeText={(t) => {
                setText(t);
                timer.tick();
              }}
              multiline
              placeholder="Buraya İngilizce yaz…"
              autoCapitalize="sentences"
              style={{ minHeight: 220 }}
            />
            <Row style={{ justifyContent: 'space-between' }}>
              <Text v="smallStrong" color={countColor}>
                {n} / {task.minWords}–{task.maxWords} kelime
              </Text>
              {n > 0 && !inRange && (
                <Text v="caption" color={countColor}>
                  {n < task.minWords ? `${task.minWords - n} kelime daha` : `${n - task.maxWords} kelime fazla`}
                </Text>
              )}
            </Row>
            {n >= 10 && Hints}
            <Button title="Kontrol listesine geç" icon="checkbox-outline" disabled={n < Math.min(20, task.minWords)} onPress={() => setStage('check')} />
          </>
        )}

        {stage === 'check' && (
          <Animated.View entering={FadeInDown} style={{ gap: space.md }}>
            {Hints}
            <Text v="h3">Öz değerlendirme</Text>
            <Text v="small" muted>
              Metnini tekrar oku ve yaptıklarını işaretle. Eksik olanları düzeltmek için geri dönebilirsin.
            </Text>
            {task.checklist.map((item) => {
              const on = !!checks[item];
              return (
                <Pressable
                  key={item}
                  onPress={() => setChecks({ ...checks, [item]: !on })}
                  style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.md, borderRadius: radius.md, backgroundColor: on ? c.successSoft : c.surface }}>
                  <Icon name={on ? 'checkbox' : 'square-outline'} color={on ? c.success : c.textMuted} />
                  <Text v="body" style={{ flex: 1 }}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
            <Row gap={space.sm}>
              <Button title="Düzenle" kind="secondary" icon="create-outline" onPress={() => setStage('write')} style={{ flex: 1 }} />
              <Button title="Teslim et" icon="send" onPress={() => void submit()} style={{ flex: 1 }} />
            </Row>
          </Animated.View>
        )}

        {stage === 'done' && (
          <Animated.View entering={FadeInDown} style={{ gap: space.lg }}>
            <Card style={{ gap: space.sm }}>
              <Text v="label" muted>
                Senin metnin ({n} kelime)
              </Text>
              <Text v="body">{text}</Text>
              <Text v="caption" muted>
                Öz değerlendirme: {Object.values(checks).filter(Boolean).length}/{task.checklist.length} madde
              </Text>
            </Card>

            <Card tone="outline" style={{ gap: space.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text v="h3">Örnek model cevap</Text>
                <Pressable onPress={() => setShowModel(!showModel)}>
                  <Text v="smallStrong" color={c.primary}>
                    {showModel ? 'Gizle' : 'Göster'}
                  </Text>
                </Pressable>
              </Row>
              {showModel && (
                <>
                  <Text v="body">{task.model}</Text>
                  <Text v="caption" muted>
                    Model cevabı kendi metninle karşılaştır: hangi bağlaçları ve kalıpları kullanmış? Beğendiğin bir ifadeyi Notlarım’a ekleyebilirsin.
                  </Text>
                </>
              )}
            </Card>

            <Card style={{ gap: space.md }}>
              <Row>
                <Icon name="sparkles" color={c.primary} />
                <Text v="h3">Yapay zekâ geri bildirimi</Text>
              </Row>
              {ai ? (
                <AiFeedbackView text={ai} />
              ) : keyOk ? (
                <>
                  <Text v="small" muted>
                    Metnin, kendi Claude API anahtarınla değerlendirilir (internet gerekir).
                  </Text>
                  <Button title="Geri bildirim al" icon="sparkles" loading={aiBusy} onPress={() => void askAi()} />
                </>
              ) : (
                <>
                  <Text v="small" muted>
                    İstersen Ayarlar’a kendi Claude API anahtarını girerek yazılarına ayrıntılı düzeltme ve geri bildirim alabilirsin. Bu tamamen isteğe bağlıdır.
                  </Text>
                  <Button title="Ayarlar’a git" kind="secondary" small onPress={() => router.push('/settings')} />
                </>
              )}
              {aiErr ? (
                <Text v="small" color={c.danger}>
                  {aiErr}
                </Text>
              ) : null}
            </Card>
            <Button title="Bitir" onPress={() => router.back()} />
          </Animated.View>
        )}
      </ScrollView>
    </SessionShell>
  );
}
