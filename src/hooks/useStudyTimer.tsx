// Measures real study time in a screen: counts time between user interactions (capped
// idle gaps), pauses when the app goes to the background, saves a session on finish/unmount.
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { AppState, View } from 'react-native';

import { addSession } from '@/db/repo';
import { ActiveTimer } from '@/lib/time';

export function useStudyTimer(kind: string, week?: number, day?: number) {
  const timer = useRef<ActiveTimer | null>(null);
  const saved = useRef(false);
  if (timer.current === null) timer.current = new ActiveTimer();

  useEffect(() => {
    const t = timer.current!;
    t.start(Date.now());
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') t.start(Date.now());
      else t.pause(Date.now());
    });
    return () => {
      sub.remove();
      if (!saved.current) {
        t.pause(Date.now());
        void addSession(kind, t.seconds(), week, day);
      }
    };
  }, [kind, week, day]);

  const tick = useCallback(() => {
    timer.current?.tick(Date.now());
  }, []);

  /** Saves the session now (call when the block is finished). Returns seconds. */
  const finish = useCallback(async () => {
    const t = timer.current!;
    t.pause(Date.now());
    const s = t.seconds();
    if (!saved.current) {
      saved.current = true;
      await addSession(kind, s, week, day);
    }
    return s;
  }, [kind, week, day]);

  return { tick, finish };
}

/** Wrap a session screen; every touch counts as activity without stealing the touch. */
export function ActivityCapture({ onActivity, children }: { onActivity: () => void; children: ReactNode }) {
  return (
    <View
      style={{ flex: 1 }}
      onStartShouldSetResponderCapture={() => {
        onActivity();
        return false;
      }}>
      {children}
    </View>
  );
}
