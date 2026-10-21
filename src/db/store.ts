// Minimal reactive layer: writes call `invalidate()`, screens re-run their queries.
import { useCallback, useEffect, useRef, useState } from 'react';

type Listener = () => void;
const listeners = new Set<Listener>();
let version = 0;

export function invalidate() {
  version++;
  for (const l of [...listeners]) l();
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useDataVersion(): number {
  const [v, setV] = useState(version);
  useEffect(() => subscribe(() => setV(version)), []);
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
    fnRef
      .current()
      .then((d) => {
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
