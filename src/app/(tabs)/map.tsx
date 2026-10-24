// Seviye Haritası: the 26-week route A2 → B1 → B2 drawn as a winding path.
import { router } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Icon, Loading, Row, Text } from '@/components/ui';
import { getHistory } from '@/db/repo';
import { useQuery } from '@/db/store';
import { currentDay, LEVEL_EXAM_WEEK, pendingLevelExam, weekComplete, weekProgress, type LevelBand } from '@/lib/program';
import { curriculum } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { bandColor, space } from '@/theme/tokens';

const STEP = 104;
const NODE = 64;
const HEADER = 72;

type Item = { kind: 'stage'; title: string; band: string } | { kind: 'week'; week: number } | { kind: 'exam'; band: LevelBand };

function buildItems(): Item[] {
  const out: Item[] = [];
  let stage = '';
  for (const w of curriculum) {
    if (w.stage !== stage) {
      stage = w.stage;
      out.push({ kind: 'stage', title: stage, band: w.band });
    }
    out.push({ kind: 'week', week: w.week });
    if (w.exam) out.push({ kind: 'exam', band: w.exam });
  }
  return out;
}

function Pulse({ color }: { color: string }) {
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = withRepeat(withTiming(1.35, { duration: 900 }), -1, true);
  }, [s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: 2 - s.value }));
  return <Animated.View style={[{ position: 'absolute', width: NODE + 12, height: NODE + 12, borderRadius: (NODE + 12) / 2, borderWidth: 3, borderColor: color }, st]} />;
}

export default function MapScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: h } = useQuery(getHistory);
  const [width, setWidth] = useState(360);
  if (!h) return <Loading />;
  const cur = currentDay(h);
  // A failed level exam blocks the route: the exam is the current step, not the next week.
  const pending = pendingLevelExam(h);
  const items = buildItems();

  // positions
  let y = space.lg;
  let i = 0;
  const pos: { item: Item; x: number; y: number }[] = [];
  for (const it of items) {
    if (it.kind === 'stage') {
      pos.push({ item: it, x: 0, y });
      y += HEADER;
      continue;
    }
    const amp = (width - NODE - space.xxl * 2) / 2;
    const x = width / 2 + Math.sin(i * 0.9) * amp * 0.85;
    pos.push({ item: it, x, y: y + NODE / 2 });
    y += STEP;
    i++;
  }
  const height = y + space.xxl;
  const nodes = pos.filter((p) => p.item.kind !== 'stage');
  const path = nodes.map((p, k) => {
    if (k === 0) return `M ${p.x} ${p.y}`;
    const prev = nodes[k - 1];
    const my = (prev.y + p.y) / 2;
    return `C ${prev.x} ${my}, ${p.x} ${my}, ${p.x} ${p.y}`;
  });
  const doneCount = curriculum.filter((w) => weekComplete(h, w.week)).length;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.md, borderBottomWidth: 1, borderColor: c.border }}>
        <Text v="h1">Seviye Haritası</Text>
        <Row>
          <Text v="small" muted>
            A2 → B1 → B2 · {doneCount}/26 hafta tamamlandı
          </Text>
        </Row>
      </View>
      <ScrollView onLayout={(e) => setWidth(e.nativeEvent.layout.width)} contentContainerStyle={{ height }}>
        <Svg width={width} height={height} style={{ position: 'absolute' }}>
          <Path d={path.join(' ')} stroke={c.border} strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray="2 16" />
        </Svg>
        {pos.map((p, k) => {
          if (p.item.kind === 'stage') {
            const col = bandColor(c, p.item.band);
            return (
              <View key={k} style={{ position: 'absolute', top: p.y, left: space.lg, right: space.lg, height: HEADER - 16, borderRadius: 14, backgroundColor: col.soft, justifyContent: 'center', paddingHorizontal: space.md }}>
                <Text v="label" color={col.fg}>
                  {p.item.band} · {p.item.title}
                </Text>
              </View>
            );
          }
          if (p.item.kind === 'exam') {
            const band = p.item.band;
            const st = h.levelExams[band];
            const col = bandColor(c, band === 'A2' ? 'A2' : band === 'B1' ? 'B1' : 'B2');
            const isCur = pending ? pending === band : cur?.week === LEVEL_EXAM_WEEK[band] && cur.day === 7;
            return (
              <Pressable
                key={k}
                onPress={() => router.push({ pathname: '/week/[week]', params: { week: String(LEVEL_EXAM_WEEK[band]) } })}
                style={{ position: 'absolute', left: p.x - NODE / 2, top: p.y - NODE / 2, width: NODE, alignItems: 'center' }}>
                {isCur && <Pulse color={col.fg} />}
                <View style={{ width: NODE, height: NODE, borderRadius: 16, transform: [{ rotate: '45deg' }], backgroundColor: st?.passed ? c.gold : st?.taken ? c.warning : c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ transform: [{ rotate: '-45deg' }] }}>
                    <Icon name={st?.passed ? 'trophy' : 'school'} size={28} color={st?.passed || st?.taken ? '#FFFFFF' : c.textFaint} />
                  </View>
                </View>
                <Text v="caption" style={{ marginTop: 10 }} center>
                  {band} {band === 'B2' ? 'deneme' : 'sınavı'}
                  {st?.best ? ` · %${Math.round(st.best)}` : ''}
                </Text>
              </Pressable>
            );
          }
          const w = p.item.week;
          const info = curriculum[w - 1];
          const col = bandColor(c, info.band);
          const done = weekComplete(h, w);
          const isCur = !pending && cur?.week === w;
          const prog = weekProgress(h, w);
          const locked = !done && !isCur;
          return (
            <Fragment key={k}>
              <Pressable
                onPress={() => router.push({ pathname: '/week/[week]', params: { week: String(w) } })}
                style={{ position: 'absolute', left: p.x - NODE / 2, top: p.y - NODE / 2, width: NODE, height: NODE, alignItems: 'center', justifyContent: 'center' }}>
                {isCur && <Pulse color={col.fg} />}
                <View
                  style={{
                    width: NODE,
                    height: NODE,
                    borderRadius: NODE / 2,
                    backgroundColor: done ? col.fg : isCur ? c.bg : c.surfaceAlt,
                    borderWidth: isCur ? 5 : 0,
                    borderColor: col.fg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: c.shadow,
                    shadowOpacity: done || isCur ? 0.15 : 0,
                    shadowRadius: 6,
                    shadowOffset: { width: 0, height: 3 },
                    elevation: done || isCur ? 3 : 0,
                  }}>
                  {done ? <Icon name="checkmark" size={30} color="#FFFFFF" /> : <Text v="h2" color={isCur ? col.fg : c.textFaint}>{w}</Text>}
                </View>
              </Pressable>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: p.y - 18,
                  ...(p.x > width / 2 ? { right: width - p.x + NODE / 2 + 10, alignItems: 'flex-end' } : { left: p.x + NODE / 2 + 10 }),
                  maxWidth: width / 2 - NODE / 2 - 20,
                }}>
                <Text v="caption" color={locked ? c.textFaint : col.fg}>
                  HAFTA {w}
                  {isCur ? ` · %${Math.round(prog * 100)}` : ''}
                </Text>
                <Text v="smallStrong" numberOfLines={2} color={locked ? c.textMuted : c.text} style={{ textAlign: p.x > width / 2 ? 'right' : 'left' }}>
                  {info.grammar}
                </Text>
              </View>
            </Fragment>
          );
        })}
      </ScrollView>
    </View>
  );
}
