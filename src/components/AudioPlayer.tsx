import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { speakLong, stopSpeaking } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { Button, Card, Icon, Row, Text } from './ui';

export function AudioPlayer({ paragraphs, onActivity }: { paragraphs: string[]; onActivity?: () => void }) {
  const { c } = useTheme();
  const [playing, setPlaying] = useState<null | 'normal' | 'slow'>(null);
  const [plays, setPlays] = useState(0);
  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => {
    if (!playing || !onActivity) return;
    const id = setInterval(onActivity, 20_000);
    return () => clearInterval(id);
  }, [playing, onActivity]);
  const play = (speed: 'normal' | 'slow') => {
    if (playing) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    setPlaying(speed);
    setPlays((p) => p + 1);
    onActivity?.();
    void speakLong(paragraphs, { speed, onDone: () => setPlaying(null) });
  };
  return (
    <Card style={{ gap: space.md, alignItems: 'center' }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={playing ? 'pulse' : 'headset'} size={34} color={c.primary} />
      </View>
      <Row gap={space.sm}>
        <Button title={playing === 'normal' ? 'Durdur' : 'Dinle'} icon={playing === 'normal' ? 'stop' : 'play'} small full={false} onPress={() => play('normal')} disabled={playing === 'slow'} />
        <Button title={playing === 'slow' ? 'Durdur' : 'Yavaş dinle'} icon={playing === 'slow' ? 'stop' : 'hourglass-outline'} kind="secondary" small full={false} onPress={() => play('slow')} disabled={playing === 'normal'} />
      </Row>
      <Text v="caption" muted>
        {plays ? `${plays} kez dinledin` : 'İstediğin kadar tekrar dinleyebilirsin'}
      </Text>
    </Card>
  );
}

