// Parser for the content DSL described in content/README.md.
import type {
  Cefr,
  DayContent,
  Exam,
  ExamSection,
  Exercise,
  GrammarPart,
  Lesson,
  LessonKind,
  LessonSection,
  Passage,
  SectionKind,
  Pos,
  Skill,
  SpeakingKind,
  SpeakingTask,
  WeekContent,
  VocabContext,
  Word,
  WritingKind,
  WritingTask,
} from '../../src/content/types';

export class ParseError extends Error {
  constructor(
    public file: string,
    public line: number,
    msg: string,
  ) {
    super(`${file}:${line}: ${msg}`);
  }
}

const POS: Pos[] = ['n', 'v', 'adj', 'adv', 'prep', 'conj', 'pron', 'det', 'num', 'int', 'phr', 'pv'];
const CEFR: Cefr[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const SKILLS: Skill[] = ['vocab', 'grammar', 'reading', 'listening', 'writing', 'speaking'];
const WRITING_KINDS: WritingKind[] = ['message', 'note', 'email', 'story', 'essay', 'article', 'review', 'report', 'letter', 'blog'];
const SPEAKING_KINDS: SpeakingKind[] = ['repeat', 'answer', 'describe', 'opinion'];

export const pad2 = (n: number) => String(n).padStart(2, '0');

export function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function wordId(en: string, pos: Pos): string {
  return `${slug(en)}-${pos}`;
}

interface Line {
  n: number;
  text: string;
}

/** A `--- kind args` block with its body lines. */
interface Block {
  kind: string;
  args: string[];
  line: number;
  body: Line[];
}

/** A `=== NAME args` section containing blocks. */
interface Section {
  name: string;
  args: string[];
  line: number;
  blocks: Block[];
  pre: Line[];
}

function splitArgs(s: string): string[] {
  return s
    .split('|')
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

function sections(file: string, src: string): { header: Line | null; secs: Section[] } {
  const lines = src.split(/\r?\n/);
  const secs: Section[] = [];
  let header: Line | null = null;
  let sec: Section | null = null;
  let block: Block | null = null;
  lines.forEach((raw, i) => {
    const n = i + 1;
    const text = raw.replace(/\s+$/, '');
    if (text.startsWith('//')) return;
    if (/^@(week|exam)\b/.test(text)) {
      header = { n, text };
      return;
    }
    const sm = /^===\s+(\S+)\s*(.*)$/.exec(text);
    if (sm) {
      sec = { name: sm[1].toUpperCase(), args: splitArgs(sm[2]), line: n, blocks: [], pre: [] };
      secs.push(sec);
      block = null;
      return;
    }
    const bm = /^---\s+(\S+)\s*(.*)$/.exec(text);
    if (bm) {
      if (!sec) throw new ParseError(file, n, 'block outside of a section');
      block = { kind: bm[1].toLowerCase(), args: splitArgs(bm[2]), line: n, body: [] };
      sec.blocks.push(block);
      return;
    }
    if (block) block.body.push({ n, text });
    else if (sec) sec.pre.push({ n, text });
    else if (text.trim()) throw new ParseError(file, n, 'text outside of a section');
  });
  return { header, secs };
}

function nonEmpty(lines: Line[]): Line[] {
  return lines.filter((l) => l.text.trim().length > 0);
}

function fields(file: string, l: Line, min: number, max = min): string[] {
  const f = l.text.split('|').map((x) => x.trim());
  if (f.length < min || f.length > max)
    throw new ParseError(file, l.n, `expected ${min === max ? min : `${min}-${max}`} fields, got ${f.length}`);
  f.forEach((x, i) => {
    if (!x) throw new ParseError(file, l.n, `field ${i + 1} is empty`);
  });
  return f;
}

function listItems(s: string): string[] {
  if (s === '-') return [];
  return s
    .split(';')
    .map((x) => x.trim())
    .filter(Boolean);
}

function starred(file: string, n: number, s: string): { options: string[]; answer: number } {
  const raw = s.split(' / ').map((x) => x.trim());
  const answer = raw.findIndex((x) => x.startsWith('*'));
  if (answer < 0) throw new ParseError(file, n, 'no option marked with *');
  if (raw.filter((x) => x.startsWith('*')).length > 1) throw new ParseError(file, n, 'more than one option marked with *');
  if (raw.length < 2) throw new ParseError(file, n, 'need at least 2 options');
  const options = raw.map((x) => x.replace(/^\*/, '').trim());
  if (new Set(options.map((o) => o.toLowerCase())).size !== options.length)
    throw new ParseError(file, n, 'duplicate options');
  return { options, answer };
}

export function parseWordLine(file: string, l: Line, week: number, day: number): Word {
  const f = fields(file, l, 12);
  const [en, tr, pos, level, ex, exTr, family, coll, ipa, note, confuse, say] = f;
  if (!POS.includes(pos as Pos)) throw new ParseError(file, l.n, `unknown pos "${pos}"`);
  if (!CEFR.includes(level as Cefr)) throw new ParseError(file, l.n, `unknown level "${level}"`);
  if (!/^\/.+\/$/.test(ipa)) throw new ParseError(file, l.n, `ipa must look like /.../ (got "${ipa}")`);
  return {
    id: wordId(en, pos as Pos),
    en,
    tr,
    pos: pos as Pos,
    level: level as Cefr,
    ipa,
    ex,
    exTr,
    family: listItems(family),
    coll: listItems(coll),
    note,
    ...(confuse !== '-' ? { confuse } : {}),
    say,
    week,
    day,
  };
}

const SECTION_KINDS: SectionKind[] = [
  'intro', 'use', 'form', 'turkish', 'mistakes', 'tips', 'examples', 'check', 'summary', 'contrast',
  'strategy', 'structure', 'phrases', 'linkers', 'analysis', 'sound', 'drill', 'note',
];

export const SECTION_TITLES: Record<SectionKind, string> = {
  intro: 'Giriş',
  use: 'Ne zaman kullanılır?',
  form: 'Yapı',
  turkish: 'Türkçe ile karşılaştırma',
  mistakes: 'Sık yapılan hatalar',
  tips: 'İpuçları ve istisnalar',
  examples: 'Örnek cümleler',
  check: 'Anladın mı?',
  summary: 'Özet kartı',
  contrast: 'Benzer konularla farkı',
  strategy: 'Strateji',
  structure: 'Metnin yapısı',
  phrases: 'Kalıp cümleler',
  linkers: 'Bağlaçlar',
  analysis: 'Örnek metin analizi',
  sound: 'Telaffuz',
  drill: 'Dinle ve tekrar et',
  note: 'Not',
};

const CHECK_TYPES = new Set(['mcq', 'gap', 'tf']);

/**
 * Lesson body: `@kind[#id] [| Title]` lines start sections (one screen each).
 * `@check` sections hold exercise lines; by default a wrong answer points back to
 * the section right before the check (override with `mcq>sectionId`).
 */
export function parseLesson(
  file: string,
  lines: Line[],
  meta: { id: string; kind: LessonKind; title: string; week: number; day: number; topic: string; line: number },
): Lesson {
  const sections: LessonSection[] = [];
  const used = new Map<string, number>();
  let cur: (LessonSection & { raw: Line[] }) | null = null;
  const flush = () => {
    if (!cur) return;
    const { raw, ...sec } = cur;
    if (sec.kind === 'check') {
      const prev = [...sections].reverse().find((x) => x.kind !== 'check');
      sec.checks = nonEmpty(raw).map((l, i) => {
        const e = parseExercise(file, l, `${meta.id}-${sec.id}-${i + 1}`, meta.topic, meta.week);
        if (!CHECK_TYPES.has(e.type)) throw new ParseError(file, l.n, `mini check cannot use "${e.type}"`);
        if (!e.ref && prev) e.ref = prev.id;
        return e;
      });
      if (!sec.checks.length) throw new ParseError(file, cur.raw[0]?.n ?? meta.line, 'empty @check section');
    } else {
      sec.body = raw
        .map((l) => l.text)
        .join('\n')
        .replace(/^\n+|\n+$/g, '');
      if (!sec.body) throw new ParseError(file, meta.line, `section @${sec.id} is empty`);
    }
    sections.push(sec);
    cur = null;
  };
  for (const l of lines) {
    const m = /^@([a-z]+)(?:#([a-z0-9-]+))?\s*(?:\|\s*(.+))?$/.exec(l.text);
    if (m) {
      flush();
      const kind = m[1] as SectionKind;
      if (!SECTION_KINDS.includes(kind)) throw new ParseError(file, l.n, `unknown lesson section "@${m[1]}"`);
      let id = m[2] ?? kind;
      if (!m[2]) {
        const k = (used.get(kind) ?? 0) + 1;
        used.set(kind, k);
        if (k > 1) id = `${kind}-${k}`;
      }
      if (sections.some((x) => x.id === id)) throw new ParseError(file, l.n, `duplicate section id "${id}"`);
      cur = { id, kind, title: m[3]?.trim() || SECTION_TITLES[kind], body: '', checks: [], raw: [] };
      continue;
    }
    if (!cur) {
      if (l.text.trim()) throw new ParseError(file, l.n, 'lesson text before the first @section');
      continue;
    }
    cur.raw.push(l);
  }
  flush();
  if (!sections.length) throw new ParseError(file, meta.line, 'lesson has no sections');
  for (const s of sections)
    for (const e of s.checks)
      if (e.ref && !sections.some((x) => x.id === e.ref)) throw new ParseError(file, meta.line, `${e.id}: ref "${e.ref}" is not a section`);
  return { id: meta.id, kind: meta.kind, title: meta.title, week: meta.week, day: meta.day, sections };
}

/** `Speaker: English — Türkçe` or `English — Türkçe` per line. */
function parseContext(file: string, b: Block): VocabContext {
  const title = b.args[0];
  if (!title) throw new ParseError(file, b.line, 'context needs a title');
  const lines = nonEmpty(b.body).map((l) => {
    const parts = l.text.split(' — ');
    if (parts.length !== 2) throw new ParseError(file, l.n, 'context line must be "English — Türkçe"');
    const sm = /^([A-Z][A-Za-z .']{0,18}):\s+(.+)$/.exec(parts[0].trim());
    return sm ? { speaker: sm[1], en: sm[2].trim(), tr: parts[1].trim() } : { en: parts[0].trim(), tr: parts[1].trim() };
  });
  if (lines.length < 4) throw new ParseError(file, b.line, 'context needs at least 4 lines');
  return { title, lines };
}

/**
 * Parses an exercise line. `defaultTopic` is used unless the line overrides it with
 * `type@part` (same week, other part) or `type#g03.2` (explicit topic).
 */
export function parseExercise(file: string, l: Line, id: string, defaultTopic: string, week: number): Exercise {
  const head = l.text.split('|')[0].trim();
  const hm = /^([a-z]+)(?:@(\d))?(?:#([a-z]\d\d(?:\.\d)?))?(?:>([a-z0-9-]+))?$/.exec(head);
  if (!hm) throw new ParseError(file, l.n, `bad exercise head "${head}"`);
  const type = hm[1];
  let topic = defaultTopic;
  if (hm[2]) topic = `g${pad2(week)}.${hm[2]}`;
  if (hm[3]) topic = hm[3];
  const rest = l.text.slice(l.text.indexOf('|') + 1);
  const line: Line = { n: l.n, text: rest };
  const e = exerciseBody(file, l, line, type, id, topic);
  if (hm[4]) e.ref = hm[4];
  return e;
}

function exerciseBody(file: string, l: Line, line: Line, type: string, id: string, topic: string): Exercise {
  switch (type) {
    case 'mcq': {
      const [q, opts, exp] = fields(file, line, 3);
      return { id, topic, type, q, ...starred(file, l.n, opts), exp };
    }
    case 'gap': {
      const [q, ans, exp] = fields(file, line, 3);
      if (!q.includes('___')) throw new ParseError(file, l.n, 'gap question needs ___');
      if ((q.match(/___/g) ?? []).length > 1) throw new ParseError(file, l.n, 'only one ___ per gap item');
      return { id, topic, type, q, answers: listItems(ans), exp };
    }
    case 'order': {
      const [ans, exp] = fields(file, line, 2);
      const all = listItems(ans);
      return { id, topic, type, answer: all[0], alts: all.slice(1), exp };
    }
    case 'fix': {
      const [q, ans, exp] = fields(file, line, 3);
      return { id, topic, type, q, answers: listItems(ans), exp };
    }
    case 'kwt': {
      const [q, key, prompt, ans, exp] = fields(file, line, 5);
      if (!prompt.includes('___')) throw new ParseError(file, l.n, 'kwt prompt needs ___');
      return { id, topic, type, q, key: key.toUpperCase(), prompt, answers: listItems(ans), exp };
    }
    case 'tf': {
      const [q, a, exp] = fields(file, line, 3);
      if (a !== 'T' && a !== 'F') throw new ParseError(file, l.n, 'tf answer must be T or F');
      return { id, topic, type, q, answer: a === 'T', exp };
    }
    case 'heading': {
      const [p, opts, exp] = fields(file, line, 3);
      const paragraph = Number(p);
      if (!Number.isInteger(paragraph) || paragraph < 1) throw new ParseError(file, l.n, 'bad paragraph number');
      return { id, topic, type, paragraph, ...starred(file, l.n, opts), exp };
    }
    case 'vic': {
      const [word, opts, exp] = fields(file, line, 3);
      return { id, topic, type, word, ...starred(file, l.n, opts), exp };
    }
    case 'dict': {
      const [answer, exp] = fields(file, line, 2);
      return { id, topic, type, answer, exp };
    }
    default:
      throw new ParseError(file, l.n, `unknown exercise type "${type}"`);
  }
}

function exercises(file: string, lines: Line[], prefix: string, topic: string, week: number): Exercise[] {
  return nonEmpty(lines).map((l, i) => parseExercise(file, l, `${prefix}-${i + 1}`, topic, week));
}

function paragraphs(lines: Line[]): string[] {
  const out: string[] = [];
  let cur: string[] = [];
  for (const l of lines) {
    if (!l.text.trim()) {
      if (cur.length) out.push(cur.join(' '));
      cur = [];
    } else cur.push(l.text.trim());
  }
  if (cur.length) out.push(cur.join(' '));
  return out;
}

/** key: value blocks with multi-line values and "- " lists. */
function keyed(file: string, b: Block, keys: string[]): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  let cur: string | null = null;
  for (const l of b.body) {
    const km = /^([a-z]+):\s*(.*)$/.exec(l.text);
    if (km && keys.includes(km[1])) {
      cur = km[1];
      out[cur] = km[2] ? km[2] : '';
      continue;
    }
    if (!cur) {
      if (l.text.trim()) throw new ParseError(file, l.n, `expected one of ${keys.join(', ')}`);
      continue;
    }
    const v = out[cur];
    if (/^- /.test(l.text)) {
      const arr = Array.isArray(v) ? v : v ? [v] : [];
      arr.push(l.text.slice(2).trim());
      out[cur] = arr;
    } else if (typeof v === 'string') {
      out[cur] = v ? `${v}\n${l.text}` : l.text;
    } else if (l.text.trim()) {
      throw new ParseError(file, l.n, `unexpected text in list "${cur}"`);
    }
  }
  for (const k of Object.keys(out)) {
    const v = out[k];
    if (typeof v === 'string') out[k] = v.replace(/^\n+|\n+$/g, '');
  }
  return out;
}

function str(file: string, b: Block, o: Record<string, string | string[]>, k: string): string {
  const v = o[k];
  if (typeof v !== 'string' || !v.trim()) throw new ParseError(file, b.line, `missing "${k}:"`);
  return v;
}
function list(file: string, b: Block, o: Record<string, string | string[]>, k: string, optional = false): string[] {
  const v = o[k];
  if (v === undefined && optional) return [];
  if (!Array.isArray(v) || !v.length) throw new ParseError(file, b.line, `missing list "${k}:"`);
  return v;
}

function writing(file: string, b: Block, id: string, week: number): WritingTask {
  const [kind, title] = b.args;
  if (!WRITING_KINDS.includes(kind as WritingKind)) throw new ParseError(file, b.line, `unknown writing kind "${kind}"`);
  if (!title) throw new ParseError(file, b.line, 'writing needs a title');
  const o = keyed(file, b, ['task', 'tr', 'words', 'model', 'checklist']);
  const wm = /^(\d+)-(\d+)$/.exec(str(file, b, o, 'words'));
  if (!wm) throw new ParseError(file, b.line, 'words: must be like 40-60');
  return {
    id,
    kind: kind as WritingKind,
    title,
    task: str(file, b, o, 'task'),
    tr: str(file, b, o, 'tr'),
    minWords: Number(wm[1]),
    maxWords: Number(wm[2]),
    model: str(file, b, o, 'model'),
    checklist: list(file, b, o, 'checklist'),
    week,
  };
}

function speaking(file: string, b: Block, id: string, week: number): SpeakingTask {
  const [kind, title] = b.args;
  if (!SPEAKING_KINDS.includes(kind as SpeakingKind)) throw new ParseError(file, b.line, `unknown speaking kind "${kind}"`);
  if (!title) throw new ParseError(file, b.line, 'speaking needs a title');
  const o = keyed(file, b, ['tr', 'items', 'model', 'phrases']);
  const model = typeof o.model === 'string' && o.model.trim() ? o.model : undefined;
  if (kind !== 'repeat' && !model) throw new ParseError(file, b.line, `${kind} speaking task needs model:`);
  return {
    id,
    kind: kind as SpeakingKind,
    title,
    tr: str(file, b, o, 'tr'),
    items: list(file, b, o, 'items'),
    model,
    phrases: list(file, b, o, 'phrases', true),
    week,
  };
}

/** Reads passage blocks (`reading`/`listening`) followed by an optional `questions` block. */
function passageAt(
  file: string,
  blocks: Block[],
  i: number,
  id: string,
  week: number,
): { passage: Passage; next: number } {
  const b = blocks[i];
  const mode = b.kind as 'reading' | 'listening';
  const title = b.args[0];
  if (!title) throw new ParseError(file, b.line, `${mode} needs a title`);
  const text = paragraphs(b.body);
  if (!text.length) throw new ParseError(file, b.line, `${mode} has no text`);
  let questions: Exercise[] = [];
  let next = i + 1;
  if (blocks[next]?.kind === 'questions') {
    const topic = `${mode === 'reading' ? 'r' : 'l'}${pad2(week)}`;
    questions = exercises(file, blocks[next].body, `${id}-q`, topic, week);
    next++;
  }
  return { passage: { id, mode, title, text, questions, week }, next };
}

function testSections(file: string, secs: Section[], prefix: string, week: number): ExamSection[] {
  return secs.map((s, si) => {
    const [skill, title] = s.args;
    if (!SKILLS.includes(skill as Skill)) throw new ParseError(file, s.line, `unknown skill "${skill}"`);
    const sec: ExamSection = { skill: skill as Skill, title: title ?? skill, exercises: [] };
    const sid = `${prefix}-s${si + 1}`;
    const defaultTopic =
      skill === 'grammar' ? `g${pad2(week)}` : skill === 'vocab' ? `v${pad2(week)}` : `${skill[0]}${pad2(week)}`;
    for (let i = 0; i < s.blocks.length; ) {
      const b = s.blocks[i];
      if (b.kind === 'reading' || b.kind === 'listening') {
        const { passage, next } = passageAt(file, s.blocks, i, `${sid}-p`, week);
        sec.passage = passage;
        sec.exercises.push(...passage.questions);
        passage.questions = [];
        i = next;
      } else if (b.kind === 'exercises') {
        sec.exercises.push(...exercises(file, b.body, `${sid}-e${i}`, defaultTopic, week));
        i++;
      } else if (b.kind === 'writing') {
        sec.writing = writing(file, b, `${sid}-w`, week);
        i++;
      } else if (b.kind === 'speaking') {
        (sec.speaking = sec.speaking ?? []).push(speaking(file, b, `${sid}-k${(sec.speaking?.length ?? 0) + 1}`, week));
        i++;
      } else throw new ParseError(file, b.line, `unexpected block "${b.kind}" in section`);
    }
    return sec;
  });
}

export interface ParsedWeek {
  week: WeekContent;
  words: Word[];
}

export function parseWeek(file: string, src: string, meta: { band: WeekContent['band']; grammarTitle: string; theme: string }): ParsedWeek {
  const { header, secs } = sections(file, src);
  const hm = header ? /^@week\s+(\d+)$/.exec((header as Line).text) : null;
  if (!hm) throw new ParseError(file, 1, 'missing "@week N" header');
  const week = Number(hm[1]);
  const W = pad2(week);
  const words: Word[] = [];
  const days: DayContent[] = [];
  const extra: WeekContent['extra'] = { exercises: [], passages: [], writing: [], speaking: [] };
  const testSecs: Section[] = [];

  for (const s of secs) {
    if (s.name === 'DAY') {
      const day = Number(s.args[0]);
      if (!(day >= 1 && day <= 6)) throw new ParseError(file, s.line, 'DAY must be 1-6');
      const P = `w${W}d${day}`;
      let grammar: DayContent['grammar'] | null = null;
      let passage: Passage | null = null;
      let strategy: Lesson | null = null;
      let context: VocabContext | null = null;
      let output: DayContent['output'] | null = null;
      let skillLesson: Lesson | null = null;
      const dayWords: Word[] = [];
      for (let i = 0; i < s.blocks.length; ) {
        const b = s.blocks[i];
        switch (b.kind) {
          case 'words':
            for (const l of nonEmpty(b.body)) dayWords.push(parseWordLine(file, l, week, day));
            i++;
            break;
          case 'context':
            context = parseContext(file, b);
            i++;
            break;
          case 'grammar': {
            const part = Number(b.args[0]);
            if (!(part >= 1 && part <= 6)) throw new ParseError(file, b.line, 'grammar part must be 1-6');
            const title = b.args[1] ?? '';
            if (!title) throw new ParseError(file, b.line, 'grammar needs a title');
            const id = `g${W}.${part}`;
            const lesson = parseLesson(file, b.body, { id, kind: 'grammar', title, week, day, topic: id, line: b.line });
            const gp: GrammarPart = { id, part, title, lesson };
            const ex = s.blocks[i + 1];
            if (ex?.kind !== 'exercises') throw new ParseError(file, b.line, 'grammar must be followed by exercises');
            const exs = exercises(file, ex.body, `${P}g`, gp.id, week);
            for (const e of exs)
              if (e.ref && !lesson.sections.some((x) => x.id === e.ref)) throw new ParseError(file, ex.line, `${e.id}: ref "${e.ref}" is not a section of ${id}`);
            grammar = { part: gp, exercises: exs };
            i += 2;
            break;
          }
          case 'strategy':
          case 'writing-lesson':
          case 'speaking-lesson': {
            const title = b.args[0];
            if (!title) throw new ParseError(file, b.line, `${b.kind} needs a title`);
            const kind: LessonKind = b.kind === 'strategy' ? 'strategy' : b.kind === 'writing-lesson' ? 'writing' : 'speaking';
            const id = `${P}${kind === 'strategy' ? 's' : kind === 'writing' ? 'w' : 'k'}`;
            const lesson = parseLesson(file, b.body, { id, kind, title, week, day, topic: `${kind[0]}${W}`, line: b.line });
            if (kind === 'strategy') strategy = lesson;
            else skillLesson = lesson;
            i++;
            break;
          }
          case 'reading':
          case 'listening': {
            const r = passageAt(file, s.blocks, i, `${P}p`, week);
            passage = r.passage;
            i = r.next;
            break;
          }
          case 'writing':
            output = { type: 'writing', task: writing(file, b, `${P}w`, week), lesson: null as unknown as Lesson };
            i++;
            break;
          case 'speaking':
            output = { type: 'speaking', task: speaking(file, b, `${P}k`, week), lesson: null as unknown as Lesson };
            i++;
            break;
          default:
            throw new ParseError(file, b.line, `unexpected block "${b.kind}" in DAY`);
        }
      }
      if (!context) throw new ParseError(file, s.line, `day ${day}: missing context (words in context)`);
      if (!grammar) throw new ParseError(file, s.line, `day ${day}: missing grammar`);
      if (!strategy) throw new ParseError(file, s.line, `day ${day}: missing strategy lesson`);
      if (!passage) throw new ParseError(file, s.line, `day ${day}: missing reading/listening`);
      if (!output) throw new ParseError(file, s.line, `day ${day}: missing writing/speaking`);
      const lesson = skillLesson as Lesson | null;
      if (!lesson || lesson.kind !== output.type) throw new ParseError(file, s.line, `day ${day}: missing ${output.type}-lesson`);
      output.lesson = lesson;
      words.push(...dayWords);
      days.push({ day, wordIds: dayWords.map((w) => w.id), context, grammar, strategy, passage, output });
    } else if (s.name === 'EXTRA') {
      const P = `w${W}x`;
      for (let i = 0; i < s.blocks.length; ) {
        const b = s.blocks[i];
        if (b.kind === 'exercises') {
          extra.exercises.push(...exercises(file, b.body, `${P}g${i}`, `g${W}`, week));
          i++;
        } else if (b.kind === 'reading' || b.kind === 'listening') {
          const r = passageAt(file, s.blocks, i, `${P}p${extra.passages.length + 1}`, week);
          extra.passages.push(r.passage);
          i = r.next;
        } else if (b.kind === 'writing') {
          extra.writing.push(writing(file, b, `${P}w${extra.writing.length + 1}`, week));
          i++;
        } else if (b.kind === 'speaking') {
          extra.speaking.push(speaking(file, b, `${P}k${extra.speaking.length + 1}`, week));
          i++;
        } else throw new ParseError(file, b.line, `unexpected block "${b.kind}" in EXTRA`);
      }
    } else if (s.name === 'SECTION') {
      testSecs.push(s);
    } else if (s.name !== 'TEST') {
      throw new ParseError(file, s.line, `unknown section "${s.name}"`);
    }
  }
  days.sort((a, b) => a.day - b.day);
  return {
    week: { week, band: meta.band, grammarTitle: meta.grammarTitle, theme: meta.theme, days, extra, test: testSections(file, testSecs, `w${W}t`, week) },
    words,
  };
}

export function parseExam(file: string, src: string): Exam {
  const { header, secs } = sections(file, src);
  const h = header ? (header as Line).text : '';
  const hm = /^@exam\s+(.+)$/.exec(h);
  if (!hm) throw new ParseError(file, 1, 'missing "@exam id | title | kind | week | minutes | pass" header');
  const [id, title, kind, week, minutes, pass] = splitArgs(hm[1]);
  if (!['placement', 'level', 'weekly'].includes(kind)) throw new ParseError(file, 1, 'bad exam kind');
  const introSec = secs.find((s) => s.name === 'INTRO');
  const intro = introSec ? introSec.pre.map((l) => l.text).join('\n').trim() : '';
  const sectionSecs = secs.filter((s) => s.name === 'SECTION');
  for (const s of secs) if (s.name !== 'INTRO' && s.name !== 'SECTION') throw new ParseError(file, s.line, `unknown section "${s.name}"`);
  return {
    id,
    title,
    kind: kind as Exam['kind'],
    week: Number(week),
    minutes: Number(minutes),
    passMark: Number(pass),
    intro,
    sections: testSections(file, sectionSecs, id, Number(week)),
  };
}
