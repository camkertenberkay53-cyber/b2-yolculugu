// Optional floating "Geri bildirim" tab (Ayarlar → Geri bildirim düğmesi, off by default).
// Tapping it opens a note form that remembers which screen the note is about.
import Constants from 'expo-constants';
import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addFeedbackNote, getSettings } from '@/db/repo';
import { useQuery } from '@/db/store';
import { screenLabel } from '@/lib/feedback';
import { showToast } from '@/services/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Button, Field, Icon, Row, Text } from './ui';

export function useCurrentRoute(): string {
  const path = usePathname();
  const params = useGlobalSearchParams();
  const q = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${Array.isArray(v) ? v.join(',') : v}`)
    .join('&');
  return q ? `${path}?${q}` : path;
}

export function FeedbackButton() {
  const { data: settings } = useQuery(getSettings);
  // The route hooks re-render on every navigation, so they only run while the tab is on.
  return settings?.feedbackButton ? <FeedbackTab /> : null;
}

function FeedbackTab() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const route = useCurrentRoute();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [screen, setScreen] = useState('');
  if (route.startsWith('/feedback')) return null;

  const save = async () => {
    await addFeedbackNote({ screen, text: text.trim(), version: Constants.expoConfig?.version ?? '?' });
    setText('');
    setOpen(false);
    showToast('Geri bildirim notu kaydedildi', 'Ayarlar → Geri bildirim notlarım', 'chatbubble-ellipses');
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Geri bildirim notu ekle"
        onPress={() => {
          setScreen(route);
          setOpen(true);
        }}
        style={({ pressed }) => ({
          position: 'absolute',
          right: 0,
          top: insets.top + 96,
          width: 34,
          height: 40,
          borderTopLeftRadius: 12,
          borderBottomLeftRadius: 12,
          backgroundColor: c.warning,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 1 : 0.8,
          zIndex: 50,
        })}>
        <Icon name="chatbubble-ellipses" size={18} color="#FFFFFF" />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <Pressable style={{ flex: 1, backgroundColor: c.overlay, justifyContent: 'center', padding: space.lg }} onPress={() => setOpen(false)}>
            <Pressable style={{ backgroundColor: c.bg, borderRadius: radius.xl, padding: space.lg, gap: space.md }}>
              <Row>
                <Icon name="chatbubble-ellipses" color={c.warning} />
                <Text v="h3" style={{ flex: 1 }}>
                  Geri bildirim notu
                </Text>
              </Row>
              <View style={{ backgroundColor: c.surface, borderRadius: radius.md, padding: space.sm }}>
                <Text v="caption" muted>
                  Ekran
                </Text>
                <Text v="small">{screenLabel(screen)}</Text>
              </View>
              <Field
                value={text}
                onChangeText={setText}
                multiline
                autoFocus
                style={{ minHeight: 110 }}
                placeholder="Ne oldu? Ne bekliyordun? (ör. “Tablo ekrandan taşıyor”, “Ses çalmadı”)"
              />
              <Row gap={space.sm}>
                <Button title="Tüm notlar" kind="ghost" small onPress={() => { setOpen(false); router.push('/feedback'); }} style={{ flex: 1 }} />
                <Button title="Kaydet" icon="checkmark" small disabled={!text.trim()} onPress={() => void save()} style={{ flex: 1 }} />
              </Row>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
