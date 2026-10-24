// "Çalış": entry to all learning modules.
import { router, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Icon, Loading, Row, Screen, Text, type IconName } from '@/components/ui';
import { counts, getHistory, lastPosition } from '@/db/repo';
import { useQuery } from '@/db/store';
import { currentDay } from '@/lib/program';
import { lessonById } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function Study() {
  const { c } = useTheme();
  const { data } = useQuery(async () => {
    const [cnt, h, last] = await Promise.all([counts(), getHistory(), lastPosition()]);
    return { cnt, week: currentDay(h)?.week ?? 26, last };
  });
  if (!data) return <Loading />;
  const modules: { title: string; sub: string; icon: IconName; color: string; href: Href }[] = [
    { title: 'Kelimeler', sub: `${data.cnt.words} kelime öğrenildi`, icon: 'albums', color: c.b1, href: '/words' },
    { title: 'Gramer', sub: 'Tüm konular ve alıştırmalar', icon: 'construct', color: c.a2, href: '/grammar' },
    { title: 'Okuma / Dinleme', sub: 'Metinler ve dinleme kayıtları', icon: 'book', color: c.b2, href: '/reading' },
    { title: 'Yazma', sub: `${data.cnt.writings} yazı · ödevler ve geçmiş`, icon: 'create', color: c.flame, href: '/writing' },
    { title: 'Konuşma', sub: 'Telaffuz ve konuşma görevleri', icon: 'mic', color: c.danger, href: '/speaking' },
    { title: 'Pasif Dinleme', sub: 'Dizi, podcast, video süresi', icon: 'headset', color: c.gold, href: '/passive' },
    { title: 'Rozetler', sub: 'Başarıların', icon: 'ribbon', color: c.success, href: '/badges' },
    { title: 'Sınavlar', sub: 'Sonuçlar ve tekrar', icon: 'school', color: c.primary, href: '/exams' },
  ];
  return (
    <Screen contentStyle={{ paddingTop: space.xxl + space.lg }}>
      <Text v="h1">Çalış</Text>
      <Text v="small" muted style={{ marginBottom: space.lg }}>
        Hafta {data.week} ve öncesindeki tüm içeriklere buradan dönebilirsin.
      </Text>
      <Pressable onPress={() => router.push('/book')} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, marginBottom: space.md })}>
        <View style={{ backgroundColor: c.primary, borderRadius: radius.lg, padding: space.lg, gap: 6 }}>
          <Row>
            <Icon name="library" color={c.onPrimary} />
            <Text v="h3" color={c.onPrimary} style={{ flex: 1 }}>
              Ders Kitabı
            </Text>
            <Icon name="chevron-forward" color={c.onPrimary} />
          </Row>
          <Text v="small" color={c.onPrimary}>
            {data.last && lessonById(data.last.lessonId)
              ? `Kaldığın yer: ${lessonById(data.last.lessonId)!.lesson.title}`
              : 'Tüm konu anlatımları: seviye → hafta → konu, arama ve yer imleri'}
          </Text>
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.md }}>
        {modules.map((m, i) => (
          <Animated.View key={m.title} entering={FadeInDown.delay(i * 40)} style={{ width: '48%' }}>
            <Pressable onPress={() => router.push(m.href)} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
              <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm, minHeight: 136 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: m.color, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={m.icon} color="#FFFFFF" />
                </View>
                <Text v="bodyStrong">{m.title}</Text>
                <Text v="caption" muted numberOfLines={2}>
                  {m.sub}
                </Text>
              </View>
            </Pressable>
          </Animated.View>
        ))}
      </View>
      <Row style={{ marginTop: space.xl }}>
        <Icon name="information-circle-outline" size={18} color={c.textMuted} />
        <Text v="caption" muted style={{ flex: 1 }}>
          Buradaki pratikler aralıklı tekrar programını bozmaz; çalıştığın süre toplam süreye eklenir.
        </Text>
      </Row>
    </Screen>
  );
}
