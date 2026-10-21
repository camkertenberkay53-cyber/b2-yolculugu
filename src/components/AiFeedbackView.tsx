import { View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { Text } from './ui';

export function AiFeedbackView({ text }: { text: string }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {text.split('\n').map((l, i) =>
        l.startsWith('## ') ? (
          <Text key={i} v="h3" style={{ marginTop: space.sm }}>
            {l.slice(3)}
          </Text>
        ) : l.trim() ? (
          <Text key={i} v="small" color={l.includes('❌') ? c.text : undefined}>
            {l.replace(/\*\*/g, '')}
          </Text>
        ) : null,
      )}
    </View>
  );
}
