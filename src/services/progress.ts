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
  speakingCount,
} from '@/db/repo';
import { newlyEarned, type BadgeDef } from '@/lib/badges';
import { today, type DateStr } from '@/lib/dates';
import {
  canTakeLevelExam,
  currentDay,
  isTestDay,
  levelExamFor,
  lockState,
  type DayRef,
  type LevelBand,
  type LockReason,
  type ProgramHistory,
} from '@/lib/program';
import { planReviews } from '@/lib/reviews';
import { computeStreak, type StreakInfo } from '@/lib/streak';
import { totalHours } from '@/lib/time';

import { getWeek, hasWeek } from './content';
import { rescheduleNotifications } from './notifications';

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
  const gate = lock.kind === 'level' ? lock.band : null;
  const examBand = levelExam ?? gate;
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
  await completeBlock(ref.week, ref.day, block);
  const blocks = await getBlocks(ref.week, ref.day);
  let dayCompleted = false;
  if (block === 'test' || CORE_BLOCKS.every((b) => blocks.has(b))) {
    await completeDay(ref.week, ref.day);
    dayCompleted = true;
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
