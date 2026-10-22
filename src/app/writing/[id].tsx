import { Stack, useLocalSearchParams } from 'expo-router';

import { AiFeedbackView } from '@/components/AiFeedbackView';
import { Card, Loading, Screen, Text } from '@/components/ui';
import { writings } from '@/db/repo';
import { useQuery } from '@/db/store';
import { formatTrDate } from '@/lib/dates';
import { findWritingTask } from '@/services/content';
import { space } from '@/theme/tokens';

export default function WritingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useQuery(async () => (await writings()).find((w) => String(w.id) === id) ?? null, [id]);
  if (data === undefined) return <Loading />;
  if (!data)
    return (
      <Screen>
        <Text>Yazı bulunamadı.</Text>
      </Screen>
    );
  const task = findWritingTask(data.taskId);
  return (
    <Screen>
      <Stack.Screen options={{ title: task?.title ?? 'Yazı' }} />
      <Text v="caption" muted>
        {formatTrDate(data.date)} · {data.words} kelime
      </Text>
      {task ? (
        <Text v="small" muted style={{ marginVertical: space.sm }}>
          {task.task}
        </Text>
      ) : null}
      <Card style={{ marginTop: space.md }}>
        <Text>{data.text}</Text>
      </Card>
      {data.ai ? (
        <Card tone="outline" style={{ marginTop: space.lg }}>
          <AiFeedbackView text={data.ai} />
        </Card>
      ) : null}
      {task ? (
        <Card tone="primary" style={{ marginTop: space.lg, gap: space.sm }}>
          <Text v="h3">Model cevap</Text>
          <Text>{task.model}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}
