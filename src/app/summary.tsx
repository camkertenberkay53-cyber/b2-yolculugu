// "Gün sonu özeti": what the learner did on a program day — new words, the grammar
// summary card, the skill lessons, scores and time; tomorrow's preview.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { RichText } from '@/components/RichText';
import { SpeakButton } from '@/components/SpeakButton';
import { Button, Card, Icon, ListItem, Loading, Row, Screen, SectionTitle, Stat, Text } from '@/components/ui';
import { recentAttempts, sessionsForDay } from '@/db/repo';
import { useQuery } from '@/db/store';
import { getWeek, weekInfo, wordsOfDay } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function DaySummary() {
  const { c } = useTheme();
  const p = useLocalSearchParams<{ week: string; day: string }>();
  const week = Number(p.week);
  const day = Number(p.day);
  const d = getWeek(week)?.days[day - 1];
  const { data } = useQuery(async () => {
    const [secs, att] = await Promise.all([sessionsForDay(week, day), recentAttempts(week, day)]);
    return { secs, att };
  }, [week, day]);
  if (!d || !data) return <Loading />;
  const words = wordsOfDay(week, day);
  const summary = d.grammar.part.lesson.sections.find((s) => s.kind === 'summary');
  const pct = data.att.total ? Math.round((data.att.correct / data.att.total) * 100) : null;
  const next = day < 6 ? getWeek(week)?.days[day] : null;
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Gün sonu özeti' }} />
      <Text v="label" color={c.primary}>
        Hafta {week} · Gün {day} tamamlandı
      </Text>
      <Text v="h1" style={{ marginTop: 4 }}>
        Bugün neler öğrendin? 🎉
      </Text>
      <Card style={{ marginTop: space.lg }}>
        <Row style={{ justifyContent: 'space-around' }}>
          <Stat value={String(words.length)} label="yeni kelime" />
          <Stat value={`${Math.round(data.secs / 60)} dk`} label="çalışma" />
          <Stat value={pct === null ? '—' : `%${pct}`} label="doğru cevap" color={pct !== null && pct >= 70 ? c.success : undefined} />
        </Row>
      </Card>

      <SectionTitle title="Gramer özeti" action="Derse dön" onAction={() => router.push({ pathname: '/lesson/[id]', params: { id: d.grammar.part.id } })} />
      <View style={{ backgroundColor: c.primarySoft, borderRadius: radius.xl, padding: space.lg }}>
        <Text v="h3" style={{ marginBottom: space.sm }}>
          {d.grammar.part.title}
        </Text>
        {summary ? <RichText source={summary.body} /> : null}
      </View>

      <SectionTitle title="Bugünün kelimeleri" action="Tümü" onAction={() => router.push('/words')} />
      <Card padded={false} style={{ paddingHorizontal: space.lg }}>
        {words.map((w) => (
          <ListItem key={w.id} title={w.en} subtitle={w.tr} right={<SpeakButton text={w.en} size={16} />} onPress={() => router.push({ pathname: '/words/[id]', params: { id: w.id } })} chevron={false} />
        ))}
      </Card>

      <SectionTitle title="Beceri dersleri" />
      <ListItem icon="glasses" title={d.strategy.title} subtitle={`${d.passage.mode === 'reading' ? 'Okuma' : 'Dinleme'}: ${d.passage.title}`} onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: d.strategy.id } })} />
      <ListItem
        icon={d.output.type === 'writing' ? 'create' : 'mic'}
        title={d.output.lesson.title}
        subtitle={`${d.output.type === 'writing' ? 'Yazma' : 'Konuşma'}: ${d.output.task.title}`}
        onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: d.output.lesson.id } })}
      />

      {next ? (
        <Card style={{ marginTop: space.xl, gap: 4 }}>
          <Row>
            <Icon name="sunny" color={c.gold} />
            <Text v="label" muted>
              Sırada: Gün {day + 1}
            </Text>
          </Row>
          <Text v="bodyStrong">{next.grammar.part.title}</Text>
          <Text v="small" muted>
            {next.context.title} · {next.passage.title}
          </Text>
        </Card>
      ) : (
        <Card style={{ marginTop: space.xl, gap: 4 }}>
          <Text v="bodyStrong">Sırada: 7. gün — {weekInfo(week).exam ? 'seviye sınavı' : 'tekrar ve haftalık test'}</Text>
        </Card>
      )}
      <Button title="Bugün ekranına dön" icon="home" style={{ marginTop: space.xl }} onPress={() => router.back()} />
    </Screen>
  );
}
