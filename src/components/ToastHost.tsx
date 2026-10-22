import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { onToast, type Toast } from '@/services/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Icon, Row, Text, type IconName } from './ui';

export function ToastHost() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(
    () =>
      onToast((t) => {
        setItems((x) => [...x, t]);
        setTimeout(() => setItems((x) => x.filter((y) => y.id !== t.id)), 3500);
      }),
    [],
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + space.sm, left: space.lg, right: space.lg, gap: space.sm }}>
      {items.map((t) => (
        <Animated.View key={t.id} entering={FadeInUp.springify()} exiting={FadeOutUp}>
          <View style={{ backgroundColor: c.text, borderRadius: radius.lg, padding: space.md, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, elevation: 6 }}>
            <Row>
              <Icon name={(t.icon ?? 'ribbon') as IconName} color={c.gold} />
              <View style={{ flex: 1 }}>
                <Text v="smallStrong" color={c.bg}>
                  {t.title}
                </Text>
                {t.body ? (
                  <Text v="caption" color={c.bg}>
                    {t.body}
                  </Text>
                ) : null}
              </View>
            </Row>
          </View>
        </Animated.View>
      ))}
    </View>
  );
}
