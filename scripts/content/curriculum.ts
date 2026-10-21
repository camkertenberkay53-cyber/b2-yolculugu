// Reads curriculum.md (the single source of truth) into structured week records.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Band, CurriculumWeek } from '../../src/content/types';

export const ROOT = join(__dirname, '..', '..');

export function bandOf(week: number): Band {
  return week <= 4 ? 'A2' : week <= 16 ? 'B1' : 'B2';
}

export function loadCurriculum(path = join(ROOT, 'curriculum.md')): CurriculumWeek[] {
  const lines = readFileSync(path, 'utf8').split(/\r?\n/);
  const weeks: CurriculumWeek[] = [];
  let stage = '';
  let cur: CurriculumWeek | null = null;
  for (const line of lines) {
    const st = /^### ([A-Z0-9 ]+?[A-ZİŞĞÜÖÇ]+.*?) \(Hafta/.exec(line);
    if (st) stage = st[1].trim();
    const wm = /^#### Hafta (\d+) — (.+?) \| (.+)$/.exec(line);
    if (wm) {
      cur = {
        week: Number(wm[1]),
        band: bandOf(Number(wm[1])),
        stage,
        grammar: wm[2].trim(),
        theme: wm[3].trim(),
        parts: [],
        subthemes: '',
        writing: '',
        speaking: '',
        cumulative: '',
        wordTarget: 0,
      };
      weeks.push(cur);
      continue;
    }
    if (!cur) continue;
    let m: RegExpExecArray | null;
    if ((m = /^- G(\d): (.+)$/.exec(line))) cur.parts[Number(m[1]) - 1] = m[2].trim();
    else if ((m = /^- Tema[^:]*: (.+)$/.exec(line))) cur.subthemes = m[1].trim();
    else if ((m = /^- Yazma[^:]*: (.+)$/.exec(line))) cur.writing = m[1].trim();
    else if ((m = /^- Konuşma[^:]*: (.+)$/.exec(line))) cur.speaking = m[1].trim();
    else if ((m = /^- Kümülatif: (.+)$/.exec(line))) cur.cumulative = m[1].trim();
    else if ((m = /^- Kelime: (\d+)/.exec(line))) cur.wordTarget = Number(m[1]);
    else if ((m = /SEVİYE SINAVI|DENEME SINAVI/.exec(line)) && line.startsWith('- **→')) {
      cur.exam = cur.band;
    }
    if (/^## /.test(line) && weeks.length === 26) cur = null;
  }
  if (weeks.length !== 26) throw new Error(`curriculum.md: expected 26 weeks, found ${weeks.length}`);
  weeks.forEach((w, i) => {
    if (w.week !== i + 1) throw new Error(`curriculum.md: week order broken at ${w.week}`);
    if (w.parts.length !== 6 || w.parts.some((p) => !p)) throw new Error(`curriculum.md: week ${w.week} needs G1-G6`);
    if (!w.wordTarget) throw new Error(`curriculum.md: week ${w.week} missing Kelime target`);
  });
  return weeks;
}
