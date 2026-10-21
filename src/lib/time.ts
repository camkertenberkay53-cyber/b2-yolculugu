// Study time tracking and "B2'ye kaç hafta" estimates.
import { addDays, diffDays, type DateStr } from './dates';
import { TOTAL_DAYS } from './program';

export const TARGET_HOURS = 350;
/** Gaps longer than this between interactions are not counted as study time. */
export const IDLE_LIMIT_MS = 3 * 60_000;

/**
 * Accumulates active time from interaction "ticks". Time between two ticks counts only
 * if the gap is below IDLE_LIMIT_MS; pausing (app in background) breaks the chain.
 */
export class ActiveTimer {
  private last: number | null = null;
  private total = 0;

  constructor(private idleLimit = IDLE_LIMIT_MS) {}

  start(now: number) {
    this.last = now;
  }

  tick(now: number) {
    if (this.last === null) {
      this.last = now;
      return;
    }
    const gap = now - this.last;
    if (gap > 0) this.total += Math.min(gap, this.idleLimit);
    this.last = now;
  }

  pause(now: number) {
    this.tick(now);
    this.last = null;
  }

  get running() {
    return this.last !== null;
  }

  /** Milliseconds counted so far (does not include the open interval). */
  get ms() {
    return this.total;
  }

  seconds(now?: number): number {
    let t = this.total;
    if (now !== undefined && this.last !== null) t += Math.min(Math.max(0, now - this.last), this.idleLimit);
    return Math.round(t / 1000);
  }
}

export interface DailyTime {
  date: DateStr;
  activeSec: number;
  passiveMin: number;
}

export function totalHours(days: DailyTime[]): { active: number; passive: number; total: number } {
  const active = days.reduce((s, d) => s + d.activeSec, 0) / 3600;
  const passive = days.reduce((s, d) => s + d.passiveMin, 0) / 60;
  return { active, passive, total: active + passive };
}

export function hoursBetween(days: DailyTime[], from: DateStr, to: DateStr): number {
  return days
    .filter((d) => diffDays(from, d.date) >= 0 && diffDays(d.date, to) >= 0)
    .reduce((s, d) => s + d.activeSec / 3600 + d.passiveMin / 60, 0);
}

export interface Estimate {
  /** Weeks until the remaining program days are done at the current pace. */
  weeksByProgram: number | null;
  /** Weeks until TARGET_HOURS at the current weekly hours. */
  weeksByHours: number | null;
  /** The larger of the two (both are needed for B2). */
  weeks: number | null;
  eta: DateStr | null;
  hoursPerWeek: number;
  daysPerWeek: number;
}

/**
 * Uses the last `windowDays` (default 14) to measure pace; for a younger program the
 * window shrinks to the days since start (min 3 days so the first day isn't extrapolated).
 */
export function estimate(opts: {
  today: DateStr;
  startDate: DateStr;
  completionDates: DateStr[];
  days: DailyTime[];
  windowDays?: number;
}): Estimate {
  const { today, startDate, completionDates, days } = opts;
  const age = Math.max(1, diffDays(startDate, today) + 1);
  const win = Math.max(3, Math.min(opts.windowDays ?? 14, age));
  const from = addDays(today, -(win - 1));
  const doneInWin = completionDates.filter((d) => diffDays(from, d) >= 0 && diffDays(d, today) >= 0).length;
  const daysPerWeek = (doneInWin / win) * 7;
  const hoursPerWeek = (hoursBetween(days, from, today) / win) * 7;
  const remainingDays = TOTAL_DAYS - completionDates.length;
  const remainingHours = Math.max(0, TARGET_HOURS - totalHours(days).total);
  const weeksByProgram = remainingDays <= 0 ? 0 : daysPerWeek > 0 ? remainingDays / daysPerWeek : null;
  const weeksByHours = remainingHours <= 0 ? 0 : hoursPerWeek > 0 ? remainingHours / hoursPerWeek : null;
  const weeks = weeksByProgram === null || weeksByHours === null ? null : Math.max(weeksByProgram, weeksByHours);
  return {
    weeksByProgram,
    weeksByHours,
    weeks,
    eta: weeks === null ? null : addDays(today, Math.ceil(weeks * 7)),
    hoursPerWeek,
    daysPerWeek,
  };
}
