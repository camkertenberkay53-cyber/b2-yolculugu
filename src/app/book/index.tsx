// Ders Kitabı: every lesson of the reached weeks — levels → weeks → topics,
// full-text search, bookmarks and "kaldığın yerden devam".
import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Card, Field, Icon, ListItem, Loading, Pill, ProgressBar, Row, Screen, SectionTitle, Text } from '@/components/ui';
import { bookmarks, getHistory, lastPosition, readProgress } from '@/db/repo';
import { useQuery } from '@/db/store';
import { currentDay } from '@/lib/program';
import { curriculum, lessonById, lessonsOfWeek, lessonText, unlockedWeeks, type LessonRef } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { bandColor, radius, space } from '@/theme/tokens';

const BANDS = [
  { band: 'A2', title: 'A2 · Temel', weeks: [1, 4] },
  { band: 'B1', title: 'B1 · Orta', weeks: [5, 16] },
  { band: 'B2', title: 'B2 · İleri orta', weeks: [17, 26] },
] as const;

const open = (id: string, s?: string) => router.push({ pathname: '/lesson/[id]', params: s ? { id, s } : { id } });

function snippet(text: string, q: string): string {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return '';
  const a = Math.max(0, i - 40);
  return `${a ? '…' : ''}${text.slice(a, i + q.length + 60).replace(/\s+/g, ' ')}…`;
}

export default function Book() {
  const { c } = useTheme();
  const [q, setQ] = useState('');
  const { data } = useQuery(async () => {
    const [h, marks, last, read] = await Promise.all([getHistory(), bookmarks(), lastPosition(), readProgress()]);
    return { week: currentDay(h)?.week ?? null, marks, last, read };
  });
  const weeks = useMemo(() => (data ? unlockedWeeks(data.week) : []), [data]);
  const all = useMemo(() => weeks.flatMap((w) => lessonsOfWeek(w)), [weeks]);
  const results = useMemo(() => {
    const t = q.trim();
    if (t.length < 2) return [];
    const out: { ref: LessonRef; section: string; title: string; snip: string }[] = [];
    for (const ref of all)
      for (const s of ref.lesson.sections) {
        const body = lessonText({ ...ref.lesson, sections: [s] });
        if (body.toLowerCase().includes(t.toLowerCase()) || ref.lesson.title.toLowerCase().includes(t.toLowerCase()))
          out.push({ ref, section: s.id, title: s.title, snip: snippet(body, t) });
        if (out.length >= 40) return out;
      }
    return out;
  }, [q, all]);
  if (!data) return <Loading />;
  const last = data.last ? lessonById(data.last.lessonId) : null;
  const lastSec = last?.lesson.sections.find((s) => s.id === data.last?.section);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Ders Kitabı' }} />
      <Text v="small" muted>
        Ulaştığın haftaların bütün konu anlatımları burada: gramer dersleri, okuma/dinleme stratejileri, yazma ve telaffuz dersleri.
      </Text>
      <View style={{ marginTop: space.md }}>
        <Field value={q} onChangeText={setQ} placeholder="Ara: past simple, -s eki, linking words…" autoCapitalize="none" autoCorrect={false} />
      </View>

      {q.trim().length >= 2 ? (
        <>
          <SectionTitle title={`Sonuçlar (${results.length}${results.length >= 40 ? '+' : ''})`} />
          {results.length ? (
            results.map((r) => (
              <ListItem
                key={`${r.ref.lesson.id}-${r.section}`}
                icon="search"
                title={`${r.ref.lesson.title} · ${r.title}`}
                subtitle={r.snip || `Hafta ${r.ref.week} · ${r.ref.group}`}
                onPress={() => open(r.ref.lesson.id, r.section)}
              />
            ))
          ) : (
            <Text v="small" muted>
              Ulaştığın haftalarda bu kelimeyi içeren bir ders bulunamadı.
            </Text>
          )}
        </>
      ) : (
        <>
          {last && lastSec ? (
            <Pressable onPress={() => open(last.lesson.id, lastSec.id)}>
              <Card tone="primary" style={{ marginTop: space.lg, gap: 6 }}>
                <Row>
                  <Icon name="play-circle" color={c.primary} />
                  <Text v="label" color={c.primary}>
                    Kaldığın yerden devam et
                  </Text>
                </Row>
                <Text v="h3">{last.lesson.title}</Text>
                <Text v="small" muted>
                  Hafta {last.week} · {last.group} · {lastSec.title}
                </Text>
              </Card>
            </Pressable>
          ) : null}

          {data.marks.length ? (
            <>
              <SectionTitle title="Yer imlerim" />
              {data.marks.slice(0, 12).map((m) => {
                const ref = lessonById(m.lessonId);
                const sec = ref?.lesson.sections.find((s) => s.id === m.section);
                if (!ref || !sec) return null;
                return <ListItem key={`${m.lessonId}-${m.section}`} icon="bookmark" title={sec.title} subtitle={`${ref.lesson.title} · Hafta ${ref.week}`} onPress={() => open(ref.lesson.id, sec.id)} />;
              })}
            </>
          ) : null}

          {BANDS.map((b) => {
            const col = bandColor(c, b.band);
            const ws = curriculum.filter((w) => w.week >= b.weeks[0] && w.week <= b.weeks[1]);
            return (
              <View key={b.band}>
                <SectionTitle title={b.title} />
                {ws.map((info) => {
                  const unlocked = weeks.includes(info.week);
                  const ls = unlocked ? lessonsOfWeek(info.week) : [];
                  const done = ls.filter((l) => (data.read[l.lesson.id] ?? -1) >= l.lesson.sections.length - 1).length;
                  return (
                    <Pressable
                      key={info.week}
                      disabled={!unlocked}
                      onPress={() => router.push({ pathname: '/book/[week]', params: { week: String(info.week) } })}
                      style={({ pressed }) => ({ opacity: !unlocked ? 0.5 : pressed ? 0.85 : 1 })}>
                      <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.md, marginBottom: space.sm, gap: 6 }}>
                        <Row>
                          <Pill label={`H${info.week}`} fg="#FFFFFF" bg={col.fg} />
                          <Text v="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                            {info.grammar}
                          </Text>
                          <Icon name={unlocked ? 'chevron-forward' : 'lock-closed'} size={18} color={c.textMuted} />
                        </Row>
                        <Text v="caption" muted numberOfLines={1}>
                          {info.theme}
                        </Text>
                        {unlocked ? (
                          <Row>
                            <View style={{ flex: 1 }}>
                              <ProgressBar value={ls.length ? done / ls.length : 0} height={5} />
                            </View>
                            <Text v="caption" muted>
                              {done}/{ls.length} ders okundu
                            </Text>
                          </Row>
                        ) : (
                          <Text v="caption" muted>
                            Bu haftaya ulaşınca açılır
                          </Text>
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </>
      )}
    </Screen>
  );
}
