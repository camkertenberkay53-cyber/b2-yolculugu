import { readFileSync } from 'node:fs';
import { usEnglishIssues } from '../../src/lib/usEnglish';
for (const f of process.argv.slice(2)) {
  const t = readFileSync(f, 'utf8');
  t.split('\n').forEach((l, i) => { for (const x of usEnglishIssues(l)) console.log(`${f}:${i + 1} [${x.level}] ${x.match} → ${x.suggestion}`); });
}
