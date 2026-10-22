import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Chip, EmptyState, Icon, ListItem, Loading, Screen, Text } from '@/components/ui';
import { getHistory, seenItems } from '@/db/repo';
import { useQuery } from '@/db/store';
import { currentDay } from '@/lib/program';
import { passagesOfWeek, unlockedWeeks } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function ReadingList() {
  const { c } = useTheme();
  const [mode, setMode] = useState<'all' | 'reading' | 'listening'>('all');
  const { data } = useQuery(async () => {
    const [h, seen] = await Promise.all([getHistory(), seenItems()]);
    return { week: currentDay(h)?.week ?? null, seen };
  });
  if (!data) return <Loading />;
  const weeks = unlockedWeeks(data.week).reverse();
  const items = weeks.flatMap((w) => passagesOfWeek(w)).filter((p) => mode === 'all' || p.passage.mode === mode);
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Okuma / Dinleme' }} />
      <ScrollView horizontal contentContainerStyle={{ gap: space.sm, marginBottom: space.md }} showsHorizontalScrollIndicator={false}>
        <Chip label="Tümü" selected={mode === 'all'} onPress={() => setMode('all')} />
        <Chip label="Okuma" icon="book-outline" selected={mode === 'reading'} onPress={() => setMode('reading')} />
        <Chip label="Dinleme" icon="headset-outline" selected={mode === 'listening'} onPress={() => setMode('listening')} />
      </ScrollView>
      {!items.length && <EmptyState icon="book-outline" title="Henüz metin yok" />}
      {items.map((p) => {
        const seen = data.seen.has(p.passage.id);
        return (
          <ListItem
            key={p.passage.id}
            icon={p.passage.mode === 'reading' ? 'book' : 'headset'}
            iconColor="#FFFFFF"
            iconBg={p.passage.mode === 'reading' ? c.b2 : c.a2}
            title={p.passage.title}
            subtitle={`Hafta ${p.week}${p.day ? ` · Gün ${p.day}` : ' · ek metin'} · ${p.passage.questions.length} soru`}
            right={seen ? <Icon name="checkmark-circle" size={18} color={c.success} /> : <View />}
            onPress={() => router.push({ pathname: '/session/passage', params: { id: p.passage.id, mode: 'practice', week: String(p.week) } })}
          />
        );
      })}
      <Text v="caption" muted style={{ marginTop: space.lg }}>
        Ek metinler “Ekstra Okuma/Dinleme” bloğunda sırayla açılır; buradan istediğini tekrar çalışabilirsin.
      </Text>
    </Screen>
  );
}
