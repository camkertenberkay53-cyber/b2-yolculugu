import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';

import type { SpeechSpeed } from '@/db/settings';
import { speak, stopSpeaking } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon, Row, Text } from './ui';

export function SpeakButton({ text, speed, size = 20, label, onPlay }: { text: string; speed?: SpeechSpeed; size?: number; label?: string; onPlay?: () => void }) {
  const { c } = useTheme();
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  const icon = speed === 'slow' ? 'hourglass-outline' : playing ? 'volume-high' : 'volume-medium-outline';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={speed === 'slow' ? 'Yavaş dinle' : 'Dinle'}
      hitSlop={8}
      onPress={() => {
        onPlay?.();
        setPlaying(true);
        void speak(text, { speed, onDone: () => setPlaying(false) });
      }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: label ? 12 : 8,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: playing ? c.primary : c.primarySoft,
        opacity: pressed ? 0.75 : 1,
      })}>
      <Row gap={6}>
        <Icon name={icon} size={size} color={playing ? c.onPrimary : c.primary} />
        {label ? (
          <Text v="smallStrong" color={playing ? c.onPrimary : c.primary}>
            {label}
          </Text>
        ) : null}
      </Row>
    </Pressable>
  );
}

export function SpeakPair({ text, onPlay }: { text: string; onPlay?: () => void }) {
  return (
    <Row gap={8}>
      <SpeakButton text={text} label="Dinle" onPlay={onPlay} />
      <SpeakButton text={text} speed="slow" label="Yavaş" onPlay={onPlay} />
    </Row>
  );
}
