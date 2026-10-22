// Week detail (from the map) and the weekly success summary (after the weekly test).
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Button, Card, Icon, Loading, Pill, Row, Screen, SectionTitle, Stat, Text } from '@/components/ui';
import { examResults, secondsForWeek, getHistory, topicStats } from '@/db/repo';
import { useQuery } from '@/db/store';
import { completedSet, dayKey, lockState, weekProgress } from '@/lib/program';
import { getWeek, weekInfo, wordsOfDay } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { bandColor, space } from '@/theme/tokens';
import { today } from '@/lib/dates';

export default function WeekScreen() {
  const { c } = useTheme();
  const { week: ws, summary } = useLocalSearchParams<{ week: string; summary?: string }>();
  const week = Number(ws);
  const info = weekInfo(week);
  const content = getWeek(week);
  const { data } = useQuery(async () => {
    const [h, secs, stats, exams] = await Promise.all([getHistory(), secondsForWeek(week), topicStats(), examResults(`week-${String(week).padStart(2, '0')}`)]);
    return { h, secs, stats, exam: exams[0] ?? null };
  }, [week]);
  if (!info) return <Loading />;
  if (!data) return <Loading />;
  const col = bandColor(c, info.band);
  const done = completedSet(data.h);
  const prog = weekProgress(data.h, week);
  const wk = `g${String(week).padStart(2, '0')}`;
  const gStats = data.stats.filter((s) => s.topic === wk || s.topic.startsWith(`${wk}.`));
  const gCorrect = gStats.reduce((a, s) => a + s.correct, 0);
  const gTotal = gStats.reduce((a, s) => a + s.total, 0);
  const vStats = data.stats.find((s) => s.topic === `v${String(week).padStart(2, '0')}`);
  const words = Array.from({ length: 6 }, (_, i) => wordsOfDay(week, i + 1).length).reduce((a, b) => a + b, 0);
  const isSummary = summary === '1';

  return (
    <Screen>
      <Stack.Screen options={{ title: isSummary ? 'Haftalık başarı' : `Hafta ${week}` }} />
      {isSummary && (
        <View style={{ alignItems: 'center', gap: space.sm, marginBottom: space.lg }}>
          <Animated.View entering={ZoomIn.springify()}>
            <Text v="display" style={{ fontSize: 64, lineHeight: 72 }}>
              🏅
            </Text>
          </Animated.View>
          <Text v="h1" center>
            Hafta {week} tamam!
          </Text>
          <Text muted center>
            {info.grammar} · {info.theme}
          </Text>
        </View>
      )}
      <Card style={{ backgroundColor: col.soft, gap: space.sm }}>
        <Row>
          <Pill label={info.band} fg="#FFFFFF" bg={col.fg} />
          <Text v="smallStrong" color={col.fg}>
            {info.stage}
          </Text>
        </Row>
        {!isSummary && (
          <>
            <Text v="h2">{info.grammar}</Text>
            <Text v="small" muted>
              {info.theme} — {info.subthemes}
            </Text>
          </>
        )}
        <Row style={{ marginTop: space.sm }}>
          <Stat value={`%${Math.round(prog * 100)}`} label="tamamlandı" />
          <Stat value={`${Math.round(data.secs / 60)} dk`} label="çalışma" />
          <Stat value={`${words}`} label="kelime" />
          {data.exam ? <Stat value={`%${Math.round(data.exam.score)}`} label="test" /> : null}
        </Row>
      </Card>

      {isSummary && (
        <Card style={{ marginTop: space.md, gap: space.sm }}>
          <Text v="h3">Bu haftanın özeti</Text>
          <Text v="small">• Gramer doğruluğu: {gTotal ? `%${Math.round((gCorrect / gTotal) * 100)} (${gTotal} soru)` : '—'}</Text>
          <Text v="small">• Kelime alıştırmaları: {vStats?.total ? `%${Math.round((vStats.correct / vStats.total) * 100)}` : '—'}</Text>
          <Text v="small">• Aktif çalışma: {Math.round(data.secs / 60)} dakika</Text>
          <Text v="small" muted style={{ marginTop: space.sm }}>
            Sıradaki hafta önceki konuları da tekrar ettirecek. Zayıf hissettiğin konular için “Zayıf Konu Takviyesi” bloğunu kullan.
          </Text>
        </Card>
      )}

      <SectionTitle title="Günler" />
      {Array.from({ length: 7 }, (_, i) => i + 1).map((d) => {
        const key = dayKey({ week, day: d });
        const isDone = done.has(key);
        const lock = lockState(data.h, { week, day: d }, today());
        const day = content?.days[d - 1];
        const title = d === 7 ? (info.exam ? `${info.exam} seviye sınavı` : 'Tekrar & haftalık test') : (day?.grammar.part.title ?? info.parts[d - 1]);
        const sub =
          d === 7 ? 'Tekrar turu + test' : day ? `${day.passage.mode === 'reading' ? 'Okuma' : 'Dinleme'}: ${day.passage.title} · ${day.output.type === 'writing' ? 'Yazma' : 'Konuşma'}` : '';
        return (
          <Row key={d} style={{ paddingVertical: space.sm }} gap={space.md}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: isDone ? col.fg : lock.kind === 'open' ? col.soft : c.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {isDone ? <Icon name="checkmark" size={18} color="#FFFFFF" /> : <Text v="smallStrong" color={lock.kind === 'open' ? col.fg : c.textFaint}>{d}</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text v="bodyStrong" numberOfLines={1}>
                {title}
              </Text>
              {sub ? (
                <Text v="caption" muted numberOfLines={1}>
                  {sub}
                </Text>
              ) : null}
            </View>
          </Row>
        );
      })}

      {!isSummary && content && (
        <Button
          title="Bu haftanın gramer konuları"
          kind="secondary"
          icon="construct"
          style={{ marginTop: space.lg }}
          onPress={() => router.push({ pathname: '/grammar/[topic]', params: { topic: `g${String(week).padStart(2, '0')}.1` } })}
        />
      )}
      {isSummary && <Button title="Bugün’e dön" style={{ marginTop: space.xl }} onPress={() => router.dismissTo('/')} />}
    </Screen>
  );
}
