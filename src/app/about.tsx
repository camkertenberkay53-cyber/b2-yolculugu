import { Stack } from 'expo-router';

import { RichText } from '@/components/RichText';
import { Screen } from '@/components/ui';
import { ABOUT_TR } from '@/content/legal';

export default function About() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Kaynaklar ve atıflar' }} />
      <RichText source={ABOUT_TR} />
    </Screen>
  );
}
