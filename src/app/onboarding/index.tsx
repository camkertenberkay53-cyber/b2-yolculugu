// First launch: welcome → how it works → placement test → goal & reminder time → notifications.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TimeStepper } from '@/components/TimeStepper';
import { Button, Card, Field, Icon, Row, Segmented, Text, type IconName } from '@/components/ui';
import { getSettings, updateSettings } from '@/db/repo';
import type { PlacementResult } from '@/db/settings';
import { today } from '@/lib/dates';
import { getExam, topicTitle } from '@/services/content';
import { requestNotificationPermission, rescheduleNotifications } from '@/services/notifications';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Step = 'welcome' | 'how' | 'placement' | 'result' | 'goal' | 'notify';

const SKILL_NAMES: Record<string, string> = { vocab: 'Kelime bilgisi', grammar: 'Gramer', reading: 'Okuma', listening: 'Dinleme', writing: 'Yazma', speaking: 'Konuşma' };

function Feature({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const { c } = useTheme();
  return (
    <Row center={false} gap={space.md} style={{ marginBottom: space.md }}>
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color={c.primary} size={20} />
      </View>
      <View style={{ flex: 1 }}>
        <Text v="bodyStrong">{title}</Text>
        <Text v="small" muted>
          {text}
        </Text>
      </View>
    </Row>
  );
}

export default function Onboarding() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(90);
  const [hour, setHour] = useState(19);
  const [minute, setMinute] = useState(0);
  const [placement, setPlacement] = useState<PlacementResult | null>(null);

  // Returning from the placement exam screen.
  useFocusEffect(
    useCallback(() => {
      if (step !== 'placement') return;
      void getSettings().then((s) => {
        if (s.placement) {
          setPlacement(s.placement);
          setStep('result');
        }
      });
    }, [step]),
  );

  const finish = async (notify: boolean) => {
    if (notify) await requestNotificationPermission();
    await updateSettings({
      onboarded: true,
      name: name.trim(),
      startDate: today(),
      dailyGoalMin: goal,
      reminderHour: hour,
      reminderMinute: minute,
      eveningHour: Math.min(23, Math.max(hour + 2, 21)),
    });
    await rescheduleNotifications();
    router.replace('/');
  };

  const hasPlacement = !!getExam('placement');

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ padding: space.xl, paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xxl, flexGrow: 1 }}
      keyboardShouldPersistTaps="handled">
      {step === 'welcome' && (
        <Animated.View entering={FadeIn.duration(500)} style={{ flex: 1, justifyContent: 'space-between', gap: space.xl }}>
          <View style={{ gap: space.lg, marginTop: space.xxl }}>
            <View style={{ width: 88, height: 88, borderRadius: 24, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Text v="display" color={c.onPrimary}>
                B2
              </Text>
            </View>
            <Text v="display">B2 Yolculuğu’na hoş geldin</Text>
            <Text v="body" muted>
              26 haftada A2’den B2’ye. Her gün 60 dakikalık bir çekirdek ders, istediğin kadar ek pratik ve tamamen çevrimdışı.
            </Text>
          </View>
          <View style={{ gap: space.md }}>
            <Field value={name} onChangeText={setName} placeholder="Adın (isteğe bağlı)" />
            <Button title="Başlayalım" icon="arrow-forward" onPress={() => setStep('how')} />
          </View>
        </Animated.View>
      )}

      {step === 'how' && (
        <Animated.View entering={FadeInDown} style={{ gap: space.lg }}>
          <Text v="h1">Nasıl çalışır?</Text>
          <Feature icon="albums" title="Kelime · 15 dk" text="Her gün 15–17 yeni kelime ve akıllı aralıklı tekrar (SM-2)." />
          <Feature icon="construct" title="Gramer · 15 dk" text="Türkçe anlatım ve anında geri bildirimli alıştırmalar." />
          <Feature icon="book" title="Okuma / Dinleme · 15 dk" text="Haftanın temasında özgün metinler, normal ve yavaş okuma." />
          <Feature icon="mic" title="Yazma / Konuşma · 15 dk" text="Gün aşırı yazma ödevi ya da telaffuz kontrollü konuşma." />
          <Feature icon="trophy" title="Haftalık test ve seviye sınavları" text="Her haftanın 7. günü test; 4, 16 ve 26. haftalarda seviye sınavı." />
          <Card tone="primary">
            <Text v="small">
              Önce kısa bir seviye tespit sınavı (≈15 dk) yapacağız. Program yine 1. haftadan başlar; zayıf alanların not edilir ve ilk haftalarda takviye önerilir.
            </Text>
          </Card>
          <Button
            title={hasPlacement ? 'Seviye tespit sınavına başla' : 'Devam'}
            icon="speedometer"
            onPress={() => {
              if (hasPlacement) {
                setStep('placement');
                router.push({ pathname: '/exam/[id]', params: { id: 'placement' } });
              } else setStep('goal');
            }}
          />
          {hasPlacement && <Button title="Şimdilik atla" kind="ghost" onPress={() => setStep('goal')} />}
        </Animated.View>
      )}

      {step === 'placement' && (
        <View style={{ gap: space.lg, marginTop: space.xxl }}>
          <Text v="h2">Seviye tespit sınavı</Text>
          <Text muted>Sınavı tamamladığında buraya döneceksin.</Text>
          <Button title="Sınava dön" onPress={() => router.push({ pathname: '/exam/[id]', params: { id: 'placement' } })} />
          <Button title="Atla" kind="ghost" onPress={() => setStep('goal')} />
        </View>
      )}

      {step === 'result' && placement && (
        <Animated.View entering={FadeInDown} style={{ gap: space.lg }}>
          <Text v="h1">Sonucun</Text>
          <Card tone="primary" style={{ gap: 4 }}>
            <Text v="display" color={c.primary}>
              %{placement.score}
            </Text>
            <Text v="h3">Tahmini seviye: {placement.level}</Text>
          </Card>
          {Object.keys(placement.weak).length > 0 ? (
            <Card style={{ gap: space.sm }}>
              <Text v="h3">Takviye edilecek alanlar</Text>
              {Object.keys(placement.weak).map((t) => (
                <Row key={t}>
                  <Icon name="flag" size={16} color={c.warning} />
                  <Text v="small">{t.startsWith('skill:') ? (SKILL_NAMES[t.slice(6)] ?? t) : topicTitle(t)}</Text>
                </Row>
              ))}
              <Text v="caption" muted>
                Bu konular ilk haftalarda “Zayıf Konu Takviyesi” ve öneri kartlarında öne çıkacak.
              </Text>
            </Card>
          ) : (
            <Text muted>Belirgin bir zayıf alan çıkmadı — harika bir başlangıç!</Text>
          )}
          <Button title="Devam" onPress={() => setStep('goal')} />
        </Animated.View>
      )}

      {step === 'goal' && (
        <Animated.View entering={FadeInDown} style={{ gap: space.lg }}>
          <Text v="h1">Günlük hedefin</Text>
          <Text muted>Günde 1–3 saat arası çalışabilirsin. 60 dk çekirdek ders her gün; gerisi ek bloklar.</Text>
          <Segmented
            value={goal}
            onChange={setGoal}
            options={[
              { label: '1 sa', value: 60 },
              { label: '1,5 sa', value: 90 },
              { label: '2 sa', value: 120 },
              { label: '3 sa', value: 180 },
            ]}
          />
          <Card style={{ gap: 4 }}>
            <Text v="smallStrong">Bu tempoyla</Text>
            <Text v="small" muted>
              Haftada ≈{Math.round((goal * 7) / 60)} saat. 350 saatlik hedefe ≈{Math.ceil(350 / ((goal * 7) / 60))} haftada ulaşırsın (pasif dinleme bunu kısaltır).
            </Text>
          </Card>
          <Text v="h3" style={{ marginTop: space.md }}>
            Hatırlatma saati
          </Text>
          <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, alignItems: 'center' }}>
            <TimeStepper
              hour={hour}
              minute={minute}
              onChange={(h, m) => {
                setHour(h);
                setMinute(m);
              }}
            />
          </View>
          <Button title="Devam" onPress={() => setStep('notify')} />
        </Animated.View>
      )}

      {step === 'notify' && (
        <Animated.View entering={FadeInDown} style={{ gap: space.lg }}>
          <Text v="h1">Hatırlatmalar</Text>
          <Feature icon="alarm" title="Günlük hatırlatma" text={`Her gün ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}’da dersin hazır olduğunu söyleriz.`} />
          <Feature icon="flame" title="Seri uyarısı" text="O gün çalışmadıysan akşam serin bozulmadan haber veririz." />
          <Feature icon="stats-chart" title="Haftalık özet" text="Pazar akşamı haftanın özetini gösteririz." />
          <Button title="Bildirimlere izin ver ve başla" icon="notifications" onPress={() => void finish(true)} />
          <Button title="Bildirimsiz devam et" kind="ghost" onPress={() => void finish(false)} />
        </Animated.View>
      )}
    </ScrollView>
  );
}
