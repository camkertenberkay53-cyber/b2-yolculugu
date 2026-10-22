import { router, Stack } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Card, Icon, Loading, Pill, Row, Screen, Text } from '@/components/ui';
import { getHistory, topicStats } from '@/db/repo';
import { useQuery } from '@/db/store';
import { currentDay } from '@/lib/program';
import { rollUp } from '@/lib/weak';
import { curriculum, grammarParts, unlockedWeeks } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { bandColor, space } from '@/theme/tokens';

export default function GrammarList() {
  const { c } = useTheme();
  const { data } = useQuery(async () => {
    const [h, stats] = await Promise.all([getHistory(), topicStats()]);
    return { week: currentDay(h)?.week ?? null, stats: new Map(rollUp(stats).map((s) => [s.topic, s])) };
  });
  if (!data) return <Loading />;
  const weeks = unlockedWeeks(data.week).reverse();
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Gramer' }} />
      <Text v="small" muted style={{ marginBottom: space.lg }}>
        Ulaştığın haftaların tüm gramer konuları. Bir bölüme dokunup anlatımı tekrar okuyabilir ve alıştırma yapabilirsin.
      </Text>
      {weeks.map((w) => {
        const info = curriculum[w - 1];
        const col = bandColor(c, info.band);
        const st = data.stats.get(`g${String(w).padStart(2, '0')}`);
        return (
          <Card key={w} style={{ marginBottom: space.md, gap: space.sm }}>
            <Row>
              <Pill label={`H${w}`} fg="#FFFFFF" bg={col.fg} />
              <Text v="h3" style={{ flex: 1 }}>
                {info.grammar}
              </Text>
              {st && st.total >= 4 ? (
                <Text v="smallStrong" color={st.correct / st.total >= 0.7 ? c.success : c.warning}>
                  %{Math.round((st.correct / st.total) * 100)}
                </Text>
              ) : null}
            </Row>
            {grammarParts(w).map((p) => {
              const ps = data.stats.get(p.id);
              return (
                <Pressable key={p.id} onPress={() => router.push({ pathname: '/grammar/[topic]', params: { topic: p.id } })}>
                  <Row style={{ paddingVertical: 6 }}>
                    <View style={{ width: 22 }}>
                      <Text v="caption" muted>
                        {p.part}.
                      </Text>
                    </View>
                    <Text v="small" style={{ flex: 1 }}>
                      {p.title}
                    </Text>
                    {ps && ps.total >= 3 ? (
                      <Text v="caption" color={ps.correct / ps.total >= 0.7 ? c.success : c.warning}>
                        %{Math.round((ps.correct / ps.total) * 100)}
                      </Text>
                    ) : null}
                    <Icon name="chevron-forward" size={16} color={c.textFaint} />
                  </Row>
                </Pressable>
              );
            })}
          </Card>
        );
      })}
    </Screen>
  );
}
