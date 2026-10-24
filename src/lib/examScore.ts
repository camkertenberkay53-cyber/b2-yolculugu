// Exam scoring: per-skill percentages and overall score (pure, unit-tested).
import type { Skill } from '@/content/types';

export interface SectionResult {
  skill: Skill;
  /** 0..1 */
  score: number;
  /** relative weight (number of items, or a fixed weight for productive skills) */
  weight: number;
}

/** Productive skills count like 6 objective items so they matter but don't dominate. */
export const PRODUCTIVE_WEIGHT = 6;

/**
 * Skill percentages and total. Level exams weigh every skill equally (like the separate
 * papers of a Cambridge exam); other exams weigh by number of items.
 */
export function scoreExam(results: SectionResult[], opts: { equalSkills?: boolean } = {}): { total: number; skills: Partial<Record<Skill, number>> } {
  const agg: Partial<Record<Skill, { s: number; w: number }>> = {};
  for (const r of results) {
    const a = (agg[r.skill] = agg[r.skill] ?? { s: 0, w: 0 });
    a.s += r.score * r.weight;
    a.w += r.weight;
  }
  const skills: Partial<Record<Skill, number>> = {};
  let s = 0;
  let w = 0;
  for (const [k, v] of Object.entries(agg) as [Skill, { s: number; w: number }][]) {
    skills[k] = v.w ? Math.round((v.s / v.w) * 100) : 0;
    s += v.s;
    w += v.w;
  }
  if (opts.equalSkills) {
    const vals = Object.values(skills) as number[];
    return { total: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0, skills };
  }
  return { total: w ? Math.round((s / w) * 100) : 0, skills };
}

/** Minimum score every section of a level exam must reach. */
export const SECTION_MIN = 50;

/** Level exam pass rule: total ≥ pass mark AND no skill below SECTION_MIN. */
export function levelPass(total: number, skills: Partial<Record<Skill, number>>, passMark: number): { passed: boolean; weakSkills: Skill[] } {
  const weakSkills = (Object.entries(skills) as [Skill, number][]).filter(([, v]) => v < SECTION_MIN).map(([k]) => k);
  return { passed: total >= passMark && weakSkills.length === 0, weakSkills };
}

/**
 * Reads the four 0–5 criteria from the AI feedback's "## Puan" section
 * (task, organisation, vocabulary, grammar) → 0..1, or null if not found.
 */
export function parseAiScore(feedback: string): number | null {
  const m = /##\s*Puan\s*\n([\s\S]*?)(?:\n##|$)/i.exec(feedback);
  if (!m) return null;
  const nums = [...m[1].matchAll(/(\d(?:[.,]\d)?)\s*(?:\/\s*5)?/g)].map((x) => Number(x[1].replace(',', '.'))).filter((n) => n >= 0 && n <= 5);
  if (nums.length < 4) return null;
  const four = nums.slice(0, 4);
  return four.reduce((a, b) => a + b, 0) / 20;
}

/** Self-assessment checklist + word count → 0..1 score for an exam writing task. */
export function writingScore(checked: number, total: number, words: number, minWords: number, maxWords: number): number {
  const check = total ? checked / total : 0;
  const len = words < minWords ? words / minWords : words > maxWords * 1.25 ? 0.8 : 1;
  return Math.max(0, Math.min(1, 0.7 * check + 0.3 * len));
}

/** Placement result → label + weak areas (topic → weight). */
export function placementSummary(skills: Partial<Record<Skill, number>>, topicAcc: Record<string, [number, number]>, total: number) {
  const level = total >= 80 ? 'A2+ (B1’e yakın)' : total >= 60 ? 'A2' : total >= 40 ? 'A2 başlangıç' : 'A1–A2';
  const weak: Record<string, number> = {};
  // Grammar topics only (vocab/reading/listening are summarised per skill below), the
  // six weakest at most so the early-weeks support stays focused.
  Object.entries(topicAcc)
    .filter(([topic, [, n]]) => topic.startsWith('g') && n > 0)
    .map(([topic, [ok, n]]) => ({ topic, acc: ok / n }))
    .filter((x) => x.acc < 0.67)
    .sort((a, b) => a.acc - b.acc || a.topic.localeCompare(b.topic))
    .slice(0, 6)
    .forEach((x) => (weak[x.topic] = Math.round((1 - x.acc) * 100) / 100));
  for (const [skill, pct] of Object.entries(skills)) {
    if (pct !== undefined && pct < 60) weak[`skill:${skill}`] = Math.round((1 - pct / 100) * 100) / 100;
  }
  return { level, weak };
}
