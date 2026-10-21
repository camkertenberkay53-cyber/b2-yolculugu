// Accuracy per topic and "weakest topic" selection for Zayıf Konu Takviyesi.

export interface TopicStat {
  topic: string;
  correct: number;
  total: number;
}

export const MIN_ATTEMPTS = 4;

/** Laplace-smoothed accuracy so 1/1 isn't "100%" and 0/1 isn't "0%". */
export function smoothedAccuracy(s: TopicStat): number {
  return (s.correct + 1) / (s.total + 2);
}

/** Merges part-level stats (g05.3) into week-level topics (g05) as well. */
export function rollUp(stats: TopicStat[]): TopicStat[] {
  const map = new Map<string, TopicStat>();
  const add = (topic: string, s: TopicStat) => {
    const cur = map.get(topic) ?? { topic, correct: 0, total: 0 };
    cur.correct += s.correct;
    cur.total += s.total;
    map.set(topic, cur);
  };
  for (const s of stats) {
    add(s.topic, s);
    const dot = s.topic.indexOf('.');
    if (dot > 0) add(s.topic.slice(0, dot), s);
  }
  return [...map.values()];
}

export function topicWeek(topic: string): number {
  const m = /^[a-z](\d\d)/.exec(topic);
  return m ? Number(m[1]) : 0;
}

/**
 * Weakest grammar topics the learner has already met (week <= currentWeek). Part-level
 * topics are preferred when they have enough data, so practice is focused.
 * `boost` adds placement-test weaknesses (topic → extra weight 0..1).
 */
export function weakestTopics(
  stats: TopicStat[],
  currentWeek: number,
  opts: { prefix?: string; limit?: number; boost?: Record<string, number> } = {},
): { topic: string; accuracy: number; total: number }[] {
  const prefix = opts.prefix ?? 'g';
  const boost = opts.boost ?? {};
  const all = rollUp(stats).filter((s) => s.topic.startsWith(prefix) && topicWeek(s.topic) <= currentWeek);
  const scored = all
    .filter((s) => s.total >= MIN_ATTEMPTS || boost[s.topic])
    .map((s) => ({ topic: s.topic, accuracy: s.total ? s.correct / s.total : 0, total: s.total, score: smoothedAccuracy(s) - (boost[s.topic] ?? 0) }));
  for (const t of Object.keys(boost)) {
    if (t.startsWith(prefix) && topicWeek(t) <= currentWeek && !scored.some((s) => s.topic === t))
      scored.push({ topic: t, accuracy: 0, total: 0, score: 0.5 - boost[t] });
  }
  scored.sort((a, b) => a.score - b.score || (a.topic.includes('.') ? -1 : 1));
  // Avoid listing both g05 and g05.3: keep the most specific weak entry per week.
  const seen = new Set<string>();
  const out: { topic: string; accuracy: number; total: number }[] = [];
  for (const s of scored) {
    const wk = s.topic.slice(0, 3);
    if (seen.has(wk)) continue;
    seen.add(wk);
    out.push({ topic: s.topic, accuracy: s.accuracy, total: s.total });
    if (out.length >= (opts.limit ?? 3)) break;
  }
  return out;
}

export function accuracyBySkill(stats: TopicStat[]): Record<string, { correct: number; total: number }> {
  const out: Record<string, { correct: number; total: number }> = {};
  for (const s of stats) {
    const k = s.topic[0];
    out[k] = out[k] ?? { correct: 0, total: 0 };
    out[k].correct += s.correct;
    out[k].total += s.total;
  }
  return out;
}
