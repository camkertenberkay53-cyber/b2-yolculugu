import { router, Stack } from 'expo-router';

import { Icon, ListItem, Loading, Screen, Text } from '@/components/ui';
import { getHistory, speakingHistory } from '@/db/repo';
import { useQuery } from '@/db/store';
import { currentDay } from '@/lib/program';
import { speakingTasksOfWeek, unlockedWeeks } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const KIND: Record<string, string> = { repeat: 'Telaffuz', answer: 'Soru-cevap', describe: 'Anlatma', opinion: 'Görüş' };

export default function SpeakingList() {
  const { c } = useTheme();
  const { data } = useQuery(async () => {
    const [h, hist] = await Promise.all([getHistory(), speakingHistory()]);
    const best = new Map<string, number>();
    for (const x of hist) best.set(x.taskId, Math.max(best.get(x.taskId) ?? 0, x.score ?? 0));
    return { week: currentDay(h)?.week ?? null, best };
  });
  if (!data) return <Loading />;
  const tasks = unlockedWeeks(data.week)
    .reverse()
    .flatMap((w) => speakingTasksOfWeek(w).map((t) => ({ ...t, week: w })));
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Konuşma' }} />
      <Text v="small" muted style={{ marginBottom: space.md }}>
        Telaffuz kontrolü için cihazın konuşma tanıma hizmeti kullanılır. Aynı görevi tekrar yapmak akıcılığını artırır.
      </Text>
      {tasks.map((t) => {
        const b = data.best.get(t.task.id);
        return (
          <ListItem
            key={t.task.id}
            icon="mic"
            iconColor="#FFFFFF"
            iconBg={c.flame}
            title={t.task.title}
            subtitle={`Hafta ${t.week} · ${KIND[t.task.kind]}${t.day ? ` · Gün ${t.day}` : ''}`}
            right={b !== undefined ? <Text v="smallStrong" color={b >= 80 ? c.success : c.warning}>%{b}</Text> : <Icon name="ellipse-outline" size={14} color={c.textFaint} />}
            onPress={() => router.push({ pathname: '/session/speaking', params: { id: t.task.id, mode: 'practice', week: String(t.week) } })}
          />
        );
      })}
    </Screen>
  );
}
