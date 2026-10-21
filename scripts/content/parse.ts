// Parser for the content DSL described in content/README.md.
import type {
  Cefr,
  DayContent,
  Exam,
  ExamSection,
  Exercise,
  GrammarPart,
  Passage,
  Pos,
  Skill,
  SpeakingKind,
  SpeakingTask,
  WeekContent,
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
    if (text.startsWith('@')) {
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
  const f = fields(file, l, 8);
  const [en, tr, pos, level, ex, exTr, family, coll] = f;
  if (!POS.includes(pos as Pos)) throw new ParseError(file, l.n, `unknown pos "${pos}"`);
  if (!CEFR.includes(level as Cefr)) throw new ParseError(file, l.n, `unknown level "${level}"`);
  return {
    id: wordId(en, pos as Pos),
    en,
    tr,
    pos: pos as Pos,
    level: level as Cefr,
    ex,
    exTr,
    family: listItems(family),
    coll: listItems(coll),
    week,
    day,
  };
}

/**
 * Parses an exercise line. `defaultTopic` is used unless the line overrides it with
 * `type@part` (same week, other part) or `type#g03.2` (explicit topic).
 */
export function parseExercise(file: string, l: Line, id: string, defaultTopic: string, week: number): Exercise {
  const head = l.text.split('|')[0].trim();
  const hm = /^([a-z]+)(?:@(\d))?(?:#([a-z]\d\d(?:\.\d)?))?$/.exec(head);
  if (!hm) throw new ParseError(file, l.n, `bad exercise head "${head}"`);
  const type = hm[1];
  let topic = defaultTopic;
  if (hm[2]) topic = `g${pad2(week)}.${hm[2]}`;
  if (hm[3]) topic = hm[3];
  const rest = l.text.slice(l.text.indexOf('|') + 1);
  const line: Line = { n: l.n, text: rest };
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

function grammarBody(lines: Line[]): string {
  return lines
    .map((l) => l.text)
    .join('\n')
    .replace(/^\n+|\n+$/g, '');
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
        sec.speaking = speaking(file, b, `${sid}-k`, week);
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
      let output: DayContent['output'] | null = null;
      const dayWords: Word[] = [];
      for (let i = 0; i < s.blocks.length; ) {
        const b = s.blocks[i];
        switch (b.kind) {
          case 'words':
            for (const l of nonEmpty(b.body)) dayWords.push(parseWordLine(file, l, week, day));
            i++;
            break;
          case 'grammar': {
            const part = Number(b.args[0]);
            if (!(part >= 1 && part <= 6)) throw new ParseError(file, b.line, 'grammar part must be 1-6');
            const gp: GrammarPart = { id: `g${W}.${part}`, part, title: b.args[1] ?? '', body: grammarBody(b.body) };
            if (!gp.title) throw new ParseError(file, b.line, 'grammar needs a title');
            const ex = s.blocks[i + 1];
            if (ex?.kind !== 'exercises') throw new ParseError(file, b.line, 'grammar must be followed by exercises');
            grammar = { part: gp, exercises: exercises(file, ex.body, `${P}g`, gp.id, week) };
            i += 2;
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
            output = { type: 'writing', task: writing(file, b, `${P}w`, week) };
            i++;
            break;
          case 'speaking':
            output = { type: 'speaking', task: speaking(file, b, `${P}k`, week) };
            i++;
            break;
          default:
            throw new ParseError(file, b.line, `unexpected block "${b.kind}" in DAY`);
        }
      }
      if (!grammar) throw new ParseError(file, s.line, `day ${day}: missing grammar`);
      if (!passage) throw new ParseError(file, s.line, `day ${day}: missing reading/listening`);
      if (!output) throw new ParseError(file, s.line, `day ${day}: missing writing/speaking`);
      words.push(...dayWords);
      days.push({ day, wordIds: dayWords.map((w) => w.id), grammar, passage, output });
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
