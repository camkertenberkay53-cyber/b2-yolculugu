// Standalone lesson reader (Ders Kitabı, "Konuya dön" links). params: id, s (section)
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { LessonView } from '@/components/LessonView';
import { SessionShell } from '@/components/SessionShell';
import { Text } from '@/components/ui';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { lessonById } from '@/services/content';
import { space } from '@/theme/tokens';

export default function LessonScreen() {
  const { id, s } = useLocalSearchParams<{ id: string; s?: string }>();
  const ref = lessonById(id);
  const timer = useStudyTimer('book', ref?.week, ref?.day);
  if (!ref)
    return (
      <SessionShell title="Ders bulunamadı" onActivity={timer.tick} confirmClose={false}>
        <View style={{ padding: space.lg }}>
          <Text>Bu ders bulunamadı.</Text>
        </View>
      </SessionShell>
    );
  return (
    <SessionShell title={ref.lesson.title} subtitle={`Ders Kitabı · Hafta ${ref.week} · Gün ${ref.day}`} onActivity={timer.tick} confirmClose={false}>
      <LessonView
        lesson={ref.lesson}
        initialSection={s}
        onActivity={timer.tick}
        finishLabel="Dersi bitir"
        onFinish={() => {
          void timer.finish();
          router.back();
        }}
      />
    </SessionShell>
  );
}
