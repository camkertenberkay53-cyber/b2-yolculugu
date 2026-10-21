import { addDays } from '../dates';
import { MIN_EF, isDue, newCard, nextEf, review } from '../sm2';

const T = '2026-01-10';

describe('SM-2', () => {
  test('new card is due immediately with EF 2.5', () => {
    const c = newCard('decide-v', T);
    expect(c.ef).toBe(2.5);
    expect(isDue(c, T)).toBe(true);
  });

  test('EF formula matches SM-2 for q=5, 3, 1', () => {
    expect(nextEf(2.5, 5)).toBeCloseTo(2.6);
    expect(nextEf(2.5, 3)).toBeCloseTo(2.36);
    expect(nextEf(2.5, 1)).toBeCloseTo(1.96);
    expect(nextEf(1.3, 1)).toBe(MIN_EF);
  });

  test('easy answers follow 1, 6, interval*EF', () => {
    let c = newCard('x', T);
    c = review(c, 'easy', T);
    expect(c.interval).toBe(1);
    expect(c.due).toBe(addDays(T, 1));
    c = review(c, 'easy', c.due);
    expect(c.interval).toBe(6);
    const before = c;
    c = review(c, 'easy', c.due);
    expect(c.interval).toBe(Math.round(6 * c.ef));
    expect(c.reps).toBe(3);
    expect(c.due).toBe(addDays(before.due, c.interval));
  });

  test('"Bilmiyorum" resets repetitions and counts a lapse for known cards', () => {
    let c = newCard('x', T);
    c = review(c, 'easy', T);
    c = review(c, 'easy', c.due);
    const d = c.due;
    c = review(c, 'again', d);
    expect(c.reps).toBe(0);
    expect(c.interval).toBe(1);
    expect(c.lapses).toBe(1);
    expect(c.due).toBe(addDays(d, 1));
  });

  test('"Zor" grows the interval more slowly than "Kolay"', () => {
    let c = newCard('x', T);
    c = review(c, 'easy', T);
    c = review(c, 'easy', c.due);
    const hard = review(c, 'hard', c.due);
    const easy = review(c, 'easy', c.due);
    expect(hard.interval).toBeLessThan(easy.interval);
    expect(hard.interval).toBeGreaterThan(c.interval);
  });

  test('EF never drops below 1.3 and interval is capped', () => {
    let c = newCard('x', T);
    for (let i = 0; i < 20; i++) c = review(c, 'again', T);
    expect(c.ef).toBe(MIN_EF);
    c = { ...c, reps: 10, interval: 300, ef: 2.5 };
    c = review(c, 'easy', T);
    expect(c.interval).toBeLessThanOrEqual(365);
  });
});
