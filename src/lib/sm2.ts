// SM-2 spaced repetition (Wozniak, 1990) with the app's three answer buttons:
// Bilmiyorum → q=1, Zor → q=3, Kolay → q=5.
import { addDays, diffDays, type DateStr } from './dates';

export type Grade = 'again' | 'hard' | 'easy';

export const GRADE_Q: Record<Grade, number> = { again: 1, hard: 3, easy: 5 };

export interface SrsCard {
  wordId: string;
  ef: number;
  interval: number;
  reps: number;
  due: DateStr;
  lapses: number;
  lastReview: DateStr | null;
  introduced: DateStr;
}

export const MIN_EF = 1.3;
export const START_EF = 2.5;
export const MAX_INTERVAL = 365;

export function newCard(wordId: string, today: DateStr): SrsCard {
  return { wordId, ef: START_EF, interval: 0, reps: 0, due: today, lapses: 0, lastReview: null, introduced: today };
}

export function nextEf(ef: number, q: number): number {
  const v = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  return Math.max(MIN_EF, Math.round(v * 1000) / 1000);
}

/**
 * Applies one review. Failed cards (q < 3) restart with a 1-day interval and are
 * also repeated within the same session by the caller (see `needsRelearn`).
 */
export function review(card: SrsCard, grade: Grade, today: DateStr): SrsCard {
  const q = GRADE_Q[grade];
  const ef = nextEf(card.ef, q);
  let reps: number;
  let interval: number;
  let lapses = card.lapses;
  if (q < 3) {
    reps = 0;
    interval = 1;
    if (card.reps > 0) lapses += 1;
  } else {
    reps = card.reps + 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 6;
    else interval = Math.round(card.interval * ef);
    // A "Zor" answer should not jump as far as an "Kolay" one.
    if (q === 3 && reps > 2) interval = Math.max(card.interval + 1, Math.round(card.interval * 1.2));
    // Reviewing late but remembering is evidence of a stronger memory: give partial credit.
    const late = card.lastReview ? Math.max(0, diffDays(card.due, today)) : 0;
    if (q === 5 && late > 0 && reps > 2) interval = Math.round(interval + late / 2);
  }
  interval = Math.min(MAX_INTERVAL, Math.max(1, interval));
  return { ...card, ef, reps, interval, lapses, lastReview: today, due: addDays(today, interval) };
}

export function needsRelearn(grade: Grade): boolean {
  return grade === 'again';
}

export function isDue(card: SrsCard, today: DateStr): boolean {
  return diffDays(card.due, today) >= 0;
}

/** 0..1 — how well a card is known (used for "zayıf kelimeler" and stats). */
export function strength(card: SrsCard): number {
  if (card.reps === 0) return 0;
  return Math.min(1, card.interval / 30);
}
