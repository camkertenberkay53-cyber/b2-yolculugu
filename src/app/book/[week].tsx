// Ders Kitabı — one week: the day-by-day lessons with reading progress.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Card, ListItem, Loading, Row, Screen, Text, type IconName } from '@/components/ui';
import { readProgress } from '@/db/repo';
import { useQuery } from '@/db/store';
import { lessonsOfWeek, weekInfo, type LessonRef } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const ICON: Record<LessonRef['group'], IconName> = {
  Gramer: 'construct',
  'Okuma/Dinleme stratejisi': 'glasses',
  'Yazma dersi': 'create',
  'Konuşma & telaffuz': 'mic',
};

export default function BookWeek() {
  const { c } = useTheme();
  const week = Number(useLocalSearchParams<{ week: string }>().week);
  const info = weekInfo(week);
  const { data: read } = useQuery(readProgress);
  if (!read) return <Loading />;
  const lessons = lessonsOfWeek(week);
  return (
    <Screen>
      <Stack.Screen options={{ title: `Hafta ${week}` }} />
      <Text v="h2">{info.grammar}</Text>
      <Text v="small" muted style={{ marginBottom: space.md }}>
        {info.theme}
      </Text>
      {[1, 2, 3, 4, 5, 6].map((d) => {
        const ls = lessons.filter((l) => l.day === d);
        if (!ls.length) return null;
        return (
          <Card key={d} padded={false} style={{ paddingHorizontal: space.lg, paddingTop: space.md, marginBottom: space.md }}>
            <Text v="label" muted>
              Gün {d}
            </Text>
            <View>
              {ls.map((l) => {
                const r = read[l.lesson.id] ?? -1;
                const total = l.lesson.sections.length;
                const done = r >= total - 1;
                return (
                  <ListItem
                    key={l.lesson.id}
                    icon={done ? 'checkmark-circle' : ICON[l.group]}
                    iconColor={done ? c.success : c.primary}
                    title={l.lesson.title}
                    subtitle={`${l.group} · ${done ? 'okundu' : r >= 0 ? `${r + 1}/${total} ekran` : `${total} ekran`}`}
                    onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.lesson.id } })}
                  />
                );
              })}
            </View>
          </Card>
        );
      })}
      <Row>
        <Text v="caption" muted style={{ flex: 1 }}>
          Dersleri dilediğin kadar tekrar okuyabilirsin. Okuma süresi de toplam çalışma sürene eklenir.
        </Text>
      </Row>
    </Screen>
  );
}
