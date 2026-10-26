// Geri bildirim notlarım: the tester's notes, with export (share as text or file).
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { Stack } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { Alert, Platform, Share, View } from 'react-native';

import { Button, Card, EmptyState, Icon, IconButton, Loading, Row, Screen, Text } from '@/components/ui';
import { deleteFeedbackNote, feedbackNotes } from '@/db/repo';
import { useQuery } from '@/db/store';
import { today } from '@/lib/dates';
import { feedbackReport, screenLabel } from '@/lib/feedback';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function FeedbackScreen() {
  const { c } = useTheme();
  const { data: notes } = useQuery(feedbackNotes);
  if (!notes) return <Loading />;
  const report = () => feedbackReport(notes, { version: Constants.expoConfig?.version ?? '?', platform: Platform.OS, os: String(Platform.Version) });

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Geri bildirim notlarım' }} />
      <Text v="small" muted style={{ marginBottom: space.md }}>
        Bir sorun ya da önerin varsa not al; not, hangi ekranda yazıldığıyla birlikte kaydedilir. Ekranın sağında not düğmesi istersen Ayarlar → Geri bildirim düğmesi’ni aç. Notlarını buradan paylaşabilir ya da dosya olarak dışa aktarabilirsin.
      </Text>
      {notes.length ? (
        <>
          <Row gap={space.sm}>
            <Button title="Metin olarak paylaş" icon="share-social" small onPress={() => void Share.share({ message: report() })} style={{ flex: 1 }} />
            <Button
              title="Dosya olarak dışa aktar"
              icon="download"
              kind="secondary"
              small
              onPress={async () => {
                try {
                  const file = new File(Paths.cache, `ingilizce-a2-b2-geri-bildirim-${today()}.txt`);
                  if (file.exists) file.delete();
                  file.create();
                  file.write(report());
                  await Sharing.shareAsync(file.uri, { mimeType: 'text/plain', dialogTitle: 'Geri bildirim notları', UTI: 'public.plain-text' });
                } catch (e) {
                  Alert.alert('Dışa aktarılamadı', e instanceof Error ? e.message : String(e));
                }
              }}
              style={{ flex: 1 }}
            />
          </Row>
          <View style={{ gap: space.sm, marginTop: space.lg }}>
            {notes.map((n) => (
              <Card key={n.id} style={{ gap: 4 }}>
                <Row>
                  <Icon name="chatbubble-ellipses-outline" size={16} color={c.warning} />
                  <Text v="caption" muted style={{ flex: 1 }}>
                    {n.at.slice(0, 16).replace('T', ' ')} · v{n.version}
                  </Text>
                  <IconButton
                    name="trash-outline"
                    label="Notu sil"
                    onPress={() =>
                      Alert.alert('Not silinsin mi?', undefined, [
                        { text: 'Vazgeç', style: 'cancel' },
                        { text: 'Sil', style: 'destructive', onPress: () => void deleteFeedbackNote(n.id) },
                      ])
                    }
                  />
                </Row>
                <Text v="caption" color={c.primary}>
                  {screenLabel(n.screen)}
                </Text>
                <Text v="body">{n.text}</Text>
              </Card>
            ))}
          </View>
        </>
      ) : (
        <EmptyState icon="chatbubble-ellipses-outline" title="Henüz not yok" text="Bir ekranda sorun görünce sağdaki turuncu düğmeye dokunarak not alabilirsin." />
      )}
    </Screen>
  );
}
