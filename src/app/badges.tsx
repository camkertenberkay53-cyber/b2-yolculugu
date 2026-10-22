import { Stack } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Icon, Loading, Screen, Text, type IconName } from '@/components/ui';
import { activeDates, badges } from '@/db/repo';
import { useQuery } from '@/db/store';
import { BADGES } from '@/lib/badges';
import { formatTrShort, today } from '@/lib/dates';
import { computeStreak } from '@/lib/streak';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function BadgesScreen() {
  const { c } = useTheme();
  const { data } = useQuery(async () => ({ have: await badges(), streak: computeStreak(await activeDates(), today()) }));
  if (!data) return <Loading />;
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Rozetler' }} />
      <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.lg }}>
        <View style={{ flex: 1, backgroundColor: c.warningSoft, borderRadius: radius.lg, padding: space.lg }}>
          <Text v="display">🔥 {data.streak.current}</Text>
          <Text v="caption" muted>
            günlük seri
          </Text>
        </View>
        <View style={{ flex: 1, backgroundColor: c.goldSoft, borderRadius: radius.lg, padding: space.lg }}>
          <Text v="display">{data.streak.best}</Text>
          <Text v="caption" muted>
            en uzun seri
          </Text>
        </View>
      </View>
      <Text v="caption" muted style={{ marginBottom: space.lg }}>
        Haftada 1 gün dinlenme hakkın var: tek bir boş gün serini bozmaz.
      </Text>
      <Text v="h3" style={{ marginBottom: space.md }}>
        {data.have.size}/{BADGES.length} rozet
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md }}>
        {BADGES.map((b, i) => {
          const date = data.have.get(b.id);
          return (
            <Animated.View key={b.id} entering={FadeIn.delay(i * 20)} style={{ width: '31%', alignItems: 'center', gap: 6, opacity: date ? 1 : 0.45 }}>
              <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: date ? c.goldSoft : c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={(date ? b.icon : 'lock-closed') as IconName} size={32} color={date ? c.gold : c.textFaint} />
              </View>
              <Text v="smallStrong" center numberOfLines={2}>
                {b.title}
              </Text>
              <Text v="caption" muted center numberOfLines={3}>
                {date ? formatTrShort(date) : b.desc}
              </Text>
            </Animated.View>
          );
        })}
      </View>
    </Screen>
  );
}
