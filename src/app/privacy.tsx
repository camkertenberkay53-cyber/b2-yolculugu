import { Stack } from 'expo-router';

import { RichText } from '@/components/RichText';
import { Screen, Text } from '@/components/ui';
import { PRIVACY_TR, PRIVACY_UPDATED } from '@/content/legal';
import { space } from '@/theme/tokens';

export default function Privacy() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Gizlilik politikası' }} />
      <Text v="caption" muted style={{ marginBottom: space.md }}>
        Son güncelleme: {PRIVACY_UPDATED}
      </Text>
      <RichText source={PRIVACY_TR} />
    </Screen>
  );
}
