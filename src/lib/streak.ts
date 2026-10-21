// Daily streak with one "dinlenme hakkı" (rest day) per 7 days, so a single missed
// day doesn't wipe out weeks of work.
import { addDays, diffDays, type DateStr } from './dates';

export interface StreakInfo {
  current: number;
  best: number;
  activeToday: boolean;
  /** True when today is not yet active and the streak would break tonight. */
  atRisk: boolean;
  restDaysUsed: DateStr[];
}

/** Length of the streak ending at `end` (inclusive), allowing one rest day per 7 days. */
function runEndingAt(active: Set<DateStr>, end: DateStr, rest: DateStr[]): number {
  let count = 0;
  let d = end;
  let lastRest: DateStr | null = null;
  // Walk back while days are active, tolerating isolated misses spaced >= 7 days apart.
  for (;;) {
    if (active.has(d)) {
      count++;
    } else {
      const prev = addDays(d, -1);
      const canRest = count > 0 && active.has(prev) && (lastRest === null || diffDays(d, lastRest) >= 7);
      if (!canRest) break;
      lastRest = d;
      rest.push(d);
    }
    d = addDays(d, -1);
  }
  return count;
}

export function computeStreak(activeDates: DateStr[], today: DateStr): StreakInfo {
  const active = new Set(activeDates);
  const activeToday = active.has(today);
  const rest: DateStr[] = [];
  let current = 0;
  if (activeToday) current = runEndingAt(active, today, rest);
  else {
    const y = addDays(today, -1);
    // Yesterday active → streak alive; yesterday missed but day before active → today may still save it.
    if (active.has(y)) current = runEndingAt(active, y, rest);
    else if (active.has(addDays(today, -2))) {
      const r: DateStr[] = [];
      const run = runEndingAt(active, addDays(today, -2), r);
      // Using yesterday as a rest day must respect the 7-day spacing.
      const ok = r.every((x) => diffDays(x, y) >= 7);
      current = ok ? run : 0;
      if (ok) rest.push(y, ...r);
    }
  }
  // Best streak over the whole history.
  let best = current;
  const sorted = [...active].sort();
  for (const d of sorted) {
    if (active.has(addDays(d, 1))) continue;
    best = Math.max(best, runEndingAt(active, d, []));
  }
  return { current, best, activeToday, atRisk: !activeToday && current > 0, restDaysUsed: rest };
}
