// Screen-by-screen lesson reader: one section per page, mini checks with instant
// feedback ("Konuya dön" jumps to the section that teaches it), summary card that
// can be saved to Notlarım, table of contents, bookmarks and resume position.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { Exercise, Lesson, LessonSection } from '@/content/types';
import { bookmarks, notesFor, saveNote, savePosition, toggleBookmark } from '@/db/repo';
import { background } from '@/db/store';
import { grade, type GradeResult } from '@/lib/grade';
import { feedbackHaptic, tapHaptic } from '@/services/haptics';
import { lessonText } from '@/services/content';
import { showToast } from '@/services/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { GapSentence } from './exercises/ExerciseView';
import { RichText } from './RichText';
import { Button, Field, Icon, IconButton, ProgressBar, Row, Text } from './ui';

export const LESSON_KIND_TR: Record<Lesson['kind'], string> = {
  grammar: 'Gramer dersi',
  strategy: 'Strateji dersi',
  writing: 'Yazma dersi',
  speaking: 'Konuşma & telaffuz',
};

function MiniQuestion({ e, n, onJump, sectionTitle }: { e: Exercise; n: number; onJump: (id: string) => void; sectionTitle: (id?: string) => string | null }) {
  const { c } = useTheme();
  const [choice, setChoice] = useState<number | boolean | null>(null);
  const [text, setText] = useState('');
  const [res, setRes] = useState<GradeResult | null>(null);
  const check = (r: number | boolean | string) => {
    if (res) return;
    const g = grade(e, r);
    setRes(g);
    void feedbackHaptic(g.correct);
  };
  const opt = (label: string, value: number | boolean, isRight: boolean) => {
    const picked = choice === value;
    const border = res ? (isRight ? c.success : picked ? c.danger : c.border) : c.border;
    const bg = res ? (isRight ? c.successSoft : picked ? c.dangerSoft : c.bg) : c.bg;
    return (
      <Pressable
        key={String(value)}
        disabled={!!res}
        onPress={() => {
          void tapHaptic();
          setChoice(value);
          check(value);
        }}
        style={{ borderWidth: 1.5, borderColor: border, backgroundColor: bg, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 10 }}>
        <Text v="bodyStrong" color={res && (isRight || picked) ? (isRight ? c.success : c.danger) : undefined}>
          {label}
        </Text>
      </Pressable>
    );
  };
  const back = !res?.correct && e.ref ? sectionTitle(e.ref) : null;
  return (
    <View style={{ gap: space.sm, paddingVertical: space.md, borderTopWidth: n > 1 ? 1 : 0, borderColor: c.border }}>
      <Text v="smallStrong" muted>
        Soru {n}
      </Text>
      {e.type === 'gap' || (e.type === 'mcq' && e.q.includes('___')) ? <GapSentence text={(e as { q: string }).q} filled={e.type === 'gap' && res ? text : undefined} state={res ? (res.correct ? 'ok' : 'bad') : undefined} /> : <Text v="bodyStrong">{'q' in e ? e.q : ''}</Text>}
      {e.type === 'mcq' && <View style={{ gap: space.sm }}>{e.options.map((o, i) => opt(o, i, i === e.answer))}</View>}
      {e.type === 'tf' && (
        <Row gap={space.sm}>
          {opt('Doğru', true, e.answer === true)}
          {opt('Yanlış', false, e.answer === false)}
        </Row>
      )}
      {e.type === 'gap' && !res && (
        <Row gap={space.sm}>
          <View style={{ flex: 1 }}>
            <Field value={text} onChangeText={setText} placeholder="Cevabını yaz" autoCapitalize="none" autoCorrect={false} onSubmitEditing={() => text.trim() && check(text)} />
          </View>
          <Button title="Kontrol" onPress={() => text.trim() && check(text)} disabled={!text.trim()} />
        </Row>
      )}
      {res && (
        <Animated.View entering={FadeIn.duration(200)} style={{ backgroundColor: res.correct ? c.successSoft : c.dangerSoft, borderRadius: radius.md, padding: space.md, gap: 4 }}>
          <Text v="smallStrong" color={res.correct ? c.success : c.danger}>
            {res.correct ? '✓ Doğru!' : `✗ Tam değil. Doğru cevap: ${res.expected}`}
          </Text>
          <Text v="small">{e.exp}</Text>
          {back && e.ref ? (
            <Pressable onPress={() => onJump(e.ref!)} accessibilityRole="link">
              <Text v="smallStrong" color={c.primary} style={{ textDecorationLine: 'underline', marginTop: 2 }}>
                Konuya dön → {back}
              </Text>
            </Pressable>
          ) : null}
        </Animated.View>
      )}
    </View>
  );
}

function SummaryActions({ lesson, section }: { lesson: Lesson; section: LessonSection }) {
  const [saved, setSaved] = useState(false);
  const kind = lesson.kind === 'grammar' ? 'grammar' : 'lesson';
  useEffect(() => {
    void notesFor(kind, lesson.id).then((ns) => setSaved(ns.some((n) => n.title === `Özet: ${lesson.title}`)));
  }, [kind, lesson]);
  return (
    <Button
      title={saved ? 'Notlarım’a kaydedildi' : 'Notlarım’a kaydet'}
      icon={saved ? 'checkmark-circle' : 'bookmark-outline'}
      kind={saved ? 'secondary' : 'primary'}
      disabled={saved}
      onPress={async () => {
        await saveNote({
          title: `Özet: ${lesson.title}`,
          body: lessonText({ ...lesson, sections: [{ ...section, title: '' }] }).trim(),
          tags: ['özet', lesson.kind === 'grammar' ? 'gramer' : LESSON_KIND_TR[lesson.kind].split(' ')[0].toLowerCase()],
          linkKind: kind,
          linkId: lesson.id,
        });
        setSaved(true);
        showToast('Özet kartı Notlarım’a kaydedildi', undefined, 'bookmark');
      }}
      style={{ marginTop: space.lg }}
    />
  );
}

export function LessonView({
  lesson,
  initialSection,
  finishLabel = 'Bitti',
  onFinish,
  onActivity,
  topNote,
}: {
  lesson: Lesson;
  initialSection?: string;
  finishLabel?: string;
  onFinish: () => void;
  onActivity?: () => void;
  /** Optional banner shown above the first page (e.g. "Alıştırmalara geç" hint). */
  topNote?: React.ReactNode;
}) {
  const { c } = useTheme();
  const secs = lesson.sections;
  const start = Math.max(0, secs.findIndex((s) => s.id === initialSection));
  const [i, setI] = useState(start);
  const [toc, setToc] = useState(false);
  const [marks, setMarks] = useState<Set<string>>(new Set());
  const scroll = useRef<ScrollView>(null);
  const sec = secs[i];

  useEffect(() => {
    void bookmarks().then((b) => setMarks(new Set(b.filter((x) => x.lessonId === lesson.id).map((x) => x.section))));
  }, [lesson.id]);
  useEffect(() => {
    background(() => savePosition(lesson.id, sec.id, i));
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [lesson.id, sec.id, i]);

  const go = (n: number) => {
    onActivity?.();
    setI(Math.max(0, Math.min(secs.length - 1, n)));
  };
  const jump = (id: string) => {
    const n = secs.findIndex((s) => s.id === id);
    if (n >= 0) go(n);
  };
  const titleOf = useMemo(() => (id?: string) => secs.find((s) => s.id === id)?.title ?? null, [secs]);
  const marked = marks.has(sec.id);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.sm, gap: 6, borderBottomWidth: 1, borderColor: c.border }}>
        <Row>
          <Text v="caption" muted style={{ flex: 1 }} numberOfLines={1}>
            {LESSON_KIND_TR[lesson.kind]} · {lesson.title}
          </Text>
          <IconButton
            name={marked ? 'bookmark' : 'bookmark-outline'}
            label={marked ? 'Yer imini kaldır' : 'Yer imi ekle'}
            onPress={async () => {
              const on = await toggleBookmark(lesson.id, sec.id);
              setMarks((m) => {
                const n = new Set(m);
                if (on) n.add(sec.id);
                else n.delete(sec.id);
                return n;
              });
              showToast(on ? 'Yer imi eklendi' : 'Yer imi kaldırıldı', undefined, 'bookmark');
            }}
          />
          <IconButton name="list" label="İçindekiler" onPress={() => setToc(true)} />
        </Row>
        <ProgressBar value={(i + 1) / secs.length} height={6} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Text v="caption" muted numberOfLines={1} style={{ flex: 1 }}>
            {sec.title}
          </Text>
          <Text v="caption" muted>
            {i + 1} / {secs.length}
          </Text>
        </Row>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: space.lg, paddingBottom: 120 }} onScrollBeginDrag={onActivity}>
        {i === 0 && topNote}
        <Animated.View key={sec.id} entering={FadeIn.duration(120)}>
          <Text v="label" color={c.primary}>
            {i + 1}. ekran
          </Text>
          <Text v="h1" style={{ marginTop: 4, marginBottom: space.sm }}>
            {sec.title}
          </Text>
          {sec.kind === 'check' ? (
            <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: c.primary, borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
              <Row gap={6} style={{ paddingTop: space.sm }}>
                <Icon name="help-circle" color={c.primary} size={20} />
                <Text v="label" color={c.primary}>
                  {sec.checks.length} hızlı soru
                </Text>
              </Row>
              {sec.checks.map((e, k) => (
                <MiniQuestion key={e.id} e={e} n={k + 1} onJump={jump} sectionTitle={titleOf} />
              ))}
            </View>
          ) : sec.kind === 'summary' ? (
            <View>
              <View style={{ backgroundColor: c.primarySoft, borderRadius: radius.xl, padding: space.lg }}>
                <RichText source={sec.body} />
              </View>
              <SummaryActions lesson={lesson} section={sec} />
            </View>
          ) : (
            <RichText source={sec.body} />
          )}
        </Animated.View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: space.sm, padding: space.md, backgroundColor: c.bg, borderTopWidth: 1, borderColor: c.border }}>
        <Button title="Geri" icon="arrow-back" kind="secondary" disabled={i === 0} onPress={() => go(i - 1)} style={{ flex: 1 }} />
        {i < secs.length - 1 ? (
          <Button title="İleri" icon="arrow-forward" onPress={() => go(i + 1)} style={{ flex: 1.4 }} />
        ) : (
          <Button title={finishLabel} icon="checkmark" kind="success" onPress={onFinish} style={{ flex: 1.4 }} />
        )}
      </View>

      <Modal visible={toc} transparent animationType="fade" onRequestClose={() => setToc(false)}>
        <Pressable style={{ flex: 1, backgroundColor: c.overlay, justifyContent: 'center', padding: space.lg }} onPress={() => setToc(false)}>
          <Pressable style={{ backgroundColor: c.bg, borderRadius: radius.xl, padding: space.sm, maxHeight: '80%' }}>
            <Text v="h3" style={{ padding: space.md }}>
              İçindekiler
            </Text>
            <ScrollView>
              {secs.map((s, k) => (
                <Pressable
                  key={s.id}
                  onPress={() => {
                    setToc(false);
                    go(k);
                  }}
                  style={{ flexDirection: 'row', gap: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: k === i ? c.primarySoft : 'transparent' }}>
                  <Text v="smallStrong" muted style={{ width: 22 }}>
                    {k + 1}
                  </Text>
                  <Text v={k === i ? 'bodyStrong' : 'body'} style={{ flex: 1 }}>
                    {s.title}
                  </Text>
                  {marks.has(s.id) ? <Icon name="bookmark" size={16} color={c.primary} /> : null}
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
