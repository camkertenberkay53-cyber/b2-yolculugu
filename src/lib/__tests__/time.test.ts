import { ActiveTimer, estimate, totalHours, type DailyTime } from '../time';
import { addDays } from '../dates';

describe('ActiveTimer', () => {
  test('counts time between interactions', () => {
    const t = new ActiveTimer(180_000);
    t.start(0);
    t.tick(30_000);
    t.tick(90_000);
    expect(t.seconds()).toBe(90);
  });

  test('idle gaps are capped and background pauses stop counting', () => {
    const t = new ActiveTimer(180_000);
    t.start(0);
    t.tick(10 * 60_000); // 10 min idle → only 3 min counted
    expect(t.seconds()).toBe(180);
    t.pause(10 * 60_000 + 20_000);
    expect(t.seconds()).toBe(200);
    t.tick(60 * 60_000); // first tick after pause restarts, nothing added
    expect(t.seconds()).toBe(200);
    t.tick(60 * 60_000 + 5_000);
    expect(t.seconds()).toBe(205);
  });
});

describe('estimate', () => {
  test('totals active + passive', () => {
    const d: DailyTime[] = [
      { date: '2026-01-01', activeSec: 3600, passiveMin: 30 },
      { date: '2026-01-02', activeSec: 1800, passiveMin: 0 },
    ];
    expect(totalHours(d)).toEqual({ active: 1.5, passive: 0.5, total: 2 });
  });

  test('pace-based weeks to B2', () => {
    const start = '2026-01-01';
    const today = addDays(start, 13);
    const days: DailyTime[] = Array.from({ length: 14 }, (_, i) => ({ date: addDays(start, i), activeSec: 2 * 3600, passiveMin: 0 }));
    const completionDates = Array.from({ length: 14 }, (_, i) => addDays(start, i));
    const e = estimate({ today, startDate: start, completionDates, days });
    expect(e.daysPerWeek).toBeCloseTo(7);
    expect(e.hoursPerWeek).toBeCloseTo(14);
    expect(e.weeksByProgram).toBeCloseTo((182 - 14) / 7);
    expect(e.weeksByHours).toBeCloseTo((350 - 28) / 14);
    expect(e.weeks).toBeCloseTo(Math.max((182 - 14) / 7, (350 - 28) / 14));
    expect(e.eta).not.toBeNull();
  });

  test('no activity → no estimate', () => {
    const e = estimate({ today: '2026-01-05', startDate: '2026-01-01', completionDates: [], days: [] });
    expect(e.weeks).toBeNull();
  });
});
