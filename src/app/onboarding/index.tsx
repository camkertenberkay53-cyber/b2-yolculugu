import { router } from 'expo-router';

import { Button, Screen, Text } from '@/components/ui';
import { updateSettings } from '@/db/repo';
import { today } from '@/lib/dates';

export default function Welcome() {
  return (
    <Screen>
      <Text v="display">B2 Yolculuğu</Text>
      <Button
        title="Başla"
        onPress={async () => {
          await updateSettings({ onboarded: true, startDate: today() });
          router.replace('/');
        }}
      />
    </Screen>
  );
}
