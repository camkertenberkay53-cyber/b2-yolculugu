// SM-2 review deck: flip card → Bilmiyorum / Zor / Kolay. "Bilmiyorum" cards come back
// later in the same session (max 3 times).
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { Word } from '@/content/types';
import { recordAttempt, saveCard } from '@/db/repo';
import { background } from '@/db/store';
import { today } from '@/lib/dates';
import { review, type Grade, type SrsCard } from '@/lib/sm2';
import { feedbackHaptic } from '@/services/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { FlipCard } from './WordCard';
import { Button, ProgressBar, Row, Text } from './ui';

export function ReviewDeck({
  items,
  onFinish,
  onActivity,
  practice = false,
}: {
  /** practice = free practice outside the SRS schedule (cards are not rescheduled). */
  practice?: boolean;
  items: { card: SrsCard; word: Word }[];
  onFinish: (s: { reviewed: number; again: number }) => void;
  onActivity?: () => void;
}) {
  const { c } = useTheme();
  const [queue, setQueue] = useState(() => items.map((x) => ({ ...x, round: 0 })));
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const stats = useRef({ reviewed: 0, again: 0 });
  const graded = useRef(new Set<string>());

  if (!queue.length) {
    return (
      <View style={{ padding: space.lg, gap: space.lg }}>
        <Text muted>Şu an tekrar edilecek kart yok. 🎉</Text>
        <Button title="Devam" onPress={() => onFinish(stats.current)} />
      </View>
    );
  }
  const cur = queue[pos];

  const gradeIt = (g: Grade) => {
    onActivity?.();
    void feedbackHaptic(g !== 'again');
    const firstTime = !graded.current.has(cur.card.wordId);
    if (firstTime) {
      graded.current.add(cur.card.wordId);
      stats.current.reviewed++;
      if (g === 'again') stats.current.again++;
      // Stored after the next card is on screen (see background()).
      const next = practice ? null : review(cur.card, g, today());
      const topic = `v${String(cur.word.week).padStart(2, '0')}`;
      const wordId = cur.word.id;
      background(async () => {
        if (next) await saveCard(next, false);
        await recordAttempt(topic, wordId, g !== 'again', practice ? 'practice' : 'review');
      });
    }
    let q = queue;
    if (g === 'again' && cur.round < 2) {
      q = [...queue, { ...cur, round: cur.round + 1 }];
      setQueue(q);
    }
    setFlipped(false);
    if (pos + 1 >= q.length) onFinish(stats.current);
    else setPos(pos + 1);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 120 }}>
      <Row>
        <View style={{ flex: 1 }}>
          <ProgressBar value={pos / queue.length} />
        </View>
        <Text v="caption" muted>
          {pos + 1}/{queue.length}
        </Text>
      </Row>
      <FlipCard key={`${cur.card.wordId}-${pos}`} word={cur.word} flipped={flipped} onFlip={() => setFlipped(!flipped)} />
      {!flipped ? (
        <Button title="Kartı çevir" kind="secondary" icon="sync" onPress={() => setFlipped(true)} />
      ) : (
        <View style={{ gap: space.sm }}>
          <Text v="caption" muted center>
            Bu kelimeyi ne kadar iyi hatırladın?
          </Text>
          <Row gap={space.sm}>
            <Button title="Bilmiyorum" kind="danger" onPress={() => void gradeIt('again')} style={{ flex: 1 }} />
            <Button title="Zor" kind="secondary" onPress={() => void gradeIt('hard')} style={{ flex: 1 }} />
            <Button title="Kolay" kind="success" onPress={() => void gradeIt('easy')} style={{ flex: 1 }} />
          </Row>
          <Text v="caption" color={c.textFaint} center>
            Kolay → aralık uzar · Zor → biraz uzar · Bilmiyorum → yarın tekrar
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
