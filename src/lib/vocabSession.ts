// Builds the vocabulary exercises for a set of new words (pure).
import type { Word } from '@/content/types';

import { lemmaCandidates, tokens } from './text';
import { sample, shuffle } from './rng';

export type VocabStep =
  | { kind: 'card'; word: Word }
  | { kind: 'tr2en'; word: Word; options: string[] }
  | { kind: 'en2tr'; word: Word; options: string[] }
  | { kind: 'gap'; word: Word; sentence: string; answer: string; options: string[] }
  | { kind: 'listen'; word: Word };

/** Finds the word (in any inflected form) inside its example sentence and blanks it. */
export function blankExample(w: Word): { sentence: string; answer: string } | null {
  const ex = w.ex;
  const head = w.en.toLowerCase();
  if (head.includes(' ')) {
    const idx = ex.toLowerCase().indexOf(head);
    if (idx >= 0) return { sentence: ex.slice(0, idx) + '___' + ex.slice(idx + head.length), answer: ex.slice(idx, idx + head.length) };
    // phrasal verbs with inflected verb: "gets up" → match first word lemma + rest
    const [first, ...rest] = head.split(' ');
    const toks = ex.split(/(\s+)/);
    for (let i = 0; i < toks.length; i++) {
      const clean = toks[i].replace(/[^A-Za-z']/g, '');
      if (clean && lemmaCandidates(clean).includes(first)) {
        const after = toks.slice(i + 1).join('').trimStart();
        const restStr = rest.join(' ');
        if (after.toLowerCase().startsWith(restStr)) {
          const before = toks.slice(0, i).join('');
          const answer = `${clean} ${after.slice(0, restStr.length)}`;
          return { sentence: `${before}___${after.slice(restStr.length)}`, answer };
        }
      }
    }
    return null;
  }
  for (const t of tokens(ex)) {
    if (t.toLowerCase() === head || lemmaCandidates(t).includes(head)) {
      const re = new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
      return { sentence: ex.replace(re, '___'), answer: t };
    }
  }
  return null;
}

function distractors(w: Word, pool: Word[], key: 'en' | 'tr', n: number, rnd: () => number): string[] {
  const samePos = pool.filter((p) => p.id !== w.id && p.pos === w.pos && p[key] !== w[key]);
  const other = pool.filter((p) => p.id !== w.id && p.pos !== w.pos && p[key] !== w[key]);
  const picked = sample(samePos, n, rnd);
  if (picked.length < n) picked.push(...sample(other, n - picked.length, rnd));
  return picked.map((p) => p[key]);
}

/**
 * Order: all cards first (introduce), then mixed practice so each word is met 3×:
 * meaning (TR→EN or EN→TR), gap-fill in context, and listen-and-type for half of them.
 */
export function buildVocabSteps(newWords: Word[], pool: Word[], rnd: () => number): VocabStep[] {
  const steps: VocabStep[] = newWords.map((word) => ({ kind: 'card', word }));
  const practice: VocabStep[] = [];
  newWords.forEach((word, i) => {
    if (i % 2 === 0) practice.push({ kind: 'tr2en', word, options: shuffle([word.en, ...distractors(word, pool, 'en', 3, rnd)], rnd) });
    else practice.push({ kind: 'en2tr', word, options: shuffle([word.tr, ...distractors(word, pool, 'tr', 3, rnd)], rnd) });
  });
  const second: VocabStep[] = [];
  newWords.forEach((word, i) => {
    const b = blankExample(word);
    if (b) {
      const opts = shuffle([b.answer, ...distractors(word, pool.filter((p) => p.pos === word.pos), 'en', 3, rnd)], rnd);
      second.push({ kind: 'gap', word, sentence: b.sentence, answer: b.answer, options: opts });
    } else second.push({ kind: 'en2tr', word, options: shuffle([word.tr, ...distractors(word, pool, 'tr', 3, rnd)], rnd) });
    if (i % 2 === 1 || newWords.length <= 6) second.push({ kind: 'listen', word });
  });
  return [...steps, ...shuffle(practice, rnd), ...shuffle(second, rnd)];
}
