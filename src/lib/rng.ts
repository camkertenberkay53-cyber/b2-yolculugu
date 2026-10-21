// Small deterministic PRNG so shuffles are stable within a session/day.

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFor(key: string): () => number {
  return mulberry32(hashString(key));
}

export function shuffle<T>(arr: readonly T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample<T>(arr: readonly T[], n: number, rnd: () => number): T[] {
  return shuffle(arr, rnd).slice(0, n);
}

/** Shuffles until the order differs from the original (for word-order exercises). */
export function scramble<T>(arr: readonly T[], rnd: () => number): T[] {
  if (arr.length < 2) return [...arr];
  for (let i = 0; i < 10; i++) {
    const s = shuffle(arr, rnd);
    if (s.some((x, k) => x !== arr[k])) return s;
  }
  return [...arr].reverse();
}
