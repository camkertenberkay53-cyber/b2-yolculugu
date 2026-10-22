// İlerleme: hours (active + passive), weekly chart, skill success, weak topics,
// ahead/behind indicator and B2 estimate.
import { router } from 'expo-router';
import { View } from 'react-native';

import { Ring } from '@/components/Ring';
import { WeeklyChart, type WeekBar } from '@/components/WeeklyChart';
import { Button, Card, Icon, ListItem, Loading, ProgressBar, Row, Screen, SectionTitle, Text } from '@/components/ui';
import { dailyTimes, examResults, getHistory, getSettings, speakingHistory, topicStats, writings } from '@/db/repo';
import { useQuery } from '@/db/store';
import { addDays, diffDays, formatTrDate, formatTrShort, today, weekStart } from '@/lib/dates';
import { scheduleDelta, TOTAL_DAYS } from '@/lib/program';
import { estimate, TARGET_HOURS, totalHours } from '@/lib/time';
import { accuracyBySkill, weakestTopics } from '@/lib/weak';
import { examById, topicTitle } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const SKILLS: { key: string; label: string }[] = [
  { key: 'v', label: 'Kelime' },
  { key: 'g', label: 'Gramer' },
  { key: 'r', label: 'Okuma' },
  { key: 'l', label: 'Dinleme' },
];

export default function ProgressTab() {
  const { c } = useTheme();
  const { data } = useQuery(async () => {
    const [days, h, s, stats, exams, speak, ws] = await Promise.all([dailyTimes(), getHistory(), getSettings(), topicStats(), examResults(), speakingHistory(), writings()]);
    return { days, h, s, stats, exams, speak, ws };
  });
  if (!data) return <Loading />;
  const t = today();
  const start = data.s.startDate ?? t;
  const hours = totalHours(data.days);
  const est = estimate({ today: t, startDate: start, completionDates: data.h.completions.map((x) => x.date), days: data.days });
  const delta = scheduleDelta(data.h, start, t);
  const goalWeeks = Math.ceil(Math.max(26, TARGET_HOURS / ((data.s.dailyGoalMin * 7) / 60)));

  // last 8 calendar weeks
  const thisWeek = weekStart(t);
  const bars: WeekBar[] = Array.from({ length: 8 }, (_, i) => {
    const ws = addDays(thisWeek, -7 * (7 - i));
    const we = addDays(ws, 6);
    const inWeek = data.days.filter((d) => d.date >= ws && d.date <= we);
    return {
      start: ws,
      active: inWeek.reduce((a, d) => a + d.activeSec, 0) / 3600,
      passive: inWeek.reduce((a, d) => a + d.passiveMin, 0) / 60,
    };
  });

  const acc = accuracyBySkill(data.stats);
  const speakScores = data.speak.map((x) => x.score ?? 0).filter((x) => x > 0);
  const speakPct = speakScores.length ? Math.round(speakScores.reduce((a, b) => a + b, 0) / speakScores.length) : null;
  const selfEval = data.ws.filter((w) => w.self).map((w) => {
    const vals = Object.values(w.self!);
    return vals.length ? vals.filter(Boolean).length / vals.length : 0;
  });
  const writePct = selfEval.length ? Math.round((selfEval.reduce((a, b) => a + b, 0) / selfEval.length) * 100) : null;
  const skillRows = [
    ...SKILLS.map((sk) => {
      const a = acc[sk.key];
      return { label: sk.label, pct: a && a.total >= 5 ? Math.round((a.correct / a.total) * 100) : null, note: a ? `${a.total} soru` : 'henüz veri yok' };
    }),
    { label: 'Yazma', pct: writePct, note: `${data.ws.length} yazı · öz değerlendirme` },
    { label: 'Konuşma', pct: speakPct, note: `${speakScores.length} görev · eşleşme/uzunluk` },
  ];
  const weak = weakestTopics(data.stats, 26, { limit: 5 });
  const daysDone = data.h.completions.length;

  return (
    <Screen contentStyle={{ paddingTop: space.xxl + space.lg }}>
      <Text v="h1">İlerleme</Text>

      <Card style={{ marginTop: space.lg }}>
        <Row gap={space.lg}>
          <Ring value={hours.total / TARGET_HOURS} size={110} stroke={10} label={`${Math.round(hours.total)}`} sub={`/ ${TARGET_HOURS} sa`} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text v="h3">Toplam çalışma</Text>
            <Text v="small" muted>
              Aktif: {hours.active.toFixed(1)} sa · Pasif: {hours.passive.toFixed(1)} sa
            </Text>
            <Text v="small" muted>
              Program: {daysDone}/{TOTAL_DAYS} gün
            </Text>
            <ProgressBar value={daysDone / TOTAL_DAYS} />
          </View>
        </Row>
      </Card>

      <Card style={{ marginTop: space.md, gap: space.sm }}>
        <Row>
          <Icon name={delta >= 0 ? 'trending-up' : 'trending-down'} color={delta >= 0 ? c.success : c.warning} />
          <Text v="h3" style={{ flex: 1 }}>
            {delta === 0 ? 'Tam planında gidiyorsun' : delta > 0 ? `Plana göre ${delta} gün ileridesin` : `Plana göre ${-delta} gün geridesin`}
          </Text>
        </Row>
        <Text v="small" muted>
          {delta < 0
            ? 'Sorun değil — kaçırılan günler cezalandırılmaz. Günde bir gün ileri giderek açığı kapatabilirsin.'
            : 'Plan: başlangıçtan itibaren her takvim günü bir program günü.'}
        </Text>
      </Card>

      <Card tone="primary" style={{ marginTop: space.md, gap: space.sm }}>
        <Row>
          <Icon name="flag" color={c.primary} />
          <Text v="h3">B2 tahmini</Text>
        </Row>
        {diffDays(start, t) < 6 ? (
          <>
            <Text v="h2">Hedefinle ≈ {goalWeeks} hafta</Text>
            <Text v="small" muted>
              Günlük {data.s.dailyGoalMin} dk hedefle haftada ≈{((data.s.dailyGoalMin * 7) / 60).toFixed(1)} saat çalışırsın. Programın 26 haftası ve 350 saatlik hedef birlikte düşünüldüğünde ≈{goalWeeks} hafta.
            </Text>
            <Text v="caption" muted>
              Bir hafta çalıştıktan sonra burada gerçek tempona göre tahmin görünecek.
            </Text>
          </>
        ) : est.weeks !== null && est.eta ? (
          <>
            <Text v="h2">Bu tempoyla B2’ye ≈ {Math.ceil(est.weeks)} hafta</Text>
            <Text v="small" muted>
              Tahmini tarih: {formatTrDate(est.eta)}
            </Text>
            <Text v="caption" muted>
              Son 2 haftadaki temponun: haftada {est.daysPerWeek.toFixed(1)} program günü ve {est.hoursPerWeek.toFixed(1)} saat. Programı bitirmek için ≈
              {est.weeksByProgram !== null ? ` ${Math.ceil(est.weeksByProgram)}` : ' ?'} hafta, {TARGET_HOURS} saate ulaşmak için ≈
              {est.weeksByHours !== null ? ` ${Math.ceil(est.weeksByHours)}` : ' ?'} hafta gerekiyor; ikisinden uzun olanı gösteriliyor.
            </Text>
          </>
        ) : (
          <Text v="small" muted>
            Birkaç gün çalıştıktan sonra tempona göre tahmin burada görünecek.
          </Text>
        )}
      </Card>

      <SectionTitle title="Haftalık çalışma (saat)" />
      <Card>
        <WeeklyChart data={bars} />
      </Card>

      <SectionTitle title="Beceri bazlı başarı" />
      <Card style={{ gap: space.md }}>
        {skillRows.map((r) => (
          <View key={r.label} style={{ gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text v="smallStrong">{r.label}</Text>
              <Text v="smallStrong">{r.pct === null ? '—' : `%${r.pct}`}</Text>
            </Row>
            <ProgressBar value={(r.pct ?? 0) / 100} color={r.pct === null ? c.surfaceAlt : r.pct >= 70 ? c.success : r.pct >= 50 ? c.warning : c.danger} />
            <Text v="caption" muted>
              {r.note}
            </Text>
          </View>
        ))}
      </Card>

      <SectionTitle title="Zayıf konular" />
      {weak.length ? (
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {weak.map((w) => (
            <ListItem
              key={w.topic}
              icon="fitness"
              iconColor="#FFFFFF"
              iconBg={c.danger}
              title={topicTitle(w.topic)}
              subtitle={`%${Math.round(w.accuracy * 100)} doğru · ${w.total} soru`}
              onPress={() => router.push({ pathname: '/session/grammar', params: { mode: 'weak', topic: w.topic } })}
            />
          ))}
        </Card>
      ) : (
        <Text v="small" muted>
          Yeterli veri olunca en çok zorlandığın konular burada listelenecek.
        </Text>
      )}

      <SectionTitle title="Sınav sonuçları" action="Tümü" onAction={() => router.push('/exams')} />
      {data.exams.length ? (
        data.exams.slice(0, 4).map((e) => (
          <ListItem
            key={e.id}
            icon={e.examId.startsWith('level') ? 'school' : 'checkbox'}
            title={examById(e.examId)?.title ?? e.examId}
            subtitle={formatTrShort(e.date)}
            right={
              <Text v="smallStrong" color={e.score >= 70 ? c.success : c.warning}>
                %{Math.round(e.score)}
              </Text>
            }
          />
        ))
      ) : (
        <Text v="small" muted>
          Henüz sınav yok.
        </Text>
      )}
      <Button title="Rozetlerim" kind="secondary" icon="ribbon" onPress={() => router.push('/badges')} style={{ marginTop: space.xl }} />
    </Screen>
  );
}
