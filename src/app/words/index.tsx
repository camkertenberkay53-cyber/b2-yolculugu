// Kelimeler: learned words with search, level/theme filters and review shortcuts.
import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';

import { LevelPill } from '@/components/WordCard';
import { Button, Chip, EmptyState, Field, Loading, Row, Text } from '@/components/ui';
import { allCards, getHistory } from '@/db/repo';
import { useQuery } from '@/db/store';
import { today } from '@/lib/dates';
import { currentDay } from '@/lib/program';
import { isDue, strength, type SrsCard } from '@/lib/sm2';
import { allWords, curriculum, POS_TR } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Status = 'learned' | 'all' | 'weak' | 'due';

export default function WordsScreen() {
  const { c } = useTheme();
  const { data } = useQuery(async () => {
    const [cards, h] = await Promise.all([allCards(), getHistory()]);
    return { cards: new Map(cards.map((x) => [x.wordId, x])), week: currentDay(h)?.week ?? 26 };
  });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status>('learned');
  const [level, setLevel] = useState<string | null>(null);
  const [week, setWeek] = useState<number | null>(null);

  const list = useMemo(() => {
    if (!data) return [];
    const t = today();
    const query = q.trim().toLowerCase();
    return allWords.filter((w) => {
      const card: SrsCard | undefined = data.cards.get(w.id);
      if (w.week > data.week) return false;
      if (status === 'learned' && !card) return false;
      if (status === 'weak' && !(card && (card.lapses > 0 || card.ef < 2.2))) return false;
      if (status === 'due' && !(card && isDue(card, t))) return false;
      if (level && !(level === 'A2' ? w.level === 'A1' || w.level === 'A2' : w.level === level)) return false;
      if (week && w.week !== week) return false;
      if (query && !w.en.toLowerCase().includes(query) && !w.tr.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [data, q, status, level, week]);

  if (!data) return <Loading />;
  const weakIds = list.filter((w) => data.cards.has(w.id)).slice(0, 40).map((w) => w.id);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: 'Kelimeler' }} />
      <FlatList
        data={list}
        keyExtractor={(w) => w.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.lg, paddingBottom: 80 }}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.md }}>
            <Field value={q} onChangeText={setQ} placeholder="Ara: İngilizce ya da Türkçe" autoCapitalize="none" autoCorrect={false} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              {(
                [
                  ['learned', 'Öğrendiklerim'],
                  ['due', 'Tekrarı gelen'],
                  ['weak', 'Zayıf'],
                  ['all', 'Tüm haftalar'],
                ] as [Status, string][]
              ).map(([k, l]) => (
                <Chip key={k} label={l} selected={status === k} onPress={() => setStatus(k)} />
              ))}
              <View style={{ width: 1, backgroundColor: c.border }} />
              {['A2', 'B1', 'B2'].map((l) => (
                <Chip key={l} label={l} selected={level === l} onPress={() => setLevel(level === l ? null : l)} />
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              <Chip label="Tüm temalar" selected={week === null} onPress={() => setWeek(null)} />
              {curriculum
                .filter((w) => w.week <= data.week)
                .map((w) => (
                  <Chip key={w.week} label={`H${w.week} · ${w.theme.split(',')[0]}`} selected={week === w.week} onPress={() => setWeek(week === w.week ? null : w.week)} />
                ))}
            </ScrollView>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text v="caption" muted>
                {list.length} kelime
              </Text>
              {weakIds.length > 0 && (status === 'weak' || status === 'due' || week !== null) ? (
                <Button
                  title="Bunları çalış"
                  small
                  full={false}
                  icon="flash"
                  onPress={() => router.push({ pathname: '/session/vocab', params: { mode: 'practice', ids: weakIds.join(',') } })}
                />
              ) : null}
            </Row>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="albums-outline" title="Kelime yok" text={status === 'learned' ? 'Günlük kelime bloklarını tamamladıkça kelimelerin burada birikecek.' : 'Filtreleri değiştirip tekrar dene.'} />
        }
        renderItem={({ item: w }) => {
          const card = data.cards.get(w.id);
          const s = card ? strength(card) : 0;
          return (
            <Pressable onPress={() => router.push({ pathname: '/words/[id]', params: { id: w.id } })} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
              <Row style={{ paddingVertical: space.md, borderBottomWidth: 1, borderColor: c.border }} gap={space.md}>
                <View style={{ flex: 1 }}>
                  <Row>
                    <Text v="bodyStrong">{w.en}</Text>
                    <Text v="caption" muted>
                      {POS_TR[w.pos]}
                    </Text>
                  </Row>
                  <Text v="small" muted numberOfLines={1}>
                    {w.tr}
                  </Text>
                </View>
                <LevelPill level={w.level} />
                <View style={{ width: 36, height: 6, borderRadius: 3, backgroundColor: c.surfaceAlt, overflow: 'hidden' }}>
                  <View style={{ width: `${Math.max(card ? 8 : 0, s * 100)}%`, height: 6, backgroundColor: s > 0.6 ? c.success : s > 0.2 ? c.warning : c.danger }} />
                </View>
              </Row>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
