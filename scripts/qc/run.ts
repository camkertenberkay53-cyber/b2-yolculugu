// Content quality control. Usage: npm run qc [-- --week 5] [-- --verbose]
// Fails (exit 1) on errors; warnings are reported but do not fail the run.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Band, CurriculumWeek, Exam, Exercise, Lesson, Passage, SectionKind, SpeakingTask, VocabContext, WeekContent, Word, WritingTask } from '../../src/content/types';
import { lessonStats, sectionStats } from '../../src/lib/lessonStats';
import { usEnglishIssues, usIpaIssues } from '../../src/lib/usEnglish';
import { lemmaCandidates, normalize, tokens, wordCount } from '../../src/lib/text';
import { compile } from '../content/build';
import { loadCurriculum, ROOT } from '../content/curriculum';
import { ALWAYS_KNOWN, LEVEL_RANK, loadLexicon, type RefLevel } from './lexicon';

interface Issue {
  level: 'error' | 'warn';
  where: string;
  msg: string;
}

const issues: Issue[] = [];
const err = (where: string, msg: string) => issues.push({ level: 'error', where, msg });
const warn = (where: string, msg: string) => issues.push({ level: 'warn', where, msg });

const args = process.argv.slice(2);
const onlyWeek = args.includes('--week') ? Number(args[args.indexOf('--week') + 1]) : null;
const verbose = args.includes('--verbose');
const drafts = args.flatMap((a, i) => (a === '--draft' ? [args[i + 1]] : []));

const DAILY_WORDS: Record<Band, number[]> = {
  A2: [17, 17, 17, 17, 16, 16],
  B1: [16, 16, 15, 15, 15, 15],
  B2: [17, 17, 17, 17, 16, 16],
};
const BAND_RANK: Record<Band, number> = { A2: 2, B1: 3, B2: 4 };
const READING_LEN: Record<Band, [number, number]> = { A2: [120, 180], B1: [180, 280], B2: [280, 400] };
const LISTENING_LEN: Record<Band, [number, number]> = { A2: [80, 130], B1: [120, 200], B2: [180, 280] };
const WRITING_LEN: Record<Band, [number, number]> = { A2: [35, 70], B1: [80, 130], B2: [140, 190] };
const COVERAGE_MIN = 0.9;
const EXTRA_MIN = { exercises: 80, passages: 12, writing: 6, speaking: 6 };
const TEST_MIN = 20;

const TR_HINT = /[çğıöşüÇĞİÖŞÜ]|\b(ve|bir|bu|için|ile|değil|cümle|fiil|olur|yani|çünkü|anlam|metinde|mi|mı|mu|mü|ya|ne|var|yok|ama|evet|hayır)\b|\w(sin|sın|sun|sün|siniz|sınız)\b|\w(yor|dır|dir|dur|ler|lar|mek|mak|nda|nde|maz|mez|da|de|ta|te|nir|rir|lir|lır|dı|di|du|dü|dık|dik|duk|dük)\b/;

const lex = loadLexicon();

// ---------- helpers ----------

function bandOfWeek(week: number): Band {
  return week <= 4 ? 'A2' : week <= 16 ? 'B1' : 'B2';
}

/** Lower-level reference words count as known (A2 band → A1; B1 → A1–A2; B2 → A1–B1). */
function knownByLevel(band: Band): Set<string> {
  const max = BAND_RANK[band] - 1;
  const s = new Set<string>(ALWAYS_KNOWN);
  for (const [w, l] of lex.min) if (LEVEL_RANK[l] <= max) s.add(w);
  return s;
}

function addWordForms(set: Set<string>, w: Word) {
  for (const part of [w.en, ...w.family.map((f) => f.replace(/\s*\(.*?\)\s*/g, ''))]) {
    for (const t of tokens(part)) set.add(t.toLowerCase());
  }
}

function isKnown(token: string, known: Set<string>): boolean {
  return lemmaCandidates(token).some((c) => known.has(c));
}

function coverage(text: string, known: Set<string>): { ratio: number; unknown: string[]; total: number } {
  // Proper nouns: capitalised tokens that are not sentence-initial, or that never
  // appear in lower case anywhere in the text and are not ordinary words.
  const sentences = text.split(/(?<=[.!?:"])\s+/);
  const lowerSeen = new Set(tokens(text).filter((t) => /^[a-z]/.test(t)).map((t) => t.toLowerCase()));
  let total = 0;
  const unknown: string[] = [];
  for (const s of sentences) {
    const toks = tokens(normalizeKeepCase(s));
    toks.forEach((t, i) => {
      if (i > 0 && /^[A-Z]/.test(t) && t !== 'I') return; // proper noun
      if (i === 0 && /^[A-Z]/.test(t) && !lowerSeen.has(t.toLowerCase()) && !isKnown(t, known) && text.includes(` ${t}`)) return;
      if (/^[A-Z]{2,}$/.test(t)) return; // acronyms
      total++;
      if (!isKnown(t, known)) unknown.push(t.toLowerCase());
    });
  }
  return { ratio: total ? 1 - unknown.length / total : 1, unknown, total };
}

function normalizeKeepCase(s: string): string {
  return s
    .replace(/[’]/g, "'")
    .replace(/\bwon't\b/gi, 'will not')
    .replace(/\bcan't\b/gi, 'can not')
    .replace(/n't\b/g, ' not')
    .replace(/'re\b/g, ' are')
    .replace(/'m\b/g, ' am')
    .replace(/'ve\b/g, ' have')
    .replace(/'ll\b/g, ' will')
    .replace(/'d\b/g, ' would');
}

function exerciseText(e: Exercise): string {
  switch (e.type) {
    case 'mcq':
      return `${e.q} ${e.options.join(' ')}`;
    case 'gap':
    case 'fix':
      return `${e.q} ${e.answers.join(' ')}`;
    case 'kwt':
      return `${e.q} ${e.prompt}`;
    case 'order':
      return e.answer;
    case 'tf':
      return e.q;
    case 'heading':
      return e.options.join(' ');
    case 'vic':
      return e.word;
    case 'dict':
      return e.answer;
  }
}

function questionKey(e: Exercise): string | null {
  switch (e.type) {
    case 'mcq':
      return `mcq:${normalize(e.q)}|${e.options.map((o) => normalize(o)).sort().join('|')}`;
    case 'gap':
    case 'fix':
    case 'kwt':
    case 'tf':
      return `${e.type}:${normalize(e.q)}`;
    case 'order':
      return `order:${normalize(e.answer)}`;
    default:
      return null;
  }
}

// ---------- checks ----------

function checkExercise(where: string, e: Exercise, week: number) {
  if (!e.exp || e.exp.length < 12) err(where, `${e.id}: explanation missing/too short`);
  else if (!TR_HINT.test(e.exp)) warn(where, `${e.id}: explanation may not be Turkish: "${e.exp.slice(0, 50)}"`);
  switch (e.type) {
    case 'mcq':
    case 'heading':
    case 'vic':
      if (e.answer < 0 || e.answer >= e.options.length) err(where, `${e.id}: answer index out of range`);
      if (e.options.length < 3 && e.type !== 'heading') warn(where, `${e.id}: only ${e.options.length} options`);
      break;
    case 'gap':
    case 'fix':
      if (!e.answers.length) err(where, `${e.id}: no accepted answer`);
      if (e.type === 'fix' && e.answers.some((a) => normalize(a) === normalize(e.q))) err(where, `${e.id}: "fix" answer equals the wrong sentence`);
      break;
    case 'kwt': {
      if (week < 11) err(where, `${e.id}: key word transformation is only allowed from week 11`);
      if (!e.answers.length) err(where, `${e.id}: no accepted answer`);
      for (const a of e.answers) {
        const n = wordCount(a);
        if (!normalize(a).split(' ').includes(e.key.toLowerCase())) err(where, `${e.id}: answer "${a}" does not contain key word ${e.key}`);
        if (n < 2 || n > 6) warn(where, `${e.id}: answer "${a}" has ${n} words (B2 First: 2–5)`);
      }
      break;
    }
    case 'order':
      if (wordCount(e.answer) < 3) err(where, `${e.id}: sentence too short to order`);
      break;
    case 'dict':
      if (wordCount(e.answer) < 3) warn(where, `${e.id}: dictation is very short`);
      break;
    case 'tf':
      break;
  }
}

function checkPassage(where: string, p: Passage, band: Band, known: Set<string>, opts: { core: boolean }) {
  const words = wordCount(p.text.join(' '));
  const [min, max] = (p.mode === 'reading' ? READING_LEN : LISTENING_LEN)[band];
  const lo = opts.core ? min : Math.round(min * 0.8);
  const hi = Math.round(max * 1.1);
  if (words < lo || words > hi) err(where, `${p.id} "${p.title}": ${p.mode} length ${words} words (target ${min}–${max})`);
  const cov = coverage(p.text.join(' '), known);
  if (cov.ratio < COVERAGE_MIN)
    err(where, `${p.id} "${p.title}": known-word coverage ${(cov.ratio * 100).toFixed(1)}% < 90% — unknown: ${[...new Set(cov.unknown)].slice(0, 25).join(', ')}`);
  else if (verbose) console.log(`  ${p.id} coverage ${(cov.ratio * 100).toFixed(1)}% unknown: ${[...new Set(cov.unknown)].join(', ')}`);
  const nq = p.questions.length;
  if (opts.core) {
    if (p.mode === 'reading' && (nq < 4 || nq > 6)) err(where, `${p.id}: reading needs 4–6 questions (has ${nq})`);
    if (p.mode === 'listening' && (nq < 4 || nq > 7)) err(where, `${p.id}: listening needs 4–7 questions incl. dictation (has ${nq})`);
    if (p.mode === 'listening' && !p.questions.some((q) => q.type === 'dict')) err(where, `${p.id}: listening needs a dictation item`);
  } else if (nq < 3) err(where, `${p.id}: needs at least 3 questions`);
  for (const q of p.questions) {
    checkExercise(where, q, 0);
    if (q.type === 'heading' && q.paragraph > p.text.length) err(where, `${q.id}: paragraph ${q.paragraph} does not exist`);
    if (q.type === 'vic' && !normalize(p.text.join(' ')).includes(normalize(q.word))) err(where, `${q.id}: word "${q.word}" not found in text`);
    if (q.type === 'dict' && !normalize(p.text.join(' ')).includes(normalize(q.answer))) err(where, `${q.id}: dictation sentence not in the text`);
    if (q.type === 'dict' && p.mode !== 'listening') err(where, `${q.id}: dictation only in listening`);
  }
}

function checkWriting(where: string, w: WritingTask, band: Band) {
  const [min, max] = WRITING_LEN[band];
  if (w.minWords < min - 5 || w.maxWords > max + 10) err(where, `${w.id}: word range ${w.minWords}-${w.maxWords} not suitable for ${band} (${min}–${max})`);
  const n = wordCount(w.model);
  if (n < w.minWords || n > w.maxWords) err(where, `${w.id}: model answer has ${n} words (task ${w.minWords}–${w.maxWords})`);
  if (w.checklist.length < 4) err(where, `${w.id}: checklist needs ≥4 items`);
  if (!TR_HINT.test(w.tr)) warn(where, `${w.id}: tr: should be Turkish`);
}

function checkSpeaking(where: string, s: SpeakingTask, band: Band) {
  if (s.kind === 'repeat' && s.items.length < 4) err(where, `${s.id}: repeat task needs ≥4 sentences`);
  if (s.kind !== 'repeat' && !s.model) err(where, `${s.id}: needs a model answer`);
  if (s.kind === 'opinion' && band === 'A2') warn(where, `${s.id}: opinion tasks are planned for B1+/B2`);
  if (!TR_HINT.test(s.tr)) warn(where, `${s.id}: tr: should be Turkish`);
}

// ---------- lessons ----------

const GRAMMAR_SECTIONS: SectionKind[] = ['intro', 'use', 'form', 'turkish', 'mistakes', 'tips', 'examples', 'check', 'summary', 'contrast'];
const MIN_LESSON_MINUTES = 10;

function lessonPlain(l: Lesson): string {
  return l.sections.map((s) => `${s.title}\n${s.body}`).join('\n');
}

function checkChecks(where: string, l: Lesson) {
  for (const s of l.sections.filter((x) => x.kind === 'check')) {
    if (s.checks.length < 2 || s.checks.length > 4) err(where, `${l.id} @${s.id}: mini check needs 2–3 questions (has ${s.checks.length})`);
    for (const e of s.checks) checkExercise(where, e, l.week);
  }
}

function checkGrammarLesson(where: string, l: Lesson) {
  const W = `${where} ${l.id}`;
  const kinds = new Set(l.sections.map((s) => s.kind));
  for (const k of GRAMMAR_SECTIONS) if (!kinds.has(k)) err(W, `missing section @${k}`);
  if (l.sections[0]?.kind !== 'intro') err(W, 'lesson must start with @intro');
  const st = lessonStats(l);
  if (st.checkSections < 2) err(W, `${st.checkSections} mini check box(es) (min 2, placed between sections)`);
  const last = l.sections[l.sections.length - 1];
  if (last?.kind === 'check') warn(W, 'lesson ends with a mini check; end with @summary/@contrast');
  const by = (k: SectionKind) => l.sections.filter((s) => s.kind === k).map(sectionStats);
  const sum = (xs: ReturnType<typeof sectionStats>[], f: (x: ReturnType<typeof sectionStats>) => number) => xs.reduce((a, x) => a + f(x), 0);
  const use = by('use');
  const useHeads = use.flatMap((x) => x.examplesPerHeading);
  if (useHeads.length < 2) err(W, `@use: ${useHeads.length} usage headings (each use needs its own "## " heading)`);
  useHeads.forEach((n, i) => n < 2 && err(W, `@use heading ${i + 1}: ${n} example(s) (min 2)`));
  if (sum(by('form'), (x) => x.tableRows) < 4) err(W, '@form: needs structure tables (min 4 table rows)');
  const tr = by('turkish');
  if (sum(tr, (x) => x.examples + x.right + x.wrong) < 3) err(W, '@turkish: needs ≥3 examples or ✗/✓ comparisons');
  const mis = by('mistakes');
  const wrong = sum(mis, (x) => x.wrong);
  const right = sum(mis, (x) => x.right);
  if (wrong < 5) err(W, `@mistakes: ${wrong} ✗ lines (min 5)`);
  if (right < wrong) err(W, `@mistakes: every ✗ needs a ✓ (${wrong} ✗, ${right} ✓)`);
  const tips = by('tips');
  if (sum(tips, (x) => x.bullets + x.chips + x.tableRows) < 4) err(W, '@tips: needs signal words / exceptions (min 4 items, list/chips/table)');
  const ex = sum(by('examples'), (x) => x.examples);
  if (ex < 12) err(W, `@examples: ${ex} example sentences (min 12)`);
  if (sum(by('contrast'), (x) => x.examples + x.tableRows + x.right) < 3) err(W, '@contrast: needs ≥3 examples or table rows');
  const summ = by('summary');
  if (sum(summ, (x) => x.bullets) < 5) err(W, `@summary: ${sum(summ, (x) => x.bullets)} bullet points (min 5)`);
  if (st.untranslated) err(W, `${st.untranslated} example line(s) without " — Türkçe" translation`);
  if (st.examples + st.right < 30) err(W, `${st.examples + st.right} example sentences in total (min 30)`);
  if (st.minutes < MIN_LESSON_MINUTES) err(W, `estimated reading time ${st.minutes.toFixed(1)} min (min ${MIN_LESSON_MINUTES})`);
  else if (st.minutes > 25) warn(W, `estimated reading time ${st.minutes.toFixed(1)} min is long (max ≈ 20)`);
  if (verbose) console.log(`  ${l.id}: ${st.minutes.toFixed(1)} min, ${st.words} words, ${st.examples} ex, ${st.checks} checks`);
  checkChecks(W, l);
}

function checkSkillLesson(where: string, l: Lesson) {
  const W = `${where} ${l.id}`;
  const kinds = new Set(l.sections.map((s) => s.kind));
  const st = lessonStats(l);
  const need: Record<Lesson['kind'], SectionKind[]> = {
    grammar: [],
    strategy: ['strategy'],
    writing: ['structure', 'phrases', 'linkers', 'analysis'],
    speaking: ['sound', 'drill', 'phrases'],
  };
  for (const k of need[l.kind]) if (!kinds.has(k)) err(W, `missing section @${k}`);
  const minWords = { grammar: 0, strategy: 150, writing: 320, speaking: 220 }[l.kind];
  if (st.words < minWords) err(W, `${st.words} words (min ${minWords} for a ${l.kind} lesson)`);
  if (st.untranslated) err(W, `${st.untranslated} example line(s) without " — Türkçe" translation`);
  if (l.kind === 'strategy' && st.examples < 2) err(W, `strategy lesson needs ≥2 examples (has ${st.examples})`);
  if (l.kind === 'writing') {
    const phrases = l.sections.filter((s) => s.kind === 'phrases').map(sectionStats);
    if (phrases.reduce((a, x) => a + x.examples, 0) < 5) err(W, '@phrases: needs ≥5 template sentences (> EN — TR)');
    const linkers = l.sections.filter((s) => s.kind === 'linkers').map(sectionStats);
    if (linkers.reduce((a, x) => a + x.examples + x.tableRows + x.bullets, 0) < 4) err(W, '@linkers: needs ≥4 connectors with examples');
    const an = l.sections.filter((s) => s.kind === 'analysis').map(sectionStats);
    if (an.reduce((a, x) => a + x.examples + x.bullets + x.tableRows, 0) < 4) err(W, '@analysis: needs an annotated model text (≥4 annotated lines)');
  }
  if (l.kind === 'speaking') {
    const drill = l.sections.filter((s) => s.kind === 'drill').map(sectionStats);
    if (drill.reduce((a, x) => a + x.examples, 0) < 6) err(W, '@drill: needs ≥6 listen-and-repeat lines (> EN — TR)');
    const ph = l.sections.filter((s) => s.kind === 'phrases').map(sectionStats);
    if (ph.reduce((a, x) => a + x.examples, 0) < 4) err(W, '@phrases: needs ≥4 everyday phrases (> EN — TR)');
  }
  checkChecks(W, l);
}

function checkContext(where: string, ctx: VocabContext, dayWords: Word[]) {
  if (ctx.lines.length < 6) err(where, `context "${ctx.title}": ${ctx.lines.length} lines (min 6)`);
  const toks = tokens(ctx.lines.map((l) => l.en).join(' ')).map((t) => lemmaCandidates(t));
  const flat = ctx.lines.map((l) => l.en.toLowerCase()).join(' ');
  const missing = dayWords.filter((w) => {
    const parts = w.en.toLowerCase().split(/\s+/);
    if (parts.length > 1) return !parts.every((p) => toks.some((c) => c.includes(p))) && !flat.includes(w.en.toLowerCase());
    return !toks.some((c) => c.includes(parts[0]));
  });
  const ratio = 1 - missing.length / Math.max(1, dayWords.length);
  if (ratio < 0.8) err(where, `context uses ${Math.round(ratio * 100)}% of the day's words (min 80%) — missing: ${missing.map((w) => w.en).join(', ')}`);
  else if (missing.length) warn(where, `context does not use: ${missing.map((w) => w.en).join(', ')}`);
  for (const l of ctx.lines) if (!TR_HINT.test(l.tr) && l.tr.split(' ').length > 2) warn(where, `context translation may not be Turkish: "${l.tr.slice(0, 40)}"`);
}

/** American English: spelling (all text) + vocabulary/usage (English-only text). */
function checkUs(where: string, english: string[], mixed: string[]) {
  const seen = new Set<string>();
  const report = (txt: string, vocab: boolean) => {
    for (const i of usEnglishIssues(txt, { vocab, turkish: !vocab })) {
      const k = `${i.level}|${i.match.toLowerCase()}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const ctx = txt.length > 70 ? `${txt.slice(Math.max(0, txt.toLowerCase().indexOf(i.match.toLowerCase()) - 30)).slice(0, 70)}…` : txt;
      (i.level === 'error' ? err : warn)(where, `BrE "${i.match}" → ${i.suggestion} — "${ctx.replace(/\n/g, ' ')}"`);
    }
  };
  for (const t of english) report(t, true);
  for (const t of mixed) report(t, false);
}

/** English fragments of a lesson body: examples, ✓ lines (✗ lines are deliberate errors). */
function lessonEnglish(l: Lesson): string[] {
  const out: string[] = [];
  for (const s of l.sections) {
    for (const line of s.body.split('\n')) {
      if (line.startsWith('> ')) out.push(line.slice(2).split(' — ')[0]);
      if (line.startsWith('✓ ')) out.push(line.slice(2).split(' — ')[0]);
    }
    for (const e of s.checks) out.push(exerciseText(e));
  }
  return out;
}

function partOverlap(a: string, b: string): boolean {
  const stop = new Set(['ve', 'ile', 'the', 'a', 'and', 'of', 'vs', 'için', 'bir']);
  const ta = new Set(normalize(a).split(/[\s/()-]+/).filter((x) => x.length > 2 && !stop.has(x)));
  return normalize(b)
    .split(/[\s/()-]+/)
    .some((x) => x.length > 2 && ta.has(x));
}

function checkWeek(w: WeekContent, c: CurriculumWeek, taughtBefore: Map<string, Word>, wordsOfWeek: Word[], seenQ: Map<string, string>) {
  const W = `week ${w.week}`;
  const band = c.band;
  if (w.days.length !== 6) err(W, `has ${w.days.length} days (needs 6)`);

  // --- vocabulary
  const knownBase = knownByLevel(band);
  const known = new Set<string>(knownBase);
  for (const t of taughtBefore.values()) addWordForms(known, t);
  let lowerLevel = 0;
  for (const word of wordsOfWeek) {
    const where = `${W} d${word.day} word "${word.en}"`;
    const prev = [...taughtBefore.values()].find((t) => t.en.toLowerCase() === word.en.toLowerCase());
    if (prev) err(where, `already taught in week ${prev.week} day ${prev.day}`);
    const rank = LEVEL_RANK[word.level];
    if (rank > BAND_RANK[band]) err(where, `level ${word.level} is above band ${band}`);
    if (rank < BAND_RANK[band]) lowerLevel++;
    if (rank < BAND_RANK[band] - 1) err(where, `level ${word.level} is too low for band ${band}`);
    const key = word.en.toLowerCase();
    const ref: RefLevel | undefined = lex.byPos.get(`${key}|${word.pos}`) ?? lex.min.get(key);
    if (ref) {
      const diff = LEVEL_RANK[ref] - rank;
      if (Math.abs(diff) >= 2) err(where, `tagged ${word.level} but CEFR-J says ${ref}`);
      else if (diff !== 0 && verbose) warn(where, `tagged ${word.level}, CEFR-J ${ref}`);
      if (ref === 'A1' && band !== 'A2') err(where, `CEFR-J A1 word should not be taught as new in ${band}`);
    }
    if (!word.ex.toLowerCase().includes(key) && !tokens(word.ex).some((t) => lemmaCandidates(t).includes(key.split(' ')[0]))) {
      // multi-word items: require all parts in some form
      const parts = key.split(/\s+/);
      const ok = parts.every((p) => tokens(word.ex).some((t) => lemmaCandidates(t).includes(p) || t.toLowerCase() === p));
      if (!ok) err(where, `example sentence does not contain the word`);
    }
    if (!TR_HINT.test(word.exTr) && word.exTr.split(' ').length > 3) warn(where, 'exampleTr may not be Turkish');
    for (const i of usIpaIssues(word.ipa)) err(where, `IPA ${word.ipa}: "${i.match}" → ${i.suggestion}`);
    if (word.note.length < 25 || !TR_HINT.test(word.note)) err(where, 'usage note (Kullanım) missing/too short or not Turkish');
    if (word.say.length < 12 || !TR_HINT.test(word.say)) err(where, 'pronunciation tip missing/too short or not Turkish');
    if (word.confuse && !TR_HINT.test(word.confuse)) warn(where, 'confuse note may not be Turkish');
    if (word.coll.length === 0 && (word.pos === 'n' || word.pos === 'v' || word.pos === 'adj')) warn(where, 'no collocations');
  }
  if (lowerLevel > wordsOfWeek.length * 0.1) err(W, `${lowerLevel} words below band level (max 10%)`);
  const phrasal = wordsOfWeek.filter((x) => x.pos === 'pv' || x.pos === 'phr').length;
  if (band !== 'A2' && phrasal < 8) err(W, `only ${phrasal} phrasal verbs / expressions (min 8 from B1 on)`);

  // --- days
  for (const d of w.days) {
    const D = `${W} d${d.day}`;
    const target = DAILY_WORDS[band][d.day - 1];
    if (d.wordIds.length !== target) err(D, `${d.wordIds.length} new words (target ${target})`);
    for (const id of d.wordIds) {
      const word = wordsOfWeek.find((x) => x.id === id)!;
      addWordForms(known, word);
    }
    if (d.grammar.part.part !== d.day) err(D, `grammar part ${d.grammar.part.part} on day ${d.day}`);
    const cp = c.parts[d.day - 1];
    if (!partOverlap(cp, d.grammar.part.title + ' ' + lessonPlain(d.grammar.part.lesson).slice(0, 600)))
      err(D, `grammar "${d.grammar.part.title}" does not match curriculum G${d.day}: "${cp}"`);
    checkGrammarLesson(D, d.grammar.part.lesson);
    checkContext(D, d.context, wordsOfWeek.filter((x) => x.day === d.day));
    checkSkillLesson(D, d.strategy);
    checkSkillLesson(D, d.output.lesson);
    if (d.grammar.exercises.some((e) => !e.ref)) err(D, `${d.grammar.exercises.filter((e) => !e.ref).length} core grammar exercise(s) without ">section" (Konuya dön)`);
    if (d.grammar.exercises.length < 8) err(D, `${d.grammar.exercises.length} grammar exercises (min 8)`);
    const types = new Set(d.grammar.exercises.map((e) => e.type));
    if (types.size < 3) err(D, `grammar exercises use only ${types.size} types`);
    for (const e of d.grammar.exercises) {
      checkExercise(D, e, w.week);
      if (!e.topic.startsWith(`g${String(w.week).padStart(2, '0')}`)) err(D, `${e.id}: core exercise on other topic ${e.topic}`);
    }
    const expectMode = d.day % 2 === 1 ? 'reading' : 'listening';
    if (d.passage.mode !== expectMode) err(D, `day ${d.day} should be ${expectMode}`);
    checkPassage(D, d.passage, band, known, { core: true });
    const usedNew = new Set<string>();
    const ptoks = tokens(d.passage.text.join(' ')).map((t) => lemmaCandidates(t));
    for (const word of wordsOfWeek.filter((x) => x.day <= d.day)) {
      const head = word.en.toLowerCase().split(' ')[0];
      if (ptoks.some((cands) => cands.includes(head))) usedNew.add(word.id);
    }
    if (usedNew.size < 4) err(D, `passage uses only ${usedNew.size} of this week's words (min 4)`);
    const expectOut = d.day % 2 === 1 ? 'writing' : 'speaking';
    if (d.output.type !== expectOut) err(D, `day ${d.day} should be ${expectOut}`);
    if (d.output.type === 'writing') checkWriting(D, d.output.task, band);
    else checkSpeaking(D, d.output.task, band);
  }

  for (let day = 1; day <= 6; day++) {
    const n = wordsOfWeek.filter((x) => x.day === day && x.confuse).length;
    if (n < 2) warn(`${W} d${day}`, `only ${n} word(s) with a "karıştırma" note (make/do, say/tell…)`);
  }

  // --- American English
  const eng: string[] = [
    ...wordsOfWeek.flatMap((x) => [x.en, x.ex, ...x.coll, ...x.family]),
    ...w.days.flatMap((d) => [
      ...d.context.lines.map((l) => l.en),
      ...lessonEnglish(d.grammar.part.lesson),
      ...lessonEnglish(d.strategy),
      ...lessonEnglish(d.output.lesson),
      ...d.grammar.exercises.map(exerciseText),
      ...d.passage.text,
      ...d.passage.questions.map(exerciseText),
      d.output.type === 'writing' ? `${d.output.task.task}\n${d.output.task.model}` : `${d.output.task.items.join('\n')}\n${d.output.task.model ?? ''}\n${d.output.task.phrases.join('\n')}`,
    ]),
    ...w.extra.exercises.map(exerciseText),
    ...w.extra.passages.flatMap((p) => [...p.text, ...p.questions.map(exerciseText)]),
    ...w.extra.writing.flatMap((t) => [t.task, t.model]),
    ...w.extra.speaking.flatMap((t) => [...t.items, t.model ?? '', ...t.phrases]),
    ...w.test.flatMap((s) => [...(s.passage?.text ?? []), ...s.exercises.map(exerciseText)]),
  ];
  const mixed = w.days.flatMap((d) => [lessonPlain(d.grammar.part.lesson), lessonPlain(d.strategy), lessonPlain(d.output.lesson)]);
  checkUs(`${W} US-English`, eng, mixed);

  // --- extra pool
  const X = `${W} extra`;
  if (w.extra.exercises.length < EXTRA_MIN.exercises) err(X, `${w.extra.exercises.length} exercises (min ${EXTRA_MIN.exercises})`);
  const parts = new Set(w.extra.exercises.map((e) => e.topic));
  for (let p = 1; p <= 6; p++) if (!parts.has(`g${String(w.week).padStart(2, '0')}.${p}`)) err(X, `no extra exercises for part ${p}`);
  if (w.extra.passages.length < EXTRA_MIN.passages) err(X, `${w.extra.passages.length} passages (min ${EXTRA_MIN.passages})`);
  if (w.extra.passages.filter((p) => p.mode === 'listening').length < EXTRA_MIN.passages / 2 - 1) err(X, 'too few listening passages');
  if (w.extra.writing.length < EXTRA_MIN.writing) err(X, `${w.extra.writing.length} writing tasks (min ${EXTRA_MIN.writing})`);
  if (w.extra.speaking.length < EXTRA_MIN.speaking) err(X, `${w.extra.speaking.length} speaking tasks (min ${EXTRA_MIN.speaking})`);
  for (const e of w.extra.exercises) checkExercise(X, e, w.week);
  for (const p of w.extra.passages) checkPassage(X, p, band, known, { core: false });
  for (const t of w.extra.writing) checkWriting(X, t, band);
  for (const t of w.extra.speaking) checkSpeaking(X, t, band);

  // --- weekly test
  const T = `${W} test`;
  if (!c.exam) {
    const n = w.test.reduce((s, x) => s + x.exercises.length, 0);
    if (n < TEST_MIN) err(T, `${n} questions (min ${TEST_MIN})`);
    for (const skill of ['vocab', 'grammar', 'reading', 'listening'] as const)
      if (!w.test.some((s) => s.skill === skill)) err(T, `missing ${skill} section`);
    const cum = w.test.flatMap((s) => s.exercises).filter((e) => e.topic.startsWith('g') && !e.topic.startsWith(`g${String(w.week).padStart(2, '0')}`)).length;
    if (w.week > 1 && cum < 3) err(T, `only ${cum} cumulative grammar questions (≈20% expected)`);
    for (const s of w.test) {
      if (s.passage) checkPassage(T, { ...s.passage, questions: s.exercises }, band, known, { core: false });
      else for (const e of s.exercises) checkExercise(T, e, w.week);
    }
  } else if (w.test.length) warn(T, 'level-exam week: weekly test is replaced by the level exam');

  // --- duplicates across program
  const all: Exercise[] = [
    ...w.days.flatMap((d) => d.grammar.exercises),
    ...w.extra.exercises,
    ...w.test.flatMap((s) => s.exercises),
  ];
  for (const e of all) {
    const k = questionKey(e);
    if (!k) continue;
    const prev = seenQ.get(k);
    if (prev) err(W, `${e.id}: duplicate question (also ${prev})`);
    else seenQ.set(k, e.id);
  }
  // grammar exercise vocabulary should mostly be known too
  const exCov = coverage(all.filter((e) => e.type !== 'vic').map(exerciseText).join('. '), known);
  if (exCov.ratio < 0.85)
    warn(W, `exercise vocabulary coverage ${(exCov.ratio * 100).toFixed(1)}% — unknown: ${[...new Set(exCov.unknown)].slice(0, 20).join(', ')}`);
}

/** Earlier weeks' questions still count for the program-wide duplicate check (with --week). */
function registerQuestions(w: WeekContent, seenQ: Map<string, string>) {
  for (const e of [...w.days.flatMap((d) => d.grammar.exercises), ...w.extra.exercises, ...w.test.flatMap((s) => s.exercises)]) {
    const k = questionKey(e);
    if (k && !seenQ.has(k)) seenQ.set(k, e.id);
  }
}

/** Level exams share one balanced shape (A2, B1 and B2 alike). */
function checkLevelExamShape(X: string, e: Exam, band: Band) {
  const of = (skill: string) => e.sections.filter((s) => s.skill === skill);
  const count = (skill: string) => of(skill).reduce((a, s) => a + s.exercises.length, 0);
  if (count('vocab') !== 15) err(X, `vocab: ${count('vocab')} questions (needs 15)`);
  if (count('grammar') !== 20) err(X, `grammar: ${count('grammar')} questions (needs 20)`);
  const kwt = of('grammar').flatMap((s) => s.exercises).filter((x) => x.type === 'kwt').length;
  const minKwt = band === 'B2' ? 8 : band === 'B1' ? 4 : 0;
  if (kwt < minKwt) err(X, `grammar: ${kwt} key word transformations (needs ≥${minKwt})`);
  for (const skill of ['reading', 'listening'] as const) {
    const n = of(skill).filter((s) => s.passage).length;
    if (n !== 3) err(X, `${skill}: ${n} texts (needs 3)`);
  }
  const writing = of('writing').map((s) => s.writing).filter(Boolean);
  if (writing.length !== 1) err(X, `writing: ${writing.length} tasks (needs 1)`);
  const speaking = of('speaking').flatMap((s) => s.speaking ?? []);
  if (speaking.length !== 3) err(X, `speaking: ${speaking.length} tasks (needs 3: answer, describe, opinion)`);
  const kinds = new Set(speaking.map((t) => t.kind));
  for (const k of band === 'A2' ? (['answer', 'describe'] as const) : (['answer', 'describe', 'opinion'] as const))
    if (!kinds.has(k)) err(X, `speaking: missing a "${k}" task`);
}

function checkExam(e: Exam, taught: Map<string, Word>) {
  const X = `exam ${e.id}`;
  const band: Band = e.week === 0 ? 'A2' : bandOfWeek(e.week);
  const known = knownByLevel(band);
  for (const t of taught.values()) if (t.week <= e.week) addWordForms(known, t);
  if (!e.sections.length) err(X, 'no sections');
  if (e.passMark < 0 || e.passMark > 100) err(X, 'bad pass mark');
  for (const s of e.sections) {
    if (s.passage && e.kind !== 'placement') checkPassage(X, { ...s.passage, questions: s.exercises }, band, known, { core: false });
    else for (const ex of s.exercises) checkExercise(X, ex, e.week);
    if (s.writing) checkWriting(X, s.writing, band);
    for (const t of s.speaking ?? []) checkSpeaking(X, t, band);
    if (!s.exercises.length && !s.writing && !s.speaking) err(X, `section ${s.skill} is empty`);
  }
  checkUs(`${X} US-English`, e.sections.flatMap((s) => [...(s.passage?.text ?? []), ...s.exercises.map(exerciseText), s.writing?.model ?? '', ...(s.speaking ?? []).flatMap((t) => [...t.items, t.model ?? ''])]), []);
  if (e.kind === 'level') checkLevelExamShape(X, e, band);
  if (e.kind === 'level') {
    for (const skill of ['vocab', 'grammar', 'reading', 'listening', 'writing', 'speaking'] as const)
      if (!e.sections.some((s) => s.skill === skill)) err(X, `missing ${skill} section`);
  }
}

// ---------- main ----------

function main() {
  const curriculum = loadCurriculum();
  const { weeks, words, exams } = compile(drafts);
  const byWeek = new Map<number, WeekContent>(weeks.map((w) => [w.week, w]));
  const taught = new Map<string, Word>();
  const seenQ = new Map<string, string>();

  // program-wide duplicate ids
  const ids = new Map<string, Word>();
  for (const w of words) {
    const p = ids.get(w.id);
    if (p) err(`week ${w.week} d${w.day}`, `word id ${w.id} duplicates week ${p.week} d${p.day}`);
    ids.set(w.id, w);
  }

  for (const c of curriculum) {
    const w = byWeek.get(c.week);
    if (!w) continue;
    if (w.grammarTitle !== c.grammar || w.theme !== c.theme) err(`week ${c.week}`, 'title/theme differs from curriculum.md');
    const wordsOfWeek = words.filter((x) => x.week === c.week);
    if (onlyWeek === null || onlyWeek === c.week) checkWeek(w, c, taught, wordsOfWeek, seenQ);
    else if (c.week < (onlyWeek ?? 0)) registerQuestions(w, seenQ);
    for (const x of wordsOfWeek) taught.set(x.id, x);
  }
  for (const e of exams) checkExam(e, taught);

  const errors = issues.filter((i) => i.level === 'error');
  const warns = issues.filter((i) => i.level === 'warn');
  const lines = [
    `# İçerik kalite kontrol raporu`,
    '',
    `- Haftalar: ${weeks.map((w) => w.week).join(', ') || '—'}`,
    `- Kelime: ${words.length}`,
    `- Sınav: ${exams.map((e) => e.id).join(', ') || '—'}`,
    `- Hata: ${errors.length}, Uyarı: ${warns.length}`,
    '',
    ...(errors.length ? ['## Hatalar', '', ...errors.map((i) => `- **${i.where}** — ${i.msg}`), ''] : []),
    ...(warns.length ? ['## Uyarılar', '', ...warns.map((i) => `- ${i.where} — ${i.msg}`), ''] : []),
  ];
  if (!drafts.length) writeFileSync(join(ROOT, 'content', 'qc-report.md'), lines.join('\n'));
  for (const i of issues) console.log(`${i.level === 'error' ? 'ERROR' : 'warn '} ${i.where}: ${i.msg}`);
  console.log(`\nQC: ${weeks.length} weeks, ${words.length} words, ${exams.length} exams — ${errors.length} errors, ${warns.length} warnings`);
  if (errors.length) process.exit(1);
}

main();
