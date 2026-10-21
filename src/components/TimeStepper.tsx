import { Pressable } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { IconButton, Row, Text } from './ui';

const pad = (n: number) => String(n).padStart(2, '0');

export function TimeStepper({ hour, minute, onChange }: { hour: number; minute: number; onChange: (h: number, m: number) => void }) {
  const { c } = useTheme();
  return (
    <Row gap={space.sm}>
      <IconButton name="remove" label="Saat azalt" bg={c.surfaceAlt} onPress={() => onChange((hour + 23) % 24, minute)} />
      <Text v="h2" style={{ width: 84, textAlign: 'center' }}>
        {pad(hour)}:{pad(minute)}
      </Text>
      <IconButton name="add" label="Saat artır" bg={c.surfaceAlt} onPress={() => onChange((hour + 1) % 24, minute)} />
      <Pressable onPress={() => onChange(hour, (minute + 15) % 60)} hitSlop={8}>
        <Text v="smallStrong" color={c.primary}>
          +15 dk
        </Text>
      </Pressable>
    </Row>
  );
}
