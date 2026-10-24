// Program position, day locks and level gates. Pure functions over the user's history.
import { addDays, diffDays, type DateStr } from './dates';

export const WEEKS = 26;
export const DAYS_PER_WEEK = 7;
export const STUDY_DAYS = 6;
export const TOTAL_DAYS = WEEKS * DAYS_PER_WEEK;
/** Max program days that can be completed on one calendar day (= at most 1 day ahead). */
export const MAX_DAYS_PER_DATE = 2;
export const PASS_MARK = 70;

export type LevelBand = 'A2' | 'B1' | 'B2';

/** Week whose 7th day is the level exam for the band. */
export const LEVEL_EXAM_WEEK: Record<LevelBand, number> = { A2: 4, B1: 16, B2: 26 };

export interface DayRef {
  week: number;
  day: number;
}

export interface Completion extends DayRef {
  date: DateStr;
}

export interface LevelExamState {
  taken: boolean;
  passed: boolean;
  best: number;
  /** Remedial plan finished since the last failed attempt → retake allowed. */
  retakeReady: boolean;
}

export interface ProgramHistory {
  completions: Completion[];
  levelExams: Partial<Record<LevelBand, LevelExamState>>;
}

export type LockReason =
  | { kind: 'open' }
  | { kind: 'done' }
  | { kind: 'previous'; need: DayRef }
  | { kind: 'daily-limit' }
  | { kind: 'level'; band: LevelBand };

export const dayIndex = (r: DayRef) => (r.week - 1) * DAYS_PER_WEEK + (r.day - 1);
export const fromIndex = (i: number): DayRef => ({ week: Math.floor(i / DAYS_PER_WEEK) + 1, day: (i % DAYS_PER_WEEK) + 1 });
export const dayKey = (r: DayRef) => `${r.week}-${r.day}`;

export function isTestDay(r: DayRef): boolean {
  return r.day === DAYS_PER_WEEK;
}

export function levelExamFor(r: DayRef): LevelBand | null {
  if (r.day !== DAYS_PER_WEEK) return null;
  return (Object.keys(LEVEL_EXAM_WEEK) as LevelBand[]).find((b) => LEVEL_EXAM_WEEK[b] === r.week) ?? null;
}

/** The band whose level exam must be passed before this week opens. */
export function gateFor(week: number): LevelBand | null {
  if (week > LEVEL_EXAM_WEEK.B1) return 'B1';
  if (week > LEVEL_EXAM_WEEK.A2) return 'A2';
  return null;
}

export function completedSet(h: ProgramHistory): Set<string> {
  return new Set(h.completions.map(dayKey));
}

/** First day (in program order) that is not yet completed; null when the program is finished. */
export function currentDay(h: ProgramHistory): DayRef | null {
  const done = completedSet(h);
  for (let i = 0; i < TOTAL_DAYS; i++) {
    const r = fromIndex(i);
    if (!done.has(dayKey(r))) return r;
  }
  return null;
}

export function completionsOn(h: ProgramHistory, date: DateStr): number {
  return h.completions.filter((c) => c.date === date).length;
}

export function lockState(h: ProgramHistory, r: DayRef, today: DateStr): LockReason {
  const done = completedSet(h);
  if (done.has(dayKey(r))) return { kind: 'done' };
  const idx = dayIndex(r);
  for (let i = 0; i < idx; i++) {
    const p = fromIndex(i);
    if (!done.has(dayKey(p))) return { kind: 'previous', need: p };
  }
  const gate = gateFor(r.week);
  if (gate && !h.levelExams[gate]?.passed) return { kind: 'level', band: gate };
  if (completionsOn(h, today) >= MAX_DAYS_PER_DATE) return { kind: 'daily-limit' };
  return { kind: 'open' };
}

export function isOpen(h: ProgramHistory, r: DayRef, today: DateStr): boolean {
  return lockState(h, r, today).kind === 'open';
}

/** Can the level exam (day 7 of weeks 4/16/26) be (re)taken? */
export function canTakeLevelExam(h: ProgramHistory, band: LevelBand, today: DateStr): boolean {
  const r = { week: LEVEL_EXAM_WEEK[band], day: DAYS_PER_WEEK };
  const st = h.levelExams[band];
  if (!st?.taken) return isOpen(h, r, today);
  if (st.passed) return false;
  return st.retakeReady;
}

/**
 * The level exam that blocks the learner right now: taken but not passed, with every
 * program day before it done (A2/B1 gate the next band; B2 keeps the program open).
 */
export function pendingLevelExam(h: ProgramHistory): LevelBand | null {
  const cur = currentDay(h);
  if (!cur) return h.levelExams.B2?.passed ? null : 'B2';
  const gate = gateFor(cur.week);
  return gate && !h.levelExams[gate]?.passed ? gate : null;
}

export function weekComplete(h: ProgramHistory, week: number): boolean {
  const done = completedSet(h);
  for (let d = 1; d <= DAYS_PER_WEEK; d++) if (!done.has(dayKey({ week, day: d }))) return false;
  return true;
}

export function weekProgress(h: ProgramHistory, week: number): number {
  const done = completedSet(h);
  let n = 0;
  for (let d = 1; d <= DAYS_PER_WEEK; d++) if (done.has(dayKey({ week, day: d }))) n++;
  return n / DAYS_PER_WEEK;
}

/**
 * Pace relative to the plan (1 program day per calendar day from the start date).
 * Positive = ahead, negative = behind (in program days).
 */
export function scheduleDelta(h: ProgramHistory, startDate: DateStr, today: DateStr): number {
  const elapsed = Math.max(0, diffDays(startDate, today)) + 1;
  const expected = Math.min(TOTAL_DAYS, elapsed);
  return h.completions.length - expected;
}

/** Date the program would end if one program day is done per calendar day from today. */
export function plannedEnd(h: ProgramHistory, today: DateStr): DateStr {
  const remaining = TOTAL_DAYS - h.completions.length;
  return addDays(today, Math.max(0, remaining - 1));
}
