// Note editor: title, body, tags, optional link to a word or a grammar topic.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

import { Button, Chip, Field, Icon, IconButton, Row, Screen, Text } from '@/components/ui';
import { deleteNote, getNote, saveNote, type Note } from '@/db/repo';
import { allWords, curriculum, topicTitle, word } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function NoteEdit() {
  const { c } = useTheme();
  const p = useLocalSearchParams<{ id?: string; linkKind?: string; linkId?: string; title?: string }>();
  const [title, setTitle] = useState(p.title ?? '');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState('');
  const [link, setLink] = useState<{ kind: Note['linkKind']; id: string | null }>({ kind: (p.linkKind as Note['linkKind']) ?? null, id: p.linkId ?? null });
  const [picker, setPicker] = useState(false);
  const [lq, setLq] = useState('');

  useEffect(() => {
    if (!p.id) return;
    void getNote(Number(p.id)).then((n) => {
      if (!n) return;
      setTitle(n.title);
      setBody(n.body);
      setTags(n.tags.join(', '));
      setLink({ kind: n.linkKind, id: n.linkId });
    });
  }, [p.id]);

  const results = useMemo(() => {
    const q = lq.trim().toLowerCase();
    if (q.length < 2) return [];
    const ws = allWords.filter((w) => w.en.toLowerCase().startsWith(q)).slice(0, 8).map((w) => ({ kind: 'word' as const, id: w.id, label: `${w.en} — ${w.tr}` }));
    const gs = curriculum
      .flatMap((w) => w.parts.map((part, i) => ({ kind: 'grammar' as const, id: `g${String(w.week).padStart(2, '0')}.${i + 1}`, label: `H${w.week}: ${part}` })))
      .filter((g) => g.label.toLowerCase().includes(q))
      .slice(0, 8);
    return [...ws, ...gs];
  }, [lq]);

  const save = async () => {
    if (!title.trim() && !body.trim()) return router.back();
    await saveNote({
      id: p.id ? Number(p.id) : undefined,
      title: title.trim() || body.trim().split('\n')[0].slice(0, 60),
      body: body.trim(),
      tags: tags.split(/[,#\s]+/).filter(Boolean),
      linkKind: link.kind,
      linkId: link.id,
    });
    router.back();
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: p.id ? 'Notu düzenle' : 'Yeni not',
          headerRight: () =>
            p.id ? (
              <IconButton
                name="trash-outline"
                label="Sil"
                color={c.danger}
                onPress={() =>
                  Alert.alert('Not silinsin mi?', '', [
                    { text: 'Vazgeç', style: 'cancel' },
                    {
                      text: 'Sil',
                      style: 'destructive',
                      onPress: async () => {
                        await deleteNote(Number(p.id));
                        router.back();
                      },
                    },
                  ])
                }
              />
            ) : null,
        }}
      />
      <View style={{ gap: space.md }}>
        <Field value={title} onChangeText={setTitle} placeholder="Başlık" />
        <Field value={body} onChangeText={setBody} placeholder="Notun…" multiline style={{ minHeight: 180 }} />
        <Field value={tags} onChangeText={setTags} placeholder="Etiketler (virgülle): gramer, sınav" autoCapitalize="none" label="Etiketler" />
        <Text v="smallStrong">Bağlantı</Text>
        {link.kind && link.id ? (
          <Row>
            <Icon name="link" color={c.primary} size={18} />
            <Text v="body" style={{ flex: 1 }}>
              {link.kind === 'word' ? `Kelime: ${word(link.id)?.en ?? link.id}` : `Gramer: ${topicTitle(link.id)}`}
            </Text>
            <Pressable onPress={() => setLink({ kind: null, id: null })}>
              <Text v="smallStrong" color={c.danger}>
                Kaldır
              </Text>
            </Pressable>
          </Row>
        ) : picker ? (
          <View style={{ gap: space.sm }}>
            <Field value={lq} onChangeText={setLq} placeholder="Kelime ya da gramer konusu ara" autoCapitalize="none" />
            <ScrollView style={{ maxHeight: 240 }} keyboardShouldPersistTaps="handled">
              {results.map((r) => (
                <Pressable
                  key={`${r.kind}-${r.id}`}
                  onPress={() => {
                    setLink({ kind: r.kind, id: r.id });
                    setPicker(false);
                  }}
                  style={{ paddingVertical: 8 }}>
                  <Row>
                    <Icon name={r.kind === 'word' ? 'albums-outline' : 'construct-outline'} size={16} color={c.textMuted} />
                    <Text v="small">{r.label}</Text>
                  </Row>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : (
          <Chip label="Kelimeye / gramer konusuna bağla" icon="link" onPress={() => setPicker(true)} />
        )}
        <Button title="Kaydet" icon="checkmark" onPress={() => void save()} style={{ marginTop: space.lg }} />
      </View>
    </Screen>
  );
}
