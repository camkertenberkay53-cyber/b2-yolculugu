// Tiny global toast queue (badge earned, saved, …).
type Toast = { id: number; title: string; body?: string; icon?: string };
type L = (t: Toast) => void;
const listeners = new Set<L>();
let n = 0;

export function showToast(title: string, body?: string, icon?: string) {
  const t = { id: ++n, title, body, icon };
  for (const l of listeners) l(t);
}

export function onToast(l: L): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export type { Toast };
