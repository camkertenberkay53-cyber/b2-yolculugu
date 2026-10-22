import { router, Stack } from 'expo-router';
import { useState } from 'react';

import { Card, EmptyState, ListItem, Loading, Screen, Segmented, Text } from '@/components/ui';
import { getHistory, writings } from '@/db/repo';
import { useQuery } from '@/db/store';
import { formatTrShort } from '@/lib/dates';
import { currentDay } from '@/lib/program';
import { findWritingTask, unlockedWeeks, writingTasksOfWeek } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function WritingList() {
  const { c } = useTheme();
  const [tab, setTab] = useState<'tasks' | 'history'>('tasks');
  const { data } = useQuery(async () => {
    const [h, ws] = await Promise.all([getHistory(), writings()]);
    return { week: currentDay(h)?.week ?? null, ws };
  });
  if (!data) return <Loading />;
  const done = new Set(data.ws.map((w) => w.taskId));
  const tasks = unlockedWeeks(data.week)
    .reverse()
    .flatMap((w) => writingTasksOfWeek(w).map((t) => ({ ...t, week: w })));
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Yazma' }} />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { label: 'Ödevler', value: 'tasks' },
          { label: `Yazılarım (${data.ws.length})`, value: 'history' },
        ]}
      />
      {tab === 'tasks' &&
        tasks.map((t) => (
          <ListItem
            key={t.task.id}
            icon={done.has(t.task.id) ? 'checkmark-circle' : 'create-outline'}
            iconColor={done.has(t.task.id) ? c.success : c.text}
            title={t.task.title}
            subtitle={`Hafta ${t.week}${t.day ? ` · Gün ${t.day}` : ' · atölye'} · ${t.task.minWords}–${t.task.maxWords} kelime`}
            onPress={() => router.push({ pathname: '/session/writing', params: { id: t.task.id, mode: 'practice', week: String(t.week) } })}
          />
        ))}
      {tab === 'history' && (
        <>
          {!data.ws.length && <EmptyState icon="create-outline" title="Henüz yazı yok" text="Yazma bloklarında teslim ettiğin yazılar burada saklanır." />}
          {data.ws.map((w) => (
            <Card key={w.id} style={{ marginTop: space.md, gap: 4 }} onPress={() => router.push({ pathname: '/writing/[id]', params: { id: String(w.id) } })}>
              <Text v="bodyStrong">{findWritingTask(w.taskId)?.title ?? w.taskId}</Text>
              <Text v="caption" muted>
                {formatTrShort(w.date)} · {w.words} kelime{w.ai ? ' · yapay zekâ geri bildirimi var' : ''}
              </Text>
              <Text v="small" numberOfLines={2}>
                {w.text}
              </Text>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
