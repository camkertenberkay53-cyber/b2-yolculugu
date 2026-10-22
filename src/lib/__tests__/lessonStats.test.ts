import type { Lesson } from '@/content/types';

import { lessonStats, sectionStats } from '../lessonStats';

const sec = (body: string) => ({ id: 'x', kind: 'use' as const, title: 'T', body, checks: [] });

describe('lessonStats', () => {
  it('counts examples per heading, verdicts and tables', () => {
    const st = sectionStats(sec('## 1. A\n> I work. — Çalışırım.\n> We go. — Gideriz.\n## 2. B\n> She reads.\n✗ He work.\n✓ He works.\n| a | b |\n|---|---|\n| c | d |\n- item\n~ x ; y'));
    expect(st.examples).toBe(3);
    expect(st.untranslated).toBe(1);
    expect(st.examplesPerHeading).toEqual([2, 1]);
    expect(st.wrong).toBe(1);
    expect(st.right).toBe(1);
    expect(st.tableRows).toBe(2);
    expect(st.bullets).toBe(1);
    expect(st.chips).toBe(2);
  });
  it('estimates minutes from words, examples and checks', () => {
    const words = Array.from({ length: 400 }, () => 'kelime').join(' ');
    const l: Lesson = { id: 'g01.1', kind: 'grammar', title: 'T', week: 1, day: 1, sections: [sec(words)] };
    expect(lessonStats(l).minutes).toBeCloseTo(2, 1);
  });
});
