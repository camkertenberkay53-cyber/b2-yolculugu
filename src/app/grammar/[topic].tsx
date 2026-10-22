import { router, Stack, useLocalSearchParams } from 'expo-router';

import { RichText } from '@/components/RichText';
import { Button, ListItem, Pill, Screen, SectionTitle, Text } from '@/components/ui';
import { notesFor } from '@/db/repo';
import { useQuery } from '@/db/store';
import { exercisesForTopic, getWeek } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function GrammarTopic() {
  const { c } = useTheme();
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const week = Number(topic.slice(1, 3));
  const partNo = Number(topic.split('.')[1] ?? 1);
  const part = getWeek(week)?.days[partNo - 1]?.grammar.part;
  const { data: notes } = useQuery(() => notesFor('grammar', topic), [topic]);
  if (!part)
    return (
      <Screen>
        <Text>Konu bulunamadı.</Text>
      </Screen>
    );
  const n = exercisesForTopic(topic).length;
  return (
    <Screen>
      <Stack.Screen options={{ title: `Hafta ${week} · Bölüm ${partNo}` }} />
      <Pill label={getWeek(week)!.grammarTitle} fg={c.primary} bg={c.primarySoft} />
      <Text v="h1" style={{ marginVertical: space.md }}>
        {part.title}
      </Text>
      <RichText source={part.body} />
      <Button
        title={`Alıştırma yap (${Math.min(12, n)} soru)`}
        icon="barbell"
        style={{ marginTop: space.xl }}
        onPress={() => router.push({ pathname: '/session/grammar', params: { mode: 'topic', topic } })}
      />
      <SectionTitle title="Notlarım" action="Not ekle" onAction={() => router.push({ pathname: '/notes/edit', params: { linkKind: 'grammar', linkId: topic, title: part.title } })} />
      {notes?.length ? (
        notes.map((x) => <ListItem key={x.id} title={x.title} subtitle={x.body} icon="document-text-outline" onPress={() => router.push({ pathname: '/notes/edit', params: { id: String(x.id) } })} />)
      ) : (
        <Text v="small" muted>
          Bu konuya bağlı not yok.
        </Text>
      )}
    </Screen>
  );
}
