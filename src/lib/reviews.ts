// Spreads due review cards over days without overwhelming the learner after a break.
import { diffDays, type DateStr } from './dates';
import type { SrsCard } from './sm2';

/** Max review cards inside the daily core lesson; the rest go to "Tekrar Turu". */
export const CORE_REVIEW_CAP = 40;
/** Max review cards offered in one Tekrar Turu block. */
export const EXTRA_REVIEW_CAP = 60;

/** Priority: most overdue relative to its interval first, then weaker (lower EF) cards. */
export function reviewPriority(c: SrsCard, today: DateStr): number {
  const overdue = Math.max(0, diffDays(c.due, today));
  return overdue / Math.max(1, c.interval) + (2.5 - c.ef);
}

export function dueCards(cards: SrsCard[], today: DateStr): SrsCard[] {
  return cards
    .filter((c) => diffDays(c.due, today) >= 0)
    .sort((a, b) => reviewPriority(b, today) - reviewPriority(a, today) || a.wordId.localeCompare(b.wordId));
}

export interface ReviewPlan {
  core: SrsCard[];
  overflow: SrsCard[];
  totalDue: number;
}

/** `doneToday` = reviews already done today in core (so re-opening a lesson doesn't add more). */
export function planReviews(cards: SrsCard[], today: DateStr, doneToday = 0): ReviewPlan {
  const due = dueCards(cards, today);
  const room = Math.max(0, CORE_REVIEW_CAP - doneToday);
  return { core: due.slice(0, room), overflow: due.slice(room), totalDue: due.length };
}

/** Weakest learned cards (for Tekrar Turu when nothing is due). */
export function weakestCards(cards: SrsCard[], n: number): SrsCard[] {
  return [...cards]
    .filter((c) => c.lastReview)
    .sort((a, b) => a.ef - b.ef || b.lapses - a.lapses || a.interval - b.interval)
    .slice(0, n);
}
