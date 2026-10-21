// Pasif Dinleme: log outside-the-app listening in one tap + level-based suggestions.
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Button, Card, Chip, Field, Icon, Loading, Pill, Row, Screen, SectionTitle, Text } from '@/components/ui';
import { PASSIVE_KINDS, PASSIVE_SUGGESTIONS } from '@/content/passive';
import { addPassive, deletePassive, getHistory, passiveLogs } from '@/db/repo';
import { useQuery } from '@/db/store';
import { formatTrShort } from '@/lib/dates';
import { currentDay } from '@/lib/program';
import { checkBadges } from '@/services/progress';
import { rescheduleNotifications } from '@/services/notifications';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const QUICK = [15, 30, 45, 60, 90];

export default function PassiveScreen() {
  const { c } = useTheme();
  const { data } = useQuery(async () => {
    const [logs, h] = await Promise.all([passiveLogs(30), getHistory()]);
    return { logs, week: currentDay(h)?.week ?? 26 };
  });
  const [kind, setKind] = useState<string>(PASSIVE_KINDS[0]);
  const [title, setTitle] = useState('');
  const [custom, setCustom] = useState('');
  const [saved, setSaved] = useState<number | null>(null);
  if (!data) return <Loading />;
  const band = data.week <= 4 ? 'A2' : data.week <= 16 ? 'B1' : 'B2';
  const sugg = PASSIVE_SUGGESTIONS[band];

  const log = async (min: number) => {
    if (!(min > 0 && min <= 600)) return;
    await addPassive(min, kind, title.trim() || undefined);
    setSaved(min);
    setCustom('');
    await checkBadges();
    await rescheduleNotifications();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Pasif Dinleme' }} />
      <Text v="small" muted>
        Uygulama dışında İngilizce dizi, podcast ya da video izlediysen süresini tek dokunuşla ekle. Toplam çalışma süresine ve B2 tahminine eklenir.
      </Text>
      <View style={{ gap: space.md, marginTop: space.lg }}>
        <Row style={{ flexWrap: 'wrap' }}>
          {PASSIVE_KINDS.map((k) => (
            <Chip key={k} label={k} selected={kind === k} onPress={() => setKind(k)} />
          ))}
        </Row>
        <Field value={title} onChangeText={setTitle} placeholder="Ne izledin/dinledin? (isteğe bağlı)" />
        <Row style={{ flexWrap: 'wrap' }} gap={space.sm}>
          {QUICK.map((m) => (
            <Button key={m} title={`+${m} dk`} small full={false} kind="secondary" onPress={() => void log(m)} />
          ))}
        </Row>
        <Row>
          <View style={{ flex: 1 }}>
            <Field value={custom} onChangeText={setCustom} placeholder="Başka süre (dk)" keyboardType="number-pad" />
          </View>
          <Button title="Ekle" small full={false} onPress={() => void log(Number(custom))} disabled={!Number(custom)} />
        </Row>
        {saved ? (
          <Row>
            <Icon name="checkmark-circle" color={c.success} />
            <Text v="smallStrong" color={c.success}>
              {saved} dakika eklendi.
            </Text>
          </Row>
        ) : null}
      </View>

      <SectionTitle title={`${band} seviyesi için öneriler`} />
      <Card tone="primary" style={{ marginBottom: space.md }}>
        <Text v="small">{sugg.tip}</Text>
      </Card>
      {sugg.items.map((s) => (
        <View key={s.title} style={{ paddingVertical: space.sm, gap: 2 }}>
          <Row>
            <Text v="bodyStrong" style={{ flex: 1 }}>
              {s.title}
            </Text>
            <Pill label={s.kind} fg={c.textMuted} bg={c.surfaceAlt} />
          </Row>
          <Text v="small" muted>
            {s.note}
          </Text>
        </View>
      ))}
      <Text v="caption" muted style={{ marginTop: space.sm }}>
        Bu içerikler genel önerilerdir; erişim ülkeye ve platforma göre değişebilir.
      </Text>

      <SectionTitle title="Son kayıtlar" />
      {data.logs.length === 0 && (
        <Text v="small" muted>
          Henüz kayıt yok.
        </Text>
      )}
      {data.logs.map((l) => (
        <Pressable
          key={l.id}
          onLongPress={() =>
            Alert.alert('Kayıt silinsin mi?', `${l.minutes} dk · ${l.kind}`, [
              { text: 'Vazgeç', style: 'cancel' },
              { text: 'Sil', style: 'destructive', onPress: () => void deletePassive(l.id) },
            ])
          }>
          <Row style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: c.border }}>
            <Text v="small" style={{ width: 56 }} muted>
              {formatTrShort(l.date)}
            </Text>
            <Text v="small" style={{ flex: 1 }} numberOfLines={1}>
              {l.title ? `${l.title} · ` : ''}
              {l.kind}
            </Text>
            <Text v="smallStrong">{l.minutes} dk</Text>
          </Row>
        </Pressable>
      ))}
      {data.logs.length > 0 && (
        <Text v="caption" muted style={{ marginTop: space.sm }}>
          Yanlış bir kaydı silmek için üzerine uzun bas.
        </Text>
      )}
    </Screen>
  );
}
