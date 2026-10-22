// Reference lexicon from CEFR-J Wordlist 1.5 (A1–B2) and Octanove C1/C2 profile.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Cefr, Pos } from '../../src/content/types';
import { ROOT } from '../content/curriculum';

export type RefLevel = Cefr | 'C2';
export const LEVEL_RANK: Record<RefLevel, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };

const POS_MAP: Record<string, Pos> = {
  noun: 'n',
  verb: 'v',
  'modal auxiliary': 'v',
  'be-verb': 'v',
  'do-verb': 'v',
  'have-verb': 'v',
  adjective: 'adj',
  adverb: 'adv',
  preposition: 'prep',
  conjunction: 'conj',
  pronoun: 'pron',
  determiner: 'det',
  number: 'num',
  interjection: 'int',
  'infinitive-to': 'prep',
};

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

export interface Lexicon {
  /** headword → lowest level for any POS */
  min: Map<string, RefLevel>;
  /** `headword|pos` → level */
  byPos: Map<string, RefLevel>;
}

let cached: Lexicon | null = null;

export function loadLexicon(): Lexicon {
  if (cached) return cached;
  const min = new Map<string, RefLevel>();
  const byPos = new Map<string, RefLevel>();
  const add = (head: string, pos: string, level: RefLevel) => {
    for (const variant of head.split('/')) {
      const h = variant.trim().toLowerCase();
      if (!h) continue;
      const cur = min.get(h);
      if (!cur || LEVEL_RANK[level] < LEVEL_RANK[cur]) min.set(h, level);
      const p = POS_MAP[pos.trim()];
      if (p) {
        const k = `${h}|${p}`;
        const c2 = byPos.get(k);
        if (!c2 || LEVEL_RANK[level] < LEVEL_RANK[c2]) byPos.set(k, level);
      }
    }
  };
  for (const file of ['cefrj-vocabulary-profile-1.5.csv', 'octanove-vocabulary-profile-c1c2-1.0.csv']) {
    const lines = readFileSync(join(ROOT, 'reference', file), 'utf8').split(/\r?\n/).slice(1);
    for (const l of lines) {
      if (!l.trim()) continue;
      const [head, pos, level] = parseCsvLine(l);
      if (!(level in LEVEL_RANK)) continue;
      add(head, pos, level as RefLevel);
    }
  }
  cached = { min, byPos };
  return cached;
}

/** Words every learner at this point is assumed to know besides the reference list. */
export const ALWAYS_KNOWN = new Set(
  [
    // contractions / auxiliaries after normalisation
    'cannot', 'not', 'sometimes', 'okay', 'ok', 'mr', 'mrs', 'ms', 'dr', 'tv', 'pm', 'am', 'etc', 'oh', 'yeah', 'wow', 'hmm', 'um',
    // numbers and ordinals
    'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty',
    'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'hundred', 'thousand', 'million', 'billion', 'first', 'second',
    'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
    // days, months
    'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'january', 'february', 'march',
    'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december',
    // cognates very familiar to Turkish speakers
    'internet', 'email', 'online', 'app', 'website', 'pizza', 'hotel', 'taxi', 'radio', 'video', 'film', 'menu',
    'café', 'cafe', 'football', 'basketball', 'tennis', 'volleyball', 'doctor', 'hospital', 'bus', 'metro',
    'phone', 'mobile', 'computer', 'laptop', 'photo', 'camera', 'music', 'piano', 'guitar', 'chocolate', 'coffee',
    'tea', 'sandwich', 'hamburger', 'salad', 'banana', 'tomato', 'potato', 'lemon', 'kilo', 'kilometre', 'kilometer',
    'metre', 'meter', 'percent', 'euro', 'lira', 'dollar', 'pound', 'turkish', 'english', 'british', 'american',
  ],
);
