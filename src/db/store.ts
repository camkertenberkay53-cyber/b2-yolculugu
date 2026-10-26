// Minimal reactive layer: writes call `invalidate()`, screens re-run their queries.
// Only the screen in front refreshes right away; screens in the background (the tabs
// under a study session) refresh when they come back into view, so a tap inside a
// session never waits for the whole app to re-query.
import { NavigationContext } from 'expo-router/react-navigation';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';

type Listener = () => void;
const listeners = new Set<Listener>();
let version = 0;

/** Counters read by the automated UI tests (tap latency measurements). */
export const storeStats = { invalidations: 0, queryRuns: 0, queryMs: 0 };

let writes: Promise<unknown> = Promise.resolve();

/**
 * Runs a database write after the current tap has been drawn (next frame), so the
 * screen responds first. Writes keep their order.
 */
export function background(write: () => Promise<unknown>): void {
  writes = writes
    .then(() => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0))))
    .then(write)
    .catch((e) => console.warn('background write failed', e));
}

/** Waits until every queued background write is stored (before reading results back). */
export function flushBackground(): Promise<unknown> {
  return writes;
}

let scheduled = false;

/** Marks data as changed. Bursts of writes (one tap often writes 2–3 rows) refresh once. */
export function invalidate() {
  version++;
  storeStats.invalidations++;
  if (scheduled) return;
  scheduled = true;
  setTimeout(() => {
    scheduled = false;
    for (const l of [...listeners]) l();
  }, 0);
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Is this screen in front? Components outside any navigator (root layout) count as focused. */
function useFocused(): boolean {
  const nav = useContext(NavigationContext);
  const [focused, setFocused] = useState(() => nav?.isFocused() ?? true);
  useEffect(() => {
    if (!nav) return;
    setFocused(nav.isFocused());
    const offFocus = nav.addListener('focus', () => setFocused(true));
    const offBlur = nav.addListener('blur', () => setFocused(false));
    return () => {
      offFocus();
      offBlur();
    };
  }, [nav]);
  return focused;
}

/** Data version; frozen while the screen is in the background, caught up on focus. */
export function useDataVersion(): number {
  const focused = useFocused();
  const [v, setV] = useState(version);
  useEffect(() => {
    if (!focused) return;
    setV(version);
    return subscribe(() => setV(version));
  }, [focused]);
  return v;
}

/** Runs an async query and re-runs it whenever data changes or deps change. */
export function useQuery<T>(fn: () => Promise<T>, deps: unknown[] = []): { data: T | undefined; loading: boolean; reload: () => void } {
  const v = useDataVersion();
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    let alive = true;
    const t0 = Date.now();
    storeStats.queryRuns++;
    fnRef
      .current()
      .then((d) => {
        storeStats.queryMs += Date.now() - t0;
        if (alive) {
          setData(d);
          setLoading(false);
        }
      })
      .catch((e) => {
        console.warn('query failed', e);
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, tick, ...deps]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, reload };
}
