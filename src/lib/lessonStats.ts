// Lesson metrics: example counts, structure and estimated reading time (used by the
// QC script and shown in the app).
import type { Lesson, LessonSection } from '@/content/types';

export interface SectionStats {
  words: number;
  /** `> English — Türkçe` example lines. */
  examples: number;
  /** Example lines without a Turkish translation. */
  untranslated: number;
  wrong: number;
  right: number;
  tableRows: number;
  bullets: number;
  chips: number;
  /** `## ` subheadings. */
  headings: number;
  /** Examples under each `## ` subheading (in order). */
  examplesPerHeading: number[];
}

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

export function sectionStats(s: LessonSection): SectionStats {
  const st: SectionStats = { words: 0, examples: 0, untranslated: 0, wrong: 0, right: 0, tableRows: 0, bullets: 0, chips: 0, headings: 0, examplesPerHeading: [] };
  const lines = s.body.split('\n');
  for (const raw of lines) {
    const l = raw.trim();
    st.words += (l.replace(/\*\*|==/g, '').match(WORD) ?? []).length;
    if (l.startsWith('## ')) {
      st.headings++;
      st.examplesPerHeading.push(0);
    } else if (l.startsWith('> ')) {
      st.examples++;
      if (!l.includes(' — ')) st.untranslated++;
      if (st.examplesPerHeading.length) st.examplesPerHeading[st.examplesPerHeading.length - 1]++;
    } else if (l.startsWith('✗ ')) st.wrong++;
    else if (l.startsWith('✓ ')) st.right++;
    else if (/^\|.*\|$/.test(l) && !/^[|\s:-]+$/.test(l)) st.tableRows++;
    else if (/^(- |\d+\. )/.test(l)) st.bullets++;
    else if (l.startsWith('~ ')) st.chips += l.slice(2).split(';').filter((x) => x.trim()).length;
  }
  for (const c of s.checks) st.words += (('q' in c ? c.q : '') + ' ' + c.exp).split(/\s+/).length;
  return st;
}

export interface LessonStats extends SectionStats {
  checks: number;
  checkSections: number;
  minutes: number;
}

/**
 * Estimated study time: reading the bilingual text (~200 words/min), plus listening to /
 * repeating each example (~5 s) and answering each mini check (~20 s).
 */
export function lessonStats(l: Lesson): LessonStats {
  const total: LessonStats = { words: 0, examples: 0, untranslated: 0, wrong: 0, right: 0, tableRows: 0, bullets: 0, chips: 0, headings: 0, examplesPerHeading: [], checks: 0, checkSections: 0, minutes: 0 };
  for (const s of l.sections) {
    const st = sectionStats(s);
    total.words += st.words;
    total.examples += st.examples;
    total.untranslated += st.untranslated;
    total.wrong += st.wrong;
    total.right += st.right;
    total.tableRows += st.tableRows;
    total.bullets += st.bullets;
    total.chips += st.chips;
    total.headings += st.headings;
    total.checks += s.checks.length;
    if (s.kind === 'check') total.checkSections++;
  }
  total.minutes = total.words / 200 + (total.examples + total.right) * (5 / 60) + total.checks * (20 / 60);
  return total;
}
