import { addDays } from '../dates';
import {
  canTakeLevelExam,
  currentDay,
  fromIndex,
  gateFor,
  levelExamFor,
  lockState,
  pendingLevelExam,
  scheduleDelta,
  type Completion,
  type ProgramHistory,
} from '../program';

const T = '2026-02-01';

function completeUpTo(n: number, date = (i: number) => addDays('2025-01-01', i)): Completion[] {
  return Array.from({ length: n }, (_, i) => ({ ...fromIndex(i), date: date(i) }));
}

describe('program locks', () => {
  test('fresh start: week 1 day 1 open, day 2 locked by previous', () => {
    const h: ProgramHistory = { completions: [], levelExams: {} };
    expect(currentDay(h)).toEqual({ week: 1, day: 1 });
    expect(lockState(h, { week: 1, day: 1 }, T).kind).toBe('open');
    expect(lockState(h, { week: 1, day: 2 }, T)).toEqual({ kind: 'previous', need: { week: 1, day: 1 } });
  });

  test('after finishing today the next day opens, but at most 2 per calendar day', () => {
    const h: ProgramHistory = { completions: [{ week: 1, day: 1, date: T }], levelExams: {} };
    expect(lockState(h, { week: 1, day: 2 }, T).kind).toBe('open');
    h.completions.push({ week: 1, day: 2, date: T });
    expect(lockState(h, { week: 1, day: 3 }, T).kind).toBe('daily-limit');
    expect(lockState(h, { week: 1, day: 3 }, addDays(T, 1)).kind).toBe('open');
  });

  test('missed days are not punished: program continues where it stopped', () => {
    const h: ProgramHistory = { completions: completeUpTo(3), levelExams: {} };
    const later = addDays(T, 30);
    expect(currentDay(h)).toEqual({ week: 1, day: 4 });
    expect(lockState(h, { week: 1, day: 4 }, later).kind).toBe('open');
  });

  test('week 5 stays locked until the A2 exam is passed', () => {
    const h: ProgramHistory = {
      completions: completeUpTo(28),
      levelExams: { A2: { taken: true, passed: false, best: 55, retakeReady: false } },
    };
    expect(gateFor(5)).toBe('A2');
    expect(lockState(h, { week: 5, day: 1 }, T)).toEqual({ kind: 'level', band: 'A2' });
    expect(canTakeLevelExam(h, 'A2', T)).toBe(false);
    h.levelExams.A2!.retakeReady = true;
    expect(canTakeLevelExam(h, 'A2', T)).toBe(true);
    h.levelExams.A2 = { taken: true, passed: true, best: 74, retakeReady: false };
    expect(lockState(h, { week: 5, day: 1 }, T).kind).toBe('open');
  });

  test('week 17 requires B1 pass', () => {
    const h: ProgramHistory = {
      completions: completeUpTo(16 * 7),
      levelExams: { A2: { taken: true, passed: true, best: 80, retakeReady: false } },
    };
    expect(lockState(h, { week: 17, day: 1 }, T)).toEqual({ kind: 'level', band: 'B1' });
  });

  test('a failed level exam is the pending step (A2/B1 gate, B2 at the end)', () => {
    const h: ProgramHistory = { completions: completeUpTo(27), levelExams: {} };
    expect(pendingLevelExam(h)).toBeNull(); // exam day not reached yet
    h.completions = completeUpTo(28);
    h.levelExams = { A2: { taken: true, passed: false, best: 70, retakeReady: false } };
    expect(pendingLevelExam(h)).toBe('A2');
    h.levelExams.A2!.passed = true;
    expect(pendingLevelExam(h)).toBeNull();
    const end: ProgramHistory = {
      completions: completeUpTo(26 * 7),
      levelExams: { A2: { taken: true, passed: true, best: 80, retakeReady: false }, B1: { taken: true, passed: true, best: 80, retakeReady: false }, B2: { taken: true, passed: false, best: 70, retakeReady: false } },
    };
    expect(pendingLevelExam(end)).toBe('B2');
    end.levelExams.B2!.passed = true;
    expect(pendingLevelExam(end)).toBeNull();
  });

  test('level exam days', () => {
    expect(levelExamFor({ week: 4, day: 7 })).toBe('A2');
    expect(levelExamFor({ week: 16, day: 7 })).toBe('B1');
    expect(levelExamFor({ week: 26, day: 7 })).toBe('B2');
    expect(levelExamFor({ week: 5, day: 7 })).toBeNull();
  });

  test('schedule delta: ahead/behind', () => {
    const start = '2026-01-01';
    const h: ProgramHistory = { completions: completeUpTo(10), levelExams: {} };
    expect(scheduleDelta(h, start, '2026-01-10')).toBe(0);
    expect(scheduleDelta(h, start, '2026-01-15')).toBe(-5);
    expect(scheduleDelta(h, start, '2026-01-08')).toBe(2);
  });
});
