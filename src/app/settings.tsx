// Ayarlar: notifications, daily goal, theme, speech, optional API key, backup/restore.
import Constants from 'expo-constants';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { TimeStepper } from '@/components/TimeStepper';
import { Button, Card, Field, Icon, ListItem, Loading, Row, Screen, Segmented, SectionTitle, Text, ToggleRow } from '@/components/ui';
import { getKv, getSettings, setKv, updateSettings } from '@/db/repo';
import type { Settings } from '@/db/settings';
import { useQuery } from '@/db/store';
import { formatTrDate, today } from '@/lib/dates';
import { getApiKey, maskKey, setApiKey, testApiKey } from '@/services/ai';
import { exportBackup, pickBackup, restoreBackup, wipeAll } from '@/services/backup';
import { notificationPermission, requestNotificationPermission, rescheduleNotifications } from '@/services/notifications';
import { englishVoices, speak } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { APP_NAME } from '@/lib/brand';

export default function SettingsScreen() {
  const { c } = useTheme();
  const { data: s } = useQuery(getSettings);
  const { data: lastBackup } = useQuery(() => getKv<string | null>('lastBackup', null));
  const [perm, setPerm] = useState<boolean | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [keyMsg, setKeyMsg] = useState<string | null>(null);
  const [voices, setVoices] = useState<{ id: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    void notificationPermission().then(setPerm);
    void getApiKey().then(setKey);
    void englishVoices().then((v) => setVoices(v.map((x) => ({ id: x.identifier, name: `${x.name} (${x.language})` })).slice(0, 12)));
  }, []);

  if (!s) return <Loading />;

  const set = async (patch: Partial<Settings>) => {
    await updateSettings(patch);
    if ('reminderHour' in patch || 'reminderMinute' in patch || 'eveningHour' in patch || 'notifyDaily' in patch || 'notifyStreak' in patch || 'notifyWeekly' in patch)
      await rescheduleNotifications();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Ayarlar' }} />

      <SectionTitle title="Profil ve hedef" />
      <Card style={{ gap: space.md }}>
        <Field label="Adın" value={name ?? s.name} onChangeText={setName} onEndEditing={() => name !== null && void set({ name: name.trim() })} placeholder="İsteğe bağlı" />
        <Text v="smallStrong">Günlük hedef süre</Text>
        <Segmented
          value={s.dailyGoalMin}
          onChange={(dailyGoalMin) => void set({ dailyGoalMin })}
          options={[
            { label: '1 sa', value: 60 },
            { label: '1,5 sa', value: 90 },
            { label: '2 sa', value: 120 },
            { label: '3 sa', value: 180 },
          ]}
        />
        <Text v="caption" muted>
          60 dk çekirdek ders her gün zorunlu; fazlası ek bloklarla tamamlanır. Hedef ≈350 saat için günde ortalama 1,5–2 saat önerilir.
        </Text>
      </Card>

      <SectionTitle title="Bildirimler" />
      <Card style={{ gap: space.md }}>
        {perm === false && (
          <Button
            title="Bildirim iznini ver"
            icon="notifications"
            onPress={async () => {
              const ok = await requestNotificationPermission();
              setPerm(ok);
              if (ok) await rescheduleNotifications();
            }}
          />
        )}
        <ToggleRow title="Günlük hatırlatma" subtitle="Seçtiğin saatte" value={s.notifyDaily} onChange={(v) => void set({ notifyDaily: v })} />
        {s.notifyDaily && <TimeStepper hour={s.reminderHour} minute={s.reminderMinute} onChange={(h, m) => void set({ reminderHour: h, reminderMinute: m })} />}
        <ToggleRow title="Seri uyarısı" subtitle="O gün çalışmadıysan akşam hatırlatır" value={s.notifyStreak} onChange={(v) => void set({ notifyStreak: v })} />
        {s.notifyStreak && <TimeStepper hour={s.eveningHour} minute={0} onChange={(h) => void set({ eveningHour: h })} />}
        <ToggleRow title="Haftalık özet" subtitle="Pazar 19:30" value={s.notifyWeekly} onChange={(v) => void set({ notifyWeekly: v })} />
      </Card>

      <SectionTitle title="Görünüm" />
      <Card style={{ gap: space.md }}>
        <Segmented
          value={s.theme}
          onChange={(theme) => void set({ theme })}
          options={[
            { label: 'Sistem', value: 'system' },
            { label: 'Açık', value: 'light' },
            { label: 'Koyu', value: 'dark' },
          ]}
        />
        <ToggleRow title="Titreşimli geri bildirim" value={s.haptics} onChange={(v) => void set({ haptics: v })} />
      </Card>

      <SectionTitle title="Ses" />
      <Card style={{ gap: space.md }}>
        <Text v="smallStrong">Varsayılan okuma hızı</Text>
        <Segmented
          value={s.speechSpeed}
          onChange={(speechSpeed) => void set({ speechSpeed })}
          options={[
            { label: 'Normal', value: 'normal' },
            { label: 'Yavaş', value: 'slow' },
          ]}
        />
        <Text v="caption" muted>
          Uygulama Amerikan İngilizcesi öğretir; cümleler cihazın Amerikan (en-US) sesiyle okunur. Cihazında en-US ses yoksa telefonun ayarlarından “Metin okuma” bölümüne İngilizce (ABD) ses paketi ekleyebilirsin.
        </Text>
        <Button title="Sesi dene" kind="secondary" icon="volume-high" small onPress={() => void speak('Hello! This is how English sentences will sound in the app.')} />
        {voices.length > 1 && (
          <>
            <Text v="smallStrong">Ses seçimi</Text>
            {voices.map((v) => (
              <Pressable key={v.id} onPress={() => void set({ voiceId: v.id }).then(() => speak('Hello, nice to meet you.'))}>
                <Row style={{ paddingVertical: 6 }}>
                  <Icon name={s.voiceId === v.id ? 'radio-button-on' : 'radio-button-off'} size={18} color={c.primary} />
                  <Text v="small">{v.name}</Text>
                </Row>
              </Pressable>
            ))}
            {s.voiceId && (
              <Pressable onPress={() => void set({ voiceId: null })}>
                <Text v="caption" color={c.primary}>
                  Varsayılan sese dön
                </Text>
              </Pressable>
            )}
          </>
        )}
      </Card>

      <SectionTitle title="Yapay zekâ ile yazı düzeltme (isteğe bağlı)" />
      <Card style={{ gap: space.md }}>
        <Text v="small" muted>
          Kendi Claude API anahtarını girersen yazma ödevlerinde ayrıntılı düzeltme ve geri bildirim alabilirsin. Anahtar yalnızca bu cihazın güvenli deposunda saklanır; yedeklere ve başka hiçbir yere yazılmaz. Kullanım ücreti anahtar sahibine aittir.
        </Text>
        {key ? (
          <>
            <Row>
              <Icon name="key" color={c.success} size={18} />
              <Text v="smallStrong" style={{ flex: 1 }}>
                Kayıtlı anahtar: {maskKey(key)}
              </Text>
            </Row>
            <Row gap={space.sm}>
              <Button
                title="Test et"
                small
                kind="secondary"
                style={{ flex: 1 }}
                onPress={async () => {
                  setKeyMsg('Kontrol ediliyor…');
                  setKeyMsg((await testApiKey(key)).message);
                }}
              />
              <Button
                title="Sil"
                small
                kind="danger"
                style={{ flex: 1 }}
                onPress={async () => {
                  await setApiKey(null);
                  setKey(null);
                  setKeyMsg('Anahtar silindi.');
                }}
              />
            </Row>
          </>
        ) : (
          <>
            <Field value={keyInput} onChangeText={setKeyInput} placeholder="sk-ant-…" autoCapitalize="none" autoCorrect={false} secureTextEntry />
            <Button
              title="Kaydet"
              small
              disabled={keyInput.trim().length < 20}
              onPress={async () => {
                setKeyMsg('Kontrol ediliyor…');
                const r = await testApiKey(keyInput);
                if (r.ok || r.offline) {
                  await setApiKey(keyInput);
                  setKey(keyInput.trim());
                  setKeyInput('');
                }
                setKeyMsg(r.ok ? 'Anahtar kaydedildi ✅' : r.offline ? 'Kaydedildi; internet olmadığı için test edilemedi.' : `Kaydedilmedi: ${r.message}`);
              }}
            />
          </>
        )}
        {keyMsg ? (
          <Text v="small" muted>
            {keyMsg}
          </Text>
        ) : null}
      </Card>

      <SectionTitle title="Geri bildirim" />
      <Card style={{ gap: space.sm }}>
        <ToggleRow
          title="Geri bildirim düğmesi"
          subtitle="Her ekranın sağında not alma düğmesi"
          value={s.feedbackButton}
          onChange={(v) => void set({ feedbackButton: v })}
        />
        <ListItem icon="chatbubble-ellipses-outline" title="Geri bildirim gönder" subtitle="Notlarını gör, paylaş ya da dışa aktar" onPress={() => router.push('/feedback')} />
      </Card>

      <SectionTitle title="Yedekleme" />
      <Card style={{ gap: space.md }}>
        <Text v="small" muted>
          Tüm ilerlemeni (kelimeler, tekrar programı, süreler, yazılar, notlar, sınavlar) tek bir dosyaya aktar. Dosyayı Google Drive, iCloud Dosyalar ya da e-postana kaydet; telefon değişirse ya da uygulamayı silip yeniden kurarsan “İçe aktar” ile geri yükle.
        </Text>
        {lastBackup ? (
          <Text v="caption" muted>
            Son yedek: {formatTrDate(lastBackup)}
          </Text>
        ) : (
          <Text v="caption" color={c.warning}>
            Henüz yedek almadın.
          </Text>
        )}
        <Button
          title="Dışa aktar (yedek al)"
          icon="cloud-upload-outline"
          loading={busy}
          onPress={async () => {
            setBusy(true);
            try {
              await exportBackup();
              await setKv('lastBackup', today());
            } catch (e) {
              Alert.alert('Yedek alınamadı', e instanceof Error ? e.message : String(e));
            } finally {
              setBusy(false);
            }
          }}
        />
        <Button
          title="İçe aktar (geri yükle)"
          kind="secondary"
          icon="cloud-download-outline"
          onPress={async () => {
            try {
              const picked = await pickBackup();
              if (!picked) return;
              const sm = picked.summary;
              Alert.alert(
                'Yedek geri yüklensin mi?',
                `${sm.exportedAt ? formatTrDate(sm.exportedAt.slice(0, 10)) + ' tarihli yedek. ' : ''}${sm.completedDays} gün, ${sm.words} kelime, ${sm.notes} not, ${sm.minutes} dk çalışma.\n\nBu cihazdaki mevcut ilerleme yedektekiyle DEĞİŞTİRİLECEK.`,
                [
                  { text: 'Vazgeç', style: 'cancel' },
                  {
                    text: 'Geri yükle',
                    style: 'destructive',
                    onPress: async () => {
                      await restoreBackup(picked.backup);
                      await rescheduleNotifications();
                      Alert.alert('Tamam', 'İlerlemen geri yüklendi.');
                    },
                  },
                ],
              );
            } catch (e) {
              Alert.alert('Geri yüklenemedi', e instanceof Error ? e.message : String(e));
            }
          }}
        />
      </Card>

      <SectionTitle title="Hakkında" />
      <Card padded={false} style={{ paddingHorizontal: space.lg }}>
        <ListItem title="Gizlilik politikası" icon="shield-checkmark-outline" onPress={() => router.push('/privacy')} />
        <ListItem title="Kaynaklar ve atıflar" icon="information-circle-outline" onPress={() => router.push('/about')} />
        <ListItem title="Seviye tespit sınavını tekrar çöz" icon="speedometer-outline" onPress={() => router.push({ pathname: '/exam/[id]', params: { id: 'placement' } })} />
      </Card>
      <Text v="caption" muted center style={{ marginTop: space.lg }}>
        {APP_NAME} v{Constants.expoConfig?.version ?? '1.0.0'}
      </Text>
      <View style={{ marginTop: space.xl }}>
        <Button
          title="Tüm ilerlemeyi sıfırla"
          kind="ghost"
          onPress={() =>
            Alert.alert('Emin misin?', 'Tüm ilerleme, notlar ve yazılar silinecek. Önce yedek almanı öneririz.', [
              { text: 'Vazgeç', style: 'cancel' },
              {
                text: 'Sıfırla',
                style: 'destructive',
                onPress: () =>
                  Alert.alert('Son onay', 'Bu işlem geri alınamaz.', [
                    { text: 'Vazgeç', style: 'cancel' },
                    {
                      text: 'Evet, sıfırla',
                      style: 'destructive',
                      onPress: async () => {
                        await wipeAll();
                        router.replace('/onboarding');
                      },
                    },
                  ]),
              },
            ])
          }
        />
      </View>
    </Screen>
  );
}
