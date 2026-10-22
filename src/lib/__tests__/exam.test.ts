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
