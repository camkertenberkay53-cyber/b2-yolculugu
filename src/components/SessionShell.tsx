import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActivityCapture } from '@/hooks/useStudyTimer';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { IconButton, Row, Text } from './ui';

export function SessionShell({
  title,
  subtitle,
  children,
  onActivity,
  confirmClose = true,
  right,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onActivity: () => void;
  confirmClose?: boolean;
  right?: ReactNode;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const close = () => {
    if (!confirmClose) return router.back();
    Alert.alert('Çıkmak istiyor musun?', 'Bu bloktaki ilerlemen kaydedilmeyecek; çalıştığın süre yine de sayılır.', [
      { text: 'Devam et', style: 'cancel' },
      { text: 'Çık', style: 'destructive', onPress: () => router.back() },
    ]);
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ActivityCapture onActivity={onActivity}>
        <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: space.md, paddingBottom: space.sm, borderBottomWidth: 1, borderColor: c.border }}>
          <Row>
            <IconButton name="close" label="Kapat" onPress={close} />
            <View style={{ flex: 1 }}>
              <Text v="h3" numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text v="caption" muted numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {right}
          </Row>
        </View>
        <View style={{ flex: 1, paddingBottom: insets.bottom }}>{children}</View>
      </ActivityCapture>
    </KeyboardAvoidingView>
  );
}
