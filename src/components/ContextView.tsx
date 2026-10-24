// The day's new words met in context first: a short dialogue / text, line by line,
// with the new words highlighted, audio per line and an optional Turkish translation.
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { VocabContext, Word } from '@/content/types';
import { lemmaCandidates } from '@/lib/text';
import { speakLong } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { SpeakButton } from './SpeakButton';
import { Button, Row, Text } from './ui';

/** Splits a sentence into chunks, marking the ones that belong to a new word. */
export function markWords(en: string, words: Word[]): { t: string; hit: boolean }[] {
  const heads = words.map((w) => w.en.toLowerCase().split(/\s+/));
  const parts = en.split(/(\s+)/);
  const out: { t: string; hit: boolean }[] = [];
  for (let i = 0; i < parts.length; i++) {
    const clean = parts[i].toLowerCase().replace(/[^a-z'-]/g, '');
    let hit = false;
    let span = 1;
    for (const h of heads) {
      if (!clean || !lemmaCandidates(clean).includes(h[0])) continue;
      // multi-word items: check the following words too (skipping whitespace chunks)
      const rest = h.slice(1);
      const ok = rest.every((p, k) => {
        const nxt = (parts[i + 2 * (k + 1)] ?? '').toLowerCase().replace(/[^a-z'-]/g, '');
        return lemmaCandidates(nxt).includes(p) || nxt === p;
      });
      if (ok) {
        hit = true;
        span = Math.max(span, h.length * 2 - 1);
      }
    }
    if (hit) {
      const chunk = parts.slice(i, i + span).join('');
      const m = /^([^A-Za-z]*)(.*?[A-Za-z])([^A-Za-z]*)$/.exec(chunk);
      if (m) {
        if (m[1]) out.push({ t: m[1], hit: false });
        out.push({ t: m[2], hit: true });
        if (m[3]) out.push({ t: m[3], hit: false });
      } else out.push({ t: chunk, hit: true });
      i += span - 1;
    } else out.push({ t: parts[i], hit: false });
  }
  return out;
}

export function ContextView({ context, words, onNext }: { context: VocabContext; words: Word[]; onNext: () => void }) {
  const { c } = useTheme();
  const [tr, setTr] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const marked = useMemo(() => context.lines.map((l) => markWords(l.en, words)), [context, words]);
  const speakers = [...new Set(context.lines.map((l) => l.speaker).filter(Boolean))];
  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 120 }}>
      <Text v="label" color={c.primary}>
        Kelimeler bağlamda
      </Text>
      <Text v="h1">{context.title}</Text>
      <Text v="small" muted>
        Bugünün yeni kelimeleriyle kısa bir {speakers.length ? 'diyalog' : 'metin'}. Önce dinle ve anlamaya çalış. Renkli kelimeleri birazdan tek tek inceleyeceğiz.
      </Text>
      <Row gap={space.sm}>
        <Button
          title={playing !== null ? 'Okunuyor…' : 'Hepsini dinle'}
          icon="play"
          small
          onPress={() => {
            setPlaying(0);
            void speakLong(
              context.lines.map((l) => l.en),
              { onParagraph: (i) => setPlaying(i), onDone: () => setPlaying(null) },
            );
          }}
        />
        <Button title={tr ? 'Türkçeyi gizle' : 'Türkçesini göster'} icon="language" kind="secondary" small onPress={() => setTr(!tr)} />
      </Row>
      <View style={{ gap: space.sm }}>
        {context.lines.map((l, i) => {
          const side = l.speaker && speakers.indexOf(l.speaker) % 2 === 1;
          return (
            <View
              key={i}
              style={{
                alignSelf: l.speaker ? (side ? 'flex-end' : 'flex-start') : 'stretch',
                maxWidth: l.speaker ? '88%' : '100%',
                backgroundColor: playing === i ? c.primarySoft : side ? c.surfaceAlt : c.surface,
                borderRadius: radius.lg,
                padding: space.md,
                gap: 4,
              }}>
              {l.speaker ? (
                <Text v="caption" color={c.primary}>
                  {l.speaker}
                </Text>
              ) : null}
              <Row center={false} gap={space.sm}>
                <Text v="en" style={{ flex: 1 }}>
                  {marked[i].map((p, k) =>
                    p.hit ? (
                      <Text key={k} v="en" color={c.primary} style={{ fontWeight: '700', backgroundColor: c.goldSoft }}>
                        {p.t}
                      </Text>
                    ) : (
                      p.t
                    ),
                  )}
                </Text>
                <SpeakButton text={l.en} size={16} />
              </Row>
              {tr ? (
                <Text v="small" muted>
                  {l.tr}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      <Button title={`Kelimeleri tek tek incele (${words.length})`} icon="arrow-forward" onPress={onNext} style={{ marginTop: space.md }} />
    </ScrollView>
  );
}
