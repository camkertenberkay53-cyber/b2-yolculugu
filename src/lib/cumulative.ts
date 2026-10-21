// Chooses review exercises from earlier weeks (cumulative learning).
import type { Exercise } from '@/content/types';

import { sample } from './rng';
import { smoothedAccuracy, topicWeek, type TopicStat } from './weak';

/**
 * Picks `n` exercises from earlier weeks. Weeks are weighted by recency and by how weak the
 * learner is on that week's grammar, so older but shaky topics keep coming back.
 */
export function pickCumulative(
  week: number,
  pools: Record<number, Exercise[]>,
  stats: TopicStat[],
  n: number,
  rnd: () => number,
  exclude: Set<string> = new Set(),
): Exercise[] {
  const weeks = Object.keys(pools)
    .map(Number)
    .filter((w) => w < week && pools[w].length);
  if (!weeks.length) return [];
  const acc = new Map<number, number>();
  for (const s of stats) {
    if (!s.topic.startsWith('g')) continue;
    const w = topicWeek(s.topic);
    const cur = acc.get(w);
    const a = smoothedAccuracy(s);
    acc.set(w, cur === undefined ? a : Math.min(cur, a));
  }
  const weight = (w: number) => {
    const recency = 1 / Math.sqrt(week - w);
    const weakness = 1 - (acc.get(w) ?? 0.7);
    return recency + 2 * weakness;
  };
  const out: Exercise[] = [];
  const used = new Set(exclude);
  for (let i = 0; i < n * 4 && out.length < n; i++) {
    const total = weeks.reduce((s, w) => s + weight(w), 0);
    let r = rnd() * total;
    let chosen = weeks[0];
    for (const w of weeks) {
      r -= weight(w);
      if (r <= 0) {
        chosen = w;
        break;
      }
    }
    const cand = sample(
      pools[chosen].filter((e) => !used.has(e.id) && e.type !== 'dict'),
      1,
      rnd,
    )[0];
    if (cand) {
      used.add(cand.id);
      out.push(cand);
    }
  }
  return out;
}
