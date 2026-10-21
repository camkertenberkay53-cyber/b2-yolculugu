// Stacked column chart: study hours per calendar week (active + passive).
// Tap a column to see its values; a table view lists every number.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { G, Line, Path, Text as SvgText } from 'react-native-svg';

import { formatTrShort, type DateStr } from '@/lib/dates';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, space } from '@/theme/tokens';

import { Row, Text } from './ui';

export interface WeekBar {
  start: DateStr;
  active: number;
  passive: number;
}

/** Column path with 4px rounded top corners only (data end), square at the baseline. */
function topRounded(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, h, w / 2);
  return `M ${x} ${y + h} L ${x} ${y + rr} Q ${x} ${y} ${x + rr} ${y} L ${x + w - rr} ${y} Q ${x + w} ${y} ${x + w} ${y + rr} L ${x + w} ${y + h} Z`;
}

function niceMax(v: number): number {
  if (v <= 2) return 2;
  if (v <= 5) return 5;
  if (v <= 10) return 10;
  return Math.ceil(v / 5) * 5;
}

export function WeeklyChart({ data, height = 180 }: { data: WeekBar[]; height?: number }) {
  const { c } = useTheme();
  const [w, setW] = useState(320);
  const [sel, setSel] = useState<number | null>(data.length ? data.length - 1 : null);
  const [table, setTable] = useState(false);
  const left = 28;
  const bottom = 22;
  const top = 8;
  const plotH = height - bottom - top;
  const max = niceMax(Math.max(1, ...data.map((d) => d.active + d.passive)));
  const slot = (w - left) / Math.max(1, data.length);
  const bw = Math.min(28, slot * 0.6);
  const y = (v: number) => top + plotH - (v / max) * plotH;
  const ticks = [0, max / 2, max];
  const fmt = (h: number) => (h >= 10 ? h.toFixed(0) : h.toFixed(1));

  return (
    <View style={{ gap: space.sm }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={space.md}>
          <Row gap={6}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: c.chartActive }} />
            <Text v="caption" muted>
              Aktif (uygulama)
            </Text>
          </Row>
          <Row gap={6}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: c.chartPassive }} />
            <Text v="caption" muted>
              Pasif dinleme
            </Text>
          </Row>
        </Row>
        <Pressable onPress={() => setTable(!table)} hitSlop={8}>
          <Text v="caption" color={c.primary}>
            {table ? 'Grafik' : 'Tablo'}
          </Text>
        </Pressable>
      </Row>
      {table ? (
        <View style={{ gap: 4 }}>
          <Row>
            <Text v="caption" muted style={{ flex: 1 }}>
              Hafta
            </Text>
            <Text v="caption" muted style={{ width: 60, textAlign: 'right' }}>
              Aktif
            </Text>
            <Text v="caption" muted style={{ width: 60, textAlign: 'right' }}>
              Pasif
            </Text>
            <Text v="caption" muted style={{ width: 60, textAlign: 'right' }}>
              Toplam
            </Text>
          </Row>
          {data.map((d) => (
            <Row key={d.start}>
              <Text v="small" style={{ flex: 1 }}>
                {formatTrShort(d.start)}
              </Text>
              <Text v="small" style={{ width: 60, textAlign: 'right' }}>
                {fmt(d.active)} sa
              </Text>
              <Text v="small" style={{ width: 60, textAlign: 'right' }}>
                {fmt(d.passive)} sa
              </Text>
              <Text v="smallStrong" style={{ width: 60, textAlign: 'right' }}>
                {fmt(d.active + d.passive)} sa
              </Text>
            </Row>
          ))}
        </View>
      ) : (
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          <Svg width={w} height={height}>
            {ticks.map((t) => (
              <Line key={t} x1={left} x2={w} y1={y(t)} y2={y(t)} stroke={c.border} strokeWidth={1} />
            ))}
            {ticks.map((t) => (
              <SvgText key={`l${t}`} x={left - 6} y={y(t) + 4} fontSize={10} fontFamily={fonts.medium} fill={c.textMuted} textAnchor="end">
                {fmt(t)}
              </SvgText>
            ))}
            {data.map((d, i) => {
              const x = left + i * slot + (slot - bw) / 2;
              const total = d.active + d.passive;
              const hA = (d.active / max) * plotH;
              const hP = (d.passive / max) * plotH;
              const gap = d.active > 0 && d.passive > 0 ? 2 : 0;
              const dim = sel !== null && sel !== i ? 0.45 : 1;
              return (
                <G key={d.start} opacity={dim}>
                  {d.active > 0 && (
                    <Path d={d.passive > 0 ? `M ${x} ${top + plotH} L ${x} ${top + plotH - hA} L ${x + bw} ${top + plotH - hA} L ${x + bw} ${top + plotH} Z` : topRounded(x, top + plotH - hA, bw, hA, 4)} fill={c.chartActive} />
                  )}
                  {d.passive > 0 && <Path d={topRounded(x, top + plotH - hA - gap - hP, bw, hP, 4)} fill={c.chartPassive} />}
                  {sel === i && total > 0 && (
                    <SvgText x={x + bw / 2} y={Math.max(10, y(total) - 6)} fontSize={11} fontFamily={fonts.semibold} fill={c.text} textAnchor="middle">
                      {fmt(total)}
                    </SvgText>
                  )}
                  <SvgText x={x + bw / 2} y={height - 6} fontSize={10} fontFamily={fonts.medium} fill={c.textMuted} textAnchor="middle">
                    {formatTrShort(d.start).split(' ')[0]}
                  </SvgText>
                </G>
              );
            })}
          </Svg>
          <View style={{ position: 'absolute', left, right: 0, top: 0, height, flexDirection: 'row' }}>
            {data.map((d, i) => (
              <Pressable key={d.start} style={{ flex: 1 }} onPress={() => setSel(i)} accessibilityLabel={`${formatTrShort(d.start)} haftası: ${fmt(d.active)} saat aktif, ${fmt(d.passive)} saat pasif`} />
            ))}
          </View>
        </View>
      )}
      {!table && sel !== null && data[sel] ? (
        <Text v="small" muted>
          {formatTrShort(data[sel].start)} haftası: <Text v="smallStrong">{fmt(data[sel].active)} sa aktif</Text> + <Text v="smallStrong">{fmt(data[sel].passive)} sa pasif</Text>
        </Text>
      ) : null}
    </View>
  );
}
