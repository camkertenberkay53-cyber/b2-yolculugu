// "Bugün": today's core lesson, streak, extra blocks, locks and fast progress.
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Ring } from '@/components/Ring';
import { Button, Card, Icon, IconButton, Loading, Pill, ProgressBar, Row, Screen, SectionTitle, Text, type IconName } from '@/components/ui';
import { extrasToday, getKv, getSettings, secondsToday, setKv } from '@/db/repo';
import { useQuery } from '@/db/store';
import { formatTrDate, trAcc } from '@/lib/dates';
import type { DayRef } from '@/lib/program';
import { getWeek, topicTitle, wordsOfDay, weekInfo } from '@/services/content';
import { extraWeekOf, loadTodayPlan, nextExtraItem, type CoreBlock, type TodayPlan } from '@/services/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { bandColor, radius, space } from '@/theme/tokens';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return 'İyi geceler';
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

interface BlockInfo {
  key: CoreBlock;
  title: string;
  icon: IconName;
  subtitle: string;
  href: Href;
}

function coreBlocks(ref: DayRef, reviews: number): BlockInfo[] {
  const w = getWeek(ref.week);
  const d = w?.days[ref.day - 1];
  if (!d) return [];
  const words = wordsOfDay(ref.week, ref.day).length;
  const q = { week: String(ref.week), day: String(ref.day) };
  return [
    {
      key: 'vocab',
      title: 'Kelime',
      icon: 'albums',
      subtitle: `${words} yeni kelime${reviews ? ` + ${reviews} tekrar` : ''}`,
      href: { pathname: '/session/vocab', params: { mode: 'core', ...q } },
    },
    {
      key: 'grammar',
      title: 'Gramer',
      icon: 'construct',
      subtitle: d.grammar.part.title,
      href: { pathname: '/session/grammar', params: { mode: 'core', ...q } },
    },
    {
      key: 'passage',
      title: d.passage.mode === 'reading' ? 'Okuma' : 'Dinleme',
      icon: d.passage.mode === 'reading' ? 'book' : 'headset',
      subtitle: d.passage.title,
      href: { pathname: '/session/passage', params: { mode: 'core', id: d.passage.id, ...q } },
    },
    {
      key: 'output',
      title: d.output.type === 'writing' ? 'Yazma' : 'Konuşma',
      icon: d.output.type === 'writing' ? 'create' : 'mic',
      subtitle: d.output.task.title,
      href: {
        pathname: d.output.type === 'writing' ? '/session/writing' : '/session/speaking',
        params: { mode: 'core', id: d.output.task.id, ...q },
      },
    },
  ];
}

function BlockRow({ b, done, enabled, index }: { b: BlockInfo; done: boolean; enabled: boolean; index: number }) {
  const { c } = useTheme();
  return (
    <Animated.View entering={FadeInDown.delay(index * 60)}>
      <Pressable
        disabled={!enabled && !done}
        onPress={() => router.push(b.href)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          padding: space.md,
          borderRadius: radius.lg,
          backgroundColor: done ? c.successSoft : enabled ? c.bg : c.surface,
          borderWidth: enabled && !done ? 2 : 1,
          borderColor: done ? c.successSoft : enabled ? c.primary : c.border,
          opacity: pressed ? 0.85 : !enabled && !done ? 0.6 : 1,
        })}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: done ? c.success : enabled ? c.primary : c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={done ? 'checkmark' : enabled ? b.icon : 'lock-closed'} color={done || enabled ? '#FFFFFF' : c.textFaint} size={22} />
        </View>
        <View style={{ flex: 1 }}>
          <Text v="bodyStrong">{b.title}</Text>
          <Text v="small" muted numberOfLines={1}>
            {b.subtitle}
          </Text>
        </View>
        <Text v="caption" muted>
          {done ? 'tamam' : '~15 dk'}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function ExtraTile({ title, sub, icon, color, done, onPress }: { title: string; sub: string; icon: IconName; color: string; done: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ width: '48%', opacity: pressed ? 0.8 : 1 })}>
      <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.md, gap: 6, minHeight: 112 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={20} color="#FFFFFF" />
          </View>
          {done && <Icon name="checkmark-circle" color={c.success} size={20} />}
        </Row>
        <Text v="smallStrong">{title}</Text>
        <Text v="caption" muted numberOfLines={2}>
          {sub}
        </Text>
      </View>
    </Pressable>
  );
}

function Extras({ plan, doneKinds }: { plan: TodayPlan; doneKinds: string[] }) {
  const { c } = useTheme();
  const week = extraWeekOf(plan);
  const open = async (kind: 'passage' | 'speaking' | 'writing') => {
    const item = await nextExtraItem(kind, week);
    if (!item) return;
    const params = { mode: 'extra', id: item.id, week: String(item.week) };
    if (kind === 'passage') router.push({ pathname: '/session/passage', params });
    else if (kind === 'speaking') router.push({ pathname: '/session/speaking', params });
    else router.push({ pathname: '/session/writing', params });
  };
  return (
    <>
      <SectionTitle title="Ek bloklar" />
      <Text v="small" muted style={{ marginTop: -space.sm, marginBottom: space.md }}>
        İsteğe bağlı, her biri 20–30 dk. Ne kadar çok, o kadar hızlı B2.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'space-between' }}>
        <ExtraTile
          title="Tekrar Turu"
          sub={plan.reviewsOverflow ? `${plan.reviewsOverflow} birikmiş kart` : 'Zayıf kelimeleri pekiştir'}
          icon="repeat"
          color={c.b1}
          done={doneKinds.includes('review')}
          onPress={() => router.push({ pathname: '/session/vocab', params: { mode: 'review', week: String(week) } })}
        />
        <ExtraTile title="Ekstra Okuma/Dinleme" sub="Haftanın ek metinleri" icon="newspaper" color={c.a2} done={doneKinds.includes('passage')} onPress={() => void open('passage')} />
        <ExtraTile title="Konuşma Pratiği" sub="Ek konuşma görevleri" icon="mic" color={c.flame} done={doneKinds.includes('speaking')} onPress={() => void open('speaking')} />
        <ExtraTile title="Yazma Atölyesi" sub="Ek yazma ödevi" icon="create" color={c.b2} done={doneKinds.includes('writing')} onPress={() => void open('writing')} />
        <ExtraTile
          title="Zayıf Konu Takviyesi"
          sub="En çok hata yaptığın konu otomatik seçilir"
          icon="fitness"
          color={c.danger}
          done={doneKinds.includes('weak')}
          onPress={() => router.push({ pathname: '/session/grammar', params: { mode: 'weak' } })}
        />
        <ExtraTile title="Pasif Dinleme" sub="Dizi, podcast, video süreni kaydet" icon="headset" color={c.gold} done={false} onPress={() => router.push('/passive')} />
      </View>
    </>
  );
}

export default function Today() {
  const { c } = useTheme();
  const { data } = useQuery(async () => {
    const [plan, settings, secs, doneKinds] = await Promise.all([loadTodayPlan(), getSettings(), secondsToday(), extrasToday()]);
    return { plan, settings, secs, doneKinds };
  });
  const [showNext, setShowNext] = useState(false);
  const [lastDay, setLastDay] = useState<DayRef | null>(null);
  useFocusEffect(
    useCallback(() => {
      void (async () => {
        const pending = await getKv<DayRef | null>('summary.pending', null);
        setLastDay(await getKv<DayRef | null>('summary.last', null));
        if (pending) {
          await setKv('summary.pending', null);
          router.push({ pathname: '/summary', params: { week: String(pending.week), day: String(pending.day) } });
        }
      })();
    }, []),
  );
  if (!data) return <Loading />;
  const { plan, settings, secs, doneKinds } = data;
  const day = plan.day;
  const minutes = Math.round(secs / 60);
  const goal = settings.dailyGoalMin;
  const info = day ? weekInfo(day.week) : null;
  const band = info ? bandColor(c, info.band) : null;
  const blocks = day && plan.contentReady && !plan.isTest ? coreBlocks(day, plan.reviewsCore) : [];
  const doneCount = blocks.filter((b) => plan.blocks.has(b.key)).length;
  const firstOpen = blocks.findIndex((b) => !plan.blocks.has(b.key));
  const finishedToday = plan.completedToday > 0;
  const nextDayFresh = plan.lock.kind === 'open' && finishedToday && doneCount === 0;
  const showBlocks = plan.lock.kind === 'open' && (!nextDayFresh || showNext);
  const showExtras = finishedToday || plan.lock.kind === 'daily-limit' || plan.retakeBand !== null || !day;
  const weakHints = settings.placement && day && day.week <= 4 ? Object.keys(settings.placement.weak).filter((t) => t.startsWith('g')).slice(0, 3) : [];
  const levelLock = plan.retakeBand;

  return (
    <Screen contentStyle={{ paddingTop: space.xxl + space.lg }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text v="small" muted>
            {formatTrDate(plan.date, true)}
          </Text>
          <Text v="h1">
            {greeting()}
            {settings.name ? `, ${settings.name}` : ''} 👋
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/badges')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.warningSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 }}>
          <Text v="bodyStrong">🔥</Text>
          <Text v="bodyStrong" color={c.flame}>
            {plan.streak.current}
          </Text>
        </Pressable>
        <IconButton name="settings-outline" label="Ayarlar" onPress={() => router.push('/settings')} />
      </Row>

      {plan.streak.atRisk && (
        <Card tone="plain" style={{ marginTop: space.md, backgroundColor: c.warningSoft }}>
          <Text v="smallStrong" color={c.warning}>
            {plan.streak.current} günlük serin bugün bitmesin — kısa bir tekrar turu bile yeter.
          </Text>
        </Card>
      )}

      <Card style={{ marginTop: space.lg, gap: space.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text v="smallStrong">Bugünkü çalışma</Text>
          <Text v="smallStrong" color={minutes >= goal ? c.success : c.textMuted}>
            {minutes} / {goal} dk
          </Text>
        </Row>
        <ProgressBar value={minutes / goal} color={minutes >= goal ? c.success : c.primary} />
      </Card>

      {day && info && band && (
        <Card style={{ marginTop: space.lg, backgroundColor: band.soft }} onPress={() => router.push({ pathname: '/week/[week]', params: { week: String(day.week) } })}>
          <Row gap={space.lg}>
            <Ring value={plan.isTest ? 0 : doneCount / 4} size={72} color={band.fg} label={plan.isTest ? '7' : `${doneCount}/4`} />
            <View style={{ flex: 1, gap: 4 }}>
              <Row>
                <Pill label={info.band} fg="#FFFFFF" bg={band.fg} />
                <Text v="smallStrong" color={band.fg}>
                  Hafta {day.week} · {plan.isTest ? 'Tekrar & Sınav' : `Gün ${day.day}`}
                </Text>
              </Row>
              <Text v="h3" numberOfLines={2}>
                {info.grammar}
              </Text>
              <Text v="small" muted numberOfLines={1}>
                {info.theme}
              </Text>
            </View>
          </Row>
        </Card>
      )}

      {!day && !levelLock && (
        <Card tone="primary" style={{ marginTop: space.lg, gap: space.sm }}>
          <Text v="h2">Programı bitirdin! 🏆</Text>
          <Text muted>26 haftalık yolculuk tamam. Tekrar turları ve ek bloklarla seviyeni korumaya devam edebilirsin.</Text>
        </Card>
      )}

      {day && !plan.contentReady && (
        <Card style={{ marginTop: space.lg }}>
          <Text muted>Bu haftanın içeriği bu sürümde henüz yok.</Text>
        </Card>
      )}

      {levelLock && (
        <Card tone="primary" style={{ marginTop: space.lg, gap: space.md }}>
          <Row>
            <Icon name="lock-closed" color={c.primary} />
            <Text v="h3" style={{ flex: 1 }}>
              {levelLock === 'B2' ? 'B2 deneme sınavını geçince program tamamlanacak' : `${levelLock} sınavını geçince yeni seviye açılacak`}
            </Text>
          </Row>
          <Text v="small" muted>
            Sana özel tekrar planını tamamla, sonra sınavı tekrar al. Her konuda bir “Zayıf Konu Takviyesi” en az %60 başarıyla bitince işaretlenir.
          </Text>
          {plan.remedial.map((r) => (
            <Pressable key={r.topic} onPress={() => router.push({ pathname: '/session/grammar', params: { mode: 'weak', topic: r.topic } })}>
              <Row>
                <Icon name={r.done ? 'checkmark-circle' : 'ellipse-outline'} color={r.done ? c.success : c.primary} size={20} />
                <Text v="small" style={{ flex: 1 }}>
                  {topicTitle(r.topic)}
                </Text>
                {!r.done && <Icon name="chevron-forward" size={16} color={c.textFaint} />}
              </Row>
            </Pressable>
          ))}
          <Button
            title="Sınavı tekrar al"
            icon="refresh"
            disabled={!plan.canTakeExam}
            onPress={() => router.push({ pathname: '/exam/[id]', params: { id: `level-${levelLock.toLowerCase()}` } })}
          />
        </Card>
      )}

      {plan.lock.kind === 'daily-limit' && (
        <Card tone="primary" style={{ marginTop: space.lg, gap: 4 }}>
          <Text v="h3">Bugün {plan.completedToday} gün tamamladın — harika! 🎉</Text>
          <Text v="small" muted>
            Aralıklı tekrarın düzeni bozulmasın diye yeni gün yarın açılacak. Bu arada ek bloklarla devam edebilirsin.
          </Text>
          {lastDay ? (
            <Button
              title="Gün sonu özeti"
              kind="ghost"
              icon="sparkles"
              onPress={() => router.push({ pathname: '/summary', params: { week: String(lastDay.week), day: String(lastDay.day) } })}
            />
          ) : null}
        </Card>
      )}

      {nextDayFresh && !showNext && day && (
        <Animated.View entering={FadeInDown}>
          <Card tone="primary" style={{ marginTop: space.lg, gap: space.sm }}>
            <Text v="h2">Bugünün çekirdeği tamam! ✅</Text>
            <Text v="small" muted>
              İstersen ek bloklarla devam et ya da bir sonraki günü şimdi aç (günde en fazla 1 gün ileri gidilebilir).
            </Text>
            {lastDay ? (
              <Button
                title="Gün sonu özeti"
                kind="ghost"
                icon="sparkles"
                onPress={() => router.push({ pathname: '/summary', params: { week: String(lastDay.week), day: String(lastDay.day) } })}
              />
            ) : null}
            <Button title={plan.isTest ? 'Sınav gününü şimdi aç' : `Gün ${trAcc(day.day)} şimdi aç`} kind="secondary" icon="play-forward" onPress={() => setShowNext(true)} />
          </Card>
        </Animated.View>
      )}

      {plan.isTest && plan.lock.kind === 'open' && day && (!nextDayFresh || showNext) && (
        <Card style={{ marginTop: space.lg, gap: space.md }}>
          <Text v="h3">Haftanın tekrar ve sınav günü</Text>
          <Text v="small" muted>
            Önce Tekrar Turu ile kelimelerini tazele, sonra {plan.levelExam ? `${plan.levelExam} seviye sınavına` : 'haftalık teste'} gir.
          </Text>
          <Button title="Tekrar Turu" kind="secondary" icon="repeat" onPress={() => router.push({ pathname: '/session/vocab', params: { mode: 'review', week: String(day.week) } })} />
          <Button
            title={plan.levelExam ? `${plan.levelExam} Seviye Sınavı` : 'Haftalık testi başlat'}
            icon="school"
            onPress={() =>
              router.push({ pathname: '/exam/[id]', params: { id: plan.levelExam ? `level-${plan.levelExam.toLowerCase()}` : `week-${String(day.week).padStart(2, '0')}` } })
            }
          />
        </Card>
      )}

      {showBlocks && blocks.length > 0 && (
        <>
          <SectionTitle title="Çekirdek ders · ~60 dk" />
          <View style={{ gap: space.sm }}>
            {blocks.map((b, i) => (
              <BlockRow key={b.key} b={b} index={i} done={plan.blocks.has(b.key)} enabled={!plan.blocks.has(b.key) && i === firstOpen} />
            ))}
          </View>
        </>
      )}

      {weakHints.length > 0 && (
        <Card style={{ marginTop: space.lg, gap: space.sm }}>
          <Row>
            <Icon name="flag" color={c.warning} size={18} />
            <Text v="smallStrong">Seviye tespitine göre takviye önerisi</Text>
          </Row>
          {weakHints.map((t) => (
            <Pressable key={t} onPress={() => router.push({ pathname: '/session/grammar', params: { mode: 'weak', topic: t } })}>
              <Row>
                <Text v="small" style={{ flex: 1 }}>
                  • {topicTitle(t)}
                </Text>
                <Icon name="chevron-forward" size={16} color={c.textFaint} />
              </Row>
            </Pressable>
          ))}
        </Card>
      )}

      {showExtras ? (
        <Extras plan={plan} doneKinds={doneKinds} />
      ) : (
        <Card style={{ marginTop: space.xl }}>
          <Row>
            <Icon name="lock-closed-outline" color={c.textMuted} size={18} />
            <Text v="small" muted style={{ flex: 1 }}>
              Ek bloklar (Tekrar Turu, Konuşma Pratiği, Yazma Atölyesi…) bugünün çekirdeğini bitirince açılır.
            </Text>
          </Row>
        </Card>
      )}
    </Screen>
  );
}
