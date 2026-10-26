// Orchestrates program progress: today's plan, block completion, day completion, badges.
import type { Skill } from '@/content/types';
import {
  activeDates,
  allCards,
  awardBadges,
  badges as earnedBadgeMap,
  completeBlock,
  completeDay,
  counts,
  dailyTimes,
  extrasCount,
  getBlocks,
  getHistory,
  getRemedialPlan,
  getSettings,
  reviewsDoneToday,
  seenItems,
  setKv,
  speakingCount,
} from '@/db/repo';
import { flushBackground } from '@/db/store';
import { newlyEarned, type BadgeDef } from '@/lib/badges';
import { today, type DateStr } from '@/lib/dates';
import {
  canTakeLevelExam,
  currentDay,
  isTestDay,
  levelExamFor,
  lockState,
  pendingLevelExam,
  type DayRef,
  type LevelBand,
  type LockReason,
  type ProgramHistory,
} from '@/lib/program';
import { planReviews } from '@/lib/reviews';
import { computeStreak, type StreakInfo } from '@/lib/streak';
import { totalHours } from '@/lib/time';

import { getWeek, hasWeek, passagesOfWeek, speakingTasksOfWeek, writingTasksOfWeek } from './content';
import { rescheduleNotifications } from './notifications';
import { showToast } from './toast';

export type CoreBlock = 'vocab' | 'grammar' | 'passage' | 'output';
export const CORE_BLOCKS: CoreBlock[] = ['vocab', 'grammar', 'passage', 'output'];

export interface TodayPlan {
  date: DateStr;
  history: ProgramHistory;
  day: DayRef | null;
  lock: LockReason;
  blocks: Set<string>;
  coreDone: boolean;
  isTest: boolean;
  levelExam: LevelBand | null;
  /** Level exam taken but not passed that blocks the program (remedial plan + retake). */
  retakeBand: LevelBand | null;
  canTakeExam: boolean;
  remedial: { topic: string; done: boolean }[];
  reviewsCore: number;
  reviewsOverflow: number;
  streak: StreakInfo;
  /** Content for this week is bundled. */
  contentReady: boolean;
  completedToday: number;
}

export async function loadTodayPlan(): Promise<TodayPlan> {
  const date = today();
  const [history, cards, doneReviews, dates] = await Promise.all([getHistory(), allCards(), reviewsDoneToday(date), activeDates()]);
  const day = currentDay(history);
  const lock = day ? lockState(history, day, date) : ({ kind: 'done' } as LockReason);
  const blocks = day ? await getBlocks(day.week, day.day) : new Set<string>();
  const isTest = day ? isTestDay(day) : false;
  const levelExam = day ? levelExamFor(day) : null;
  const retakeBand = pendingLevelExam(history);
  const examBand = levelExam ?? retakeBand;
  const remedial = examBand ? await getRemedialPlan(examBand) : [];
  const plan = planReviews(cards, date, doneReviews);
  const coreDone = isTest ? false : CORE_BLOCKS.every((b) => blocks.has(b));
  const completedToday = history.completions.filter((c) => c.date === date).length;
  return {
    date,
    history,
    day,
    lock,
    blocks,
    coreDone,
    isTest,
    levelExam,
    retakeBand,
    canTakeExam: examBand ? canTakeLevelExam(history, examBand, date) : false,
    remedial,
    reviewsCore: plan.core.length,
    reviewsOverflow: plan.overflow.length,
    streak: computeStreak(dates, date),
    contentReady: day ? hasWeek(day.week) : true,
    completedToday,
  };
}

/** Marks a core block done; when all four are done the program day is completed. */
export async function finishBlock(ref: DayRef, block: CoreBlock | 'test'): Promise<{ dayCompleted: boolean; badges: BadgeDef[] }> {
  await flushBackground();
  await completeBlock(ref.week, ref.day, block);
  const blocks = await getBlocks(ref.week, ref.day);
  let dayCompleted = false;
  if (block === 'test' || CORE_BLOCKS.every((b) => blocks.has(b))) {
    await completeDay(ref.week, ref.day);
    dayCompleted = true;
    if (block !== 'test') {
      // "Gün sonu özeti" opens from the Bugün screen once the session closes.
      await setKv('summary.pending', ref);
      await setKv('summary.last', ref);
    }
  }
  const badges = await checkBadges();
  await rescheduleNotifications();
  return { dayCompleted, badges };
}

export async function checkBadges(): Promise<BadgeDef[]> {
  const [history, c, days, dates, have, speakings, extras] = await Promise.all([
    getHistory(),
    counts(),
    dailyTimes(),
    activeDates(),
    earnedBadgeMap(),
    speakingCount(),
    extrasCount(),
  ]);
  const hours = totalHours(days);
  const streak = computeStreak(dates, today());
  const levelPassed = (Object.keys(history.levelExams) as LevelBand[]).filter((b) => history.levelExams[b]?.passed);
  const earned = newlyEarned(
    {
      completedDays: history.completions.length,
      streakBest: streak.best,
      wordsLearned: c.words,
      totalHours: hours.total,
      passiveHours: hours.passive,
      writings: c.writings,
      speakings,
      weeklyTests: c.tests,
      perfectTests: c.perfectTests,
      levelPassed,
      extraBlocks: extras,
      notes: c.notes,
    },
    have.keys(),
  );
  await awardBadges(earned.map((b) => b.id));
  for (const b of earned) showToast(`Yeni rozet: ${b.title}`, b.desc, b.icon);
  return earned;
}

export async function startDate(): Promise<DateStr> {
  const s = await getSettings();
  return s.startDate ?? today();
}

export function weekTitle(week: number): string {
  const w = getWeek(week);
  return w ? w.grammarTitle : '';
}

export const SKILL_TR: Record<Skill, string> = {
  vocab: 'Kelime',
  grammar: 'Gramer',
  reading: 'Okuma',
  listening: 'Dinleme',
  writing: 'Yazma',
  speaking: 'Konuşma',
};

export type ExtraKind = 'review' | 'passage' | 'speaking' | 'writing' | 'weak';

/** Week whose content the extra blocks use: the last studied week (or the current one). */
export function extraWeekOf(plan: Pick<TodayPlan, 'history' | 'day'>): number {
  const last = plan.history.completions[plan.history.completions.length - 1];
  return Math.max(1, last?.week ?? plan.day?.week ?? 1);
}

/**
 * Next unused extra item of a kind (rotates through the week's pool; when the week's pool
 * is exhausted it falls back to the least recently seen item of earlier weeks).
 */
export async function nextExtraItem(kind: 'passage' | 'speaking' | 'writing', week: number): Promise<{ id: string; week: number } | null> {
  const seen = await seenItems();
  for (let w = week; w >= 1; w--) {
    const ids =
      kind === 'passage'
        ? passagesOfWeek(w).filter((p) => !p.core).map((p) => p.passage.id)
        : kind === 'speaking'
          ? speakingTasksOfWeek(w).filter((t) => !t.core).map((t) => t.task.id)
          : writingTasksOfWeek(w).filter((t) => !t.core).map((t) => t.task.id);
    const fresh = ids.find((id) => !seen.has(id));
    if (fresh) return { id: fresh, week: w };
  }
  // everything seen: start again from the current week
  const again =
    kind === 'passage'
      ? passagesOfWeek(week).find((p) => !p.core)?.passage.id
      : kind === 'speaking'
        ? speakingTasksOfWeek(week).find((t) => !t.core)?.task.id
        : writingTasksOfWeek(week).find((t) => !t.core)?.task.id;
  return again ? { id: again, week } : null;
}
