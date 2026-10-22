import { router, Stack, useLocalSearchParams } from 'expo-router';

import { Button, ListItem, Pill, Screen, SectionTitle, Text } from '@/components/ui';
import { notesFor, readProgress } from '@/db/repo';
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
  const { data } = useQuery(async () => ({ notes: await notesFor('grammar', topic), read: await readProgress() }), [topic]);
  if (!part)
    return (
      <Screen>
        <Text>Konu bulunamadı.</Text>
      </Screen>
    );
  const n = exercisesForTopic(topic).length;
  const read = data?.read[topic] ?? -1;
  const openAt = (s?: string) => router.push({ pathname: '/lesson/[id]', params: s ? { id: topic, s } : { id: topic } });
  return (
    <Screen>
      <Stack.Screen options={{ title: `Hafta ${week} · Bölüm ${partNo}` }} />
      <Pill label={getWeek(week)!.grammarTitle} fg={c.primary} bg={c.primarySoft} />
      <Text v="h1" style={{ marginVertical: space.md }}>
        {part.title}
      </Text>
      <Button title={read >= 0 ? 'Konu anlatımına devam et' : 'Konu anlatımını oku'} icon="book" onPress={() => openAt(read >= 0 ? part.lesson.sections[Math.min(read, part.lesson.sections.length - 1)].id : undefined)} />
      <Button
        title={`Alıştırma yap (${Math.min(12, n)} soru)`}
        icon="barbell"
        kind="secondary"
        style={{ marginTop: space.sm }}
        onPress={() => router.push({ pathname: '/session/grammar', params: { mode: 'topic', topic } })}
      />
      <SectionTitle title="Bölümler" />
      {part.lesson.sections.map((s, i) => (
        <ListItem key={s.id} icon={i <= read ? 'checkmark-circle' : 'ellipse-outline'} iconColor={i <= read ? c.success : c.textMuted} title={`${i + 1}. ${s.title}`} onPress={() => openAt(s.id)} />
      ))}
      <SectionTitle title="Notlarım" action="Not ekle" onAction={() => router.push({ pathname: '/notes/edit', params: { linkKind: 'grammar', linkId: topic, title: part.title } })} />
      {data?.notes.length ? (
        data.notes.map((x) => <ListItem key={x.id} title={x.title} subtitle={x.body} icon="document-text-outline" onPress={() => router.push({ pathname: '/notes/edit', params: { id: String(x.id) } })} />)
      ) : (
        <Text v="small" muted>
          Bu konuya bağlı not yok. Dersin son ekranındaki özet kartını tek dokunuşla buraya kaydedebilirsin.
        </Text>
      )}
    </Screen>
  );
}
