import { router, Stack } from 'expo-router';

import { Button, Card, EmptyState, ListItem, Loading, Row, Screen, SectionTitle, Text } from '@/components/ui';
import { examResults, getHistory } from '@/db/repo';
import { useQuery } from '@/db/store';
import { formatTrShort } from '@/lib/dates';
import { completedSet, dayKey } from '@/lib/program';
import { examById, unlockedWeeks, weeklyExam } from '@/services/content';
import { SKILL_TR } from '@/services/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function ExamsScreen() {
  const { c } = useTheme();
  const { data } = useQuery(async () => ({ res: await examResults(), h: await getHistory() }));
  if (!data) return <Loading />;
  const done = completedSet(data.h);
  const retakeable = unlockedWeeks(26).filter((w) => done.has(dayKey({ week: w, day: 7 })) && weeklyExam(w));
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Sınavlar' }} />
      {!data.res.length && <EmptyState icon="school-outline" title="Henüz sınav yok" text="Her haftanın 7. günü haftalık test, 4., 16. ve 26. haftalarda seviye sınavı var." />}
      {data.res.map((e) => (
        <Card key={e.id} style={{ marginBottom: space.md, gap: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text v="bodyStrong" style={{ flex: 1 }}>
              {examById(e.examId)?.title ?? e.examId}
            </Text>
            <Text v="h3" color={e.score >= 70 ? c.success : c.warning}>
              %{Math.round(e.score)}
            </Text>
          </Row>
          <Text v="caption" muted>
            {formatTrShort(e.date)}
            {e.examId.startsWith('level') ? (e.passed ? ' · geçti' : ' · geçmedi') : ''}
          </Text>
          <Text v="small" muted>
            {Object.entries(e.skills)
              .map(([k, v]) => `${SKILL_TR[k as keyof typeof SKILL_TR]} %${v}`)
              .join(' · ')}
          </Text>
        </Card>
      ))}
      {retakeable.length > 0 && (
        <>
          <SectionTitle title="Haftalık testleri tekrar çöz" />
          {retakeable.map((w) => (
            <ListItem key={w} icon="refresh" title={`Hafta ${w} testi`} onPress={() => router.push({ pathname: '/exam/[id]', params: { id: `week-${String(w).padStart(2, '0')}` } })} />
          ))}
        </>
      )}
      <Button title="Seviye tespit sınavını tekrar çöz" kind="ghost" icon="speedometer-outline" onPress={() => router.push({ pathname: '/exam/[id]', params: { id: 'placement' } })} />
    </Screen>
  );
}
