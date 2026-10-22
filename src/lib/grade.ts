// Grades a learner response for any exercise type (pure, unit-tested).
import type { Exercise } from '@/content/types';

import { matches, normalize, typedVerdict, type Verdict } from './text';

export type Response = number | boolean | string | string[];

export interface GradeResult {
  correct: boolean;
  verdict: Verdict;
  /** Correct answer to show the learner. */
  expected: string;
}

/** Splits a sentence into word chips for "order" exercises (punctuation stays on the word). */
export function orderChips(sentence: string): string[] {
  return sentence.split(/\s+/).filter(Boolean);
}

export function expectedAnswer(e: Exercise): string {
  switch (e.type) {
    case 'mcq':
    case 'heading':
    case 'vic':
      return e.options[e.answer];
    case 'gap':
    case 'fix':
    case 'kwt':
      return e.answers[0];
    case 'order':
      return e.answer;
    case 'tf':
      return e.answer ? 'Doğru' : 'Yanlış';
    case 'dict':
      return e.answer;
  }
}

export function grade(e: Exercise, r: Response): GradeResult {
  const expected = expectedAnswer(e);
  const res = (ok: boolean, verdict: Verdict = ok ? 'correct' : 'wrong'): GradeResult => ({ correct: ok, verdict, expected });
  switch (e.type) {
    case 'mcq':
    case 'heading':
    case 'vic':
      return res(r === e.answer);
    case 'tf':
      return res(r === e.answer);
    case 'gap':
    case 'kwt':
    case 'fix':
      return res(typeof r === 'string' && matches(r, e.answers));
    case 'order': {
      const s = Array.isArray(r) ? r.join(' ') : String(r);
      return res(normalize(s) === normalize(e.answer) || e.alts.some((a) => normalize(a) === normalize(s)));
    }
    case 'dict': {
      const v = typeof r === 'string' ? typedVerdict(r, [e.answer]) : 'wrong';
      return res(v !== 'wrong', v);
    }
  }
}
