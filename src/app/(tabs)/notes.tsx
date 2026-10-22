// Notlarım: personal notes with tags, search and links to words / grammar topics.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, EmptyState, Field, Icon, IconButton, Loading, Row, Text } from '@/components/ui';
import { notes as loadNotes } from '@/db/repo';
import { useQuery } from '@/db/store';
import { formatTrShort } from '@/lib/dates';
import { lessonById, topicTitle, word } from '@/services/content';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function NotesTab() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { data } = useQuery(loadNotes);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const tags = useMemo(() => [...new Set((data ?? []).flatMap((n) => n.tags))].sort(), [data]);
  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return (data ?? []).filter(
      (n) => (!tag || n.tags.includes(tag)) && (!query || n.title.toLowerCase().includes(query) || n.body.toLowerCase().includes(query) || n.tags.some((t) => t.includes(query))),
    );
  }, [data, q, tag]);
  if (!data) return <Loading />;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FlatList
        data={list}
        keyExtractor={(n) => String(n.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.lg, paddingTop: insets.top + space.lg, paddingBottom: 100, gap: space.sm }}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.sm }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text v="h1">Notlarım</Text>
              <IconButton name="add" label="Yeni not" bg={c.primary} color={c.onPrimary} onPress={() => router.push('/notes/edit')} />
            </Row>
            <Field value={q} onChangeText={setQ} placeholder="Notlarda ara" autoCapitalize="none" />
            {tags.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                <Chip label="Tümü" selected={!tag} onPress={() => setTag(null)} />
                {tags.map((t) => (
                  <Chip key={t} label={`#${t}`} selected={tag === t} onPress={() => setTag(tag === t ? null : t)} />
                ))}
              </ScrollView>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="document-text-outline" title="Henüz not yok" text="Kelimeler, gramer kuralları ya da beğendiğin kalıplar için not al. Kelime ve gramer sayfalarından da not ekleyebilirsin." />
        }
        renderItem={({ item: n }) => (
          <Pressable onPress={() => router.push({ pathname: '/notes/edit', params: { id: String(n.id) } })} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
            <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.md, gap: 4 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text v="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                  {n.title || 'Başlıksız not'}
                </Text>
                <Text v="caption" muted>
                  {formatTrShort(n.updated.slice(0, 10))}
                </Text>
              </Row>
              {n.body ? (
                <Text v="small" muted numberOfLines={3}>
                  {n.body}
                </Text>
              ) : null}
              <Row style={{ flexWrap: 'wrap' }}>
                {n.linkKind && n.linkId ? (
                  <Row gap={4}>
                    <Icon name="link" size={14} color={c.primary} />
                    <Text v="caption" color={c.primary}>
                      {n.linkKind === 'word' ? (word(n.linkId)?.en ?? n.linkId) : n.linkKind === 'lesson' ? (lessonById(n.linkId)?.lesson.title ?? n.linkId) : topicTitle(n.linkId)}
                    </Text>
                  </Row>
                ) : null}
                {n.tags.map((t) => (
                  <Text key={t} v="caption" muted>
                    #{t}
                  </Text>
                ))}
              </Row>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}
