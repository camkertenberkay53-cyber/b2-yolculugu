import { router, Stack, useLocalSearchParams } from 'expo-router';

import { WordDetails } from '@/components/WordCard';
import { Button, Card, ListItem, Row, Screen, SectionTitle, Text } from '@/components/ui';
import { getCards, notesFor } from '@/db/repo';
import { useQuery } from '@/db/store';
import { formatTrDate } from '@/lib/dates';
import { word } from '@/services/content';
import { space } from '@/theme/tokens';

export default function WordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const w = word(id);
  const { data } = useQuery(async () => ({ card: (await getCards([id])).get(id) ?? null, notes: await notesFor('word', id) }), [id]);
  if (!w)
    return (
      <Screen>
        <Text>Kelime bulunamadı.</Text>
      </Screen>
    );
  return (
    <Screen>
      <Stack.Screen options={{ title: w.en }} />
      <WordDetails word={w} />
      <Card style={{ marginTop: space.xl, gap: 6 }}>
        <Text v="label" muted>
          Aralıklı tekrar
        </Text>
        {data?.card ? (
          <>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text v="small">Sonraki tekrar</Text>
              <Text v="smallStrong">{formatTrDate(data.card.due)}</Text>
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text v="small">Aralık</Text>
              <Text v="smallStrong">{data.card.interval} gün</Text>
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text v="small">Unutma sayısı</Text>
              <Text v="smallStrong">{data.card.lapses}</Text>
            </Row>
          </>
        ) : (
          <Text v="small" muted>
            Bu kelime Hafta {w.week}, Gün {w.day}’de öğretilecek.
          </Text>
        )}
        <Text v="caption" muted>
          Hafta {w.week} · Gün {w.day}
        </Text>
      </Card>
      <SectionTitle title="Notlarım" action="Not ekle" onAction={() => router.push({ pathname: '/notes/edit', params: { linkKind: 'word', linkId: w.id, title: w.en } })} />
      {data?.notes.length ? (
        data.notes.map((n) => <ListItem key={n.id} title={n.title} subtitle={n.body} icon="document-text-outline" onPress={() => router.push({ pathname: '/notes/edit', params: { id: String(n.id) } })} />)
      ) : (
        <Text v="small" muted>
          Bu kelimeye bağlı not yok.
        </Text>
      )}
      <Button
        title="Bu kelimeyi çalış"
        kind="secondary"
        icon="flash"
        style={{ marginTop: space.xl }}
        onPress={() => router.push({ pathname: '/session/vocab', params: { mode: 'practice', ids: w.id } })}
      />
    </Screen>
  );
}
