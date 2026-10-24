import { placementSummary, scoreExam, writingScore } from '../examScore';
import { grade, orderChips } from '../grade';
import { validateBackup, makeBackup } from '../backup';
import type { Exercise } from '@/content/types';

describe('exam scoring', () => {
  test('weights sections and reports per skill', () => {
    const r = scoreExam([
      { skill: 'grammar', score: 1, weight: 10 },
      { skill: 'vocab', score: 0.5, weight: 10 },
    ]);
    expect(r.total).toBe(75);
    expect(r.skills).toEqual({ grammar: 100, vocab: 50 });
  });
  test('writing score mixes checklist and length', () => {
    expect(writingScore(5, 5, 50, 40, 60)).toBeCloseTo(1);
    expect(writingScore(0, 5, 50, 40, 60)).toBeCloseTo(0.3);
    expect(writingScore(5, 5, 20, 40, 60)).toBeCloseTo(0.85);
  });
  test('placement keeps at most six weak grammar topics', () => {
    const acc: Record<string, [number, number]> = {};
    for (let i = 1; i <= 9; i++) acc[`g0${i}.1`] = [0, 1];
    acc['v01'] = [0, 3];
    const s = placementSummary({ vocab: 20, grammar: 90 }, acc, 30);
    const keys = Object.keys(s.weak);
    expect(keys.filter((k) => k.startsWith('g'))).toHaveLength(6);
    expect(keys).toContain('skill:vocab');
    expect(keys).not.toContain('v01');
  });
});

describe('grading', () => {
  const base = { id: 'x', topic: 'g01.1', exp: 'açıklama' };
  test('gap accepts contractions', () => {
    const e: Exercise = { ...base, type: 'gap', q: 'I ___ like it.', answers: ["don't"] };
    expect(grade(e, 'do not').correct).toBe(true);
  });
  test('order compares normalised sentences', () => {
    const e: Exercise = { ...base, type: 'order', answer: 'My brother goes to work by bus.', alts: [] };
    expect(grade(e, orderChips('My brother goes to work by bus.')).correct).toBe(true);
    expect(grade(e, ['bus', 'by', 'goes']).correct).toBe(false);
  });
  test('dictation tolerates one typo as "almost"', () => {
    const e: Exercise = { ...base, type: 'dict', answer: 'My boss wants to see me at four.' };
    const g = grade(e, 'My boss wants to se me at four');
    expect(g.correct).toBe(true);
    expect(g.verdict).toBe('almost');
  });
});

describe('backup validation', () => {
  const tables = ['kv', 'srs', 'notes', 'completions', 'sessions'];
  test('accepts a valid backup and summarises it', () => {
    const b = makeBackup(1, { kv: [], srs: [{ word_id: 'a-n', ef: 2.5 }], completions: [{ week: 1, day: 1, date: '2026-01-01' }], sessions: [{ seconds: 600 }], notes: [] });
    const v = validateBackup(JSON.parse(JSON.stringify(b)), tables, 1);
    expect(v.ok).toBe(true);
    if (v.ok) expect(v.summary).toMatchObject({ completedDays: 1, words: 1, minutes: 10 });
  });
  test('rejects foreign files, newer schemas and unknown tables', () => {
    expect(validateBackup({ app: 'other' }, tables, 1).ok).toBe(false);
    expect(validateBackup({ ...makeBackup(2, {}), tables: {} }, tables, 1).ok).toBe(false);
    expect(validateBackup(makeBackup(1, { evil: [] }), tables, 1).ok).toBe(false);
    expect(validateBackup(makeBackup(1, { kv: [{ 'x;drop': 1 }] }), tables, 1).ok).toBe(false);
  });
});

describe('level exam rules', () => {
  const { levelPass, parseAiScore, scoreExam } = require('../examScore');
  it('weighs skills equally for level exams', () => {
    const r = scoreExam(
      [
        { skill: 'vocab', score: 1, weight: 15 },
        { skill: 'grammar', score: 0.5, weight: 20 },
        { skill: 'writing', score: 0.6, weight: 6 },
      ],
      { equalSkills: true },
    );
    expect(r.skills).toEqual({ vocab: 100, grammar: 50, writing: 60 });
    expect(r.total).toBe(70);
  });
  it('fails when one section is below 50 even if the total passes', () => {
    expect(levelPass(80, { vocab: 95, grammar: 90, speaking: 45 }, 70)).toEqual({ passed: false, weakSkills: ['speaking'] });
    expect(levelPass(72, { vocab: 70, grammar: 74, speaking: 50 }, 70)).toEqual({ passed: true, weakSkills: [] });
    expect(levelPass(65, { vocab: 70, grammar: 60 }, 70).passed).toBe(false);
  });
  it('boundaries: total 70 with a section at 49 fails, total 70 with every section at 50 passes', () => {
    // Same numbers as the end-to-end boundary runs (B2 exam).
    const fail = { vocab: 80, grammar: 75, reading: 71, listening: 73, writing: 49, speaking: 72 };
    const pass = { vocab: 80, grammar: 80, reading: 82, listening: 80, writing: 50, speaking: 50 };
    const total = (s: Record<string, number>) => scoreExam(Object.entries(s).map(([skill, v]) => ({ skill, score: v / 100, weight: 1 })), { equalSkills: true }).total;
    expect(total(fail)).toBe(70);
    expect(levelPass(70, fail, 70)).toEqual({ passed: false, weakSkills: ['writing'] });
    expect(total(pass)).toBe(70);
    expect(levelPass(70, pass, 70)).toEqual({ passed: true, weakSkills: [] });
    expect(levelPass(69, pass, 70).passed).toBe(false);
  });
  it('parses the AI score section', () => {
    expect(parseAiScore('## Genel\nİyi.\n\n## Puan\nGörev: 4/5, Düzen: 3/5, Kelime: 4/5, Gramer: 3/5\n\n## Düzeltmeler\n1. x')).toBeCloseTo(0.7);
    expect(parseAiScore('## Puan\nGörev yerine getirme 5 · Düzen ve bağlaçlar 4 · Kelime çeşitliliği 4 · Gramer doğruluğu 3')).toBeCloseTo(0.8);
    expect(parseAiScore('Puan yok')).toBeNull();
  });
});
