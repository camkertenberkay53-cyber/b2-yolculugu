import { addDays } from '../dates';
import { computeStreak } from '../streak';

const T = '2026-03-20';
const run = (end: string, n: number) => Array.from({ length: n }, (_, i) => addDays(end, -i));

describe('streak', () => {
  test('counts consecutive days including today', () => {
    const s = computeStreak(run(T, 5), T);
    expect(s.current).toBe(5);
    expect(s.activeToday).toBe(true);
    expect(s.atRisk).toBe(false);
  });

  test('today not studied yet → streak kept but at risk', () => {
    const s = computeStreak(run(addDays(T, -1), 4), T);
    expect(s.current).toBe(4);
    expect(s.atRisk).toBe(true);
  });

  test('one rest day per week does not break the streak', () => {
    const dates = [...run(T, 3), ...run(addDays(T, -4), 5)];
    const s = computeStreak(dates, T);
    expect(s.current).toBe(8);
    expect(s.restDaysUsed).toContain(addDays(T, -3));
  });

  test('two missed days in a row break it', () => {
    const dates = [...run(T, 2), ...run(addDays(T, -4), 5)];
    expect(computeStreak(dates, T).current).toBe(2);
  });

  test('best streak is remembered', () => {
    const dates = [...run('2026-01-31', 12), ...run(T, 2)];
    expect(computeStreak(dates, T).best).toBe(12);
  });

  test('empty history', () => {
    expect(computeStreak([], T)).toMatchObject({ current: 0, best: 0, atRisk: false });
  });
});
