// Runs a list of exercises one by one; wrong answers come back once at the end
// (only the first try counts for statistics). Records every first attempt.
import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import type { Exercise } from '@/content/types';
import { recordAttempt, type AttemptSource } from '@/db/repo';
import { background } from '@/db/store';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { Button, Icon, ProgressBar, Row, Text } from '../ui';
import { ExerciseView } from './ExerciseView';

export interface RunStats {
  correct: number;
  total: number;
  /** topic → [correct, total] on first attempts */
  byTopic: Record<string, [number, number]>;
  wrongIds: string[];
}

export function ExerciseRunner({
  exercises,
  source,
  onFinish,
  header,
  paragraphs,
  retryWrong = true,
  finishLabel = 'Bitir',
  onActivity,
  summary = true,
}: {
  exercises: Exercise[];
  source: AttemptSource;
  onFinish: (s: RunStats) => void;
  header?: ReactNode;
  paragraphs?: string[];
  retryWrong?: boolean;
  finishLabel?: string;
  onActivity?: () => void;
  summary?: boolean;
}) {
  const { c } = useTheme();
  const [queue, setQueue] = useState<{ e: Exercise; retry: boolean }[]>(() => exercises.map((e) => ({ e, retry: false })));
  const [pos, setPos] = useState(0);
  const [done, setDone] = useState(false);
  const stats = useRef<RunStats>({ correct: 0, total: 0, byTopic: {}, wrongIds: [] });
  const scroll = useRef<ScrollView>(null);

  const finishNow = () => {
    if (summary) setDone(true);
    else onFinish(stats.current);
  };

  if (!exercises.length)
    return (
      <View style={{ padding: space.lg, gap: space.lg }}>
        <Text muted>Bu bölüm için alıştırma yok.</Text>
        <Button title={finishLabel} onPress={() => onFinish(stats.current)} />
      </View>
    );

  if (done) {
    const s = stats.current;
    const pct = s.total ? Math.round((s.correct / s.total) * 100) : 0;
    return (
      <View style={{ padding: space.lg, gap: space.lg, alignItems: 'center' }}>
        <Animated.View entering={ZoomIn.springify()}>
          <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: pct >= 70 ? c.successSoft : c.warningSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text v="display" color={pct >= 70 ? c.success : c.warning}>
              %{pct}
            </Text>
          </View>
        </Animated.View>
        <Text v="h2" center>
          {pct >= 90 ? 'Harika iş!' : pct >= 70 ? 'Çok iyi!' : 'Tekrar etmeye değer'}
        </Text>
        <Text muted center>
          {s.total} sorudan {s.correct} tanesini ilk denemede doğru yaptın.
          {s.wrongIds.length ? ' Yanlışların “Zayıf Konu Takviyesi”nde tekrar karşına çıkacak.' : ''}
        </Text>
        <Button title={finishLabel} onPress={() => onFinish(s)} />
      </View>
    );
  }

  const cur = queue[pos];
  const progress = pos / queue.length;

  const next = (correct: boolean) => {
    onActivity?.();
    if (!cur.retry) {
      const s = stats.current;
      s.total++;
      if (correct) s.correct++;
      else s.wrongIds.push(cur.e.id);
      const t = (s.byTopic[cur.e.topic] = s.byTopic[cur.e.topic] ?? [0, 0]);
      t[1]++;
      if (correct) t[0]++;
      const { topic, id } = cur.e;
      background(() => recordAttempt(topic, id, correct, source));
    }
    let q = queue;
    if (!correct && !cur.retry && retryWrong) {
      q = [...queue, { e: cur.e, retry: true }];
      setQueue(q);
    }
    if (pos + 1 >= q.length) finishNow();
    else {
      setPos(pos + 1);
      scroll.current?.scrollTo({ y: 0, animated: false });
    }
  };

  return (
    <ScrollView ref={scroll} contentContainerStyle={{ padding: space.lg, paddingBottom: 120, gap: space.lg }} keyboardShouldPersistTaps="handled">
      {header}
      <Row>
        <View style={{ flex: 1 }}>
          <ProgressBar value={progress} />
        </View>
        <Text v="caption" muted>
          {Math.min(pos + 1, queue.length)}/{queue.length}
        </Text>
      </Row>
      {cur.retry && (
        <Row>
          <Icon name="refresh" size={16} color={c.warning} />
          <Text v="caption" color={c.warning}>
            Tekrar deneme
          </Text>
        </Row>
      )}
      <ExerciseView key={`${cur.e.id}-${pos}`} exercise={cur.e} onDone={next} paragraphs={paragraphs} />
    </ScrollView>
  );
}
