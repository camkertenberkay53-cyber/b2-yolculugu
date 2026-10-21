// Text utilities: answer normalisation, tokenising, simple lemmatising and similarity.

const CONTRACTIONS: [RegExp, string][] = [
  [/\bwon't\b/g, 'will not'],
  [/\bcan't\b/g, 'cannot'],
  [/\bshan't\b/g, 'shall not'],
  [/\bain't\b/g, 'am not'],
  [/n't\b/g, ' not'],
  [/'re\b/g, ' are'],
  [/'m\b/g, ' am'],
  [/'ve\b/g, ' have'],
  [/'ll\b/g, ' will'],
  [/'d\b/g, ' would'],
  [/\bcan not\b/g, 'cannot'],
];

/** Lowercase, unify quotes, expand contractions, drop punctuation and extra spaces. */
export function normalize(s: string, expand = true): string {
  let t = s
    .toLowerCase()
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .trim();
  if (expand) for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  return t
    .replace(/[.,!?;:"()\[\]…]/g, ' ')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Accepts the answer if it equals any accepted variant after normalisation. */
export function matches(input: string, accepted: string[]): boolean {
  const n = normalize(input);
  if (!n) return false;
  return accepted.some((a) => normalize(a) === n);
}

export function wordCount(s: string): number {
  const m = s.trim().match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  return m ? m.length : 0;
}

/** Word tokens (letters, inner apostrophes/hyphens kept). */
export function tokens(s: string): string[] {
  return (s.match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g) ?? []).map((t) => t.replace(/’/g, "'"));
}

const IRREGULAR: Record<string, string> = {
  was: 'be', were: 'be', been: 'be', is: 'be', am: 'be', are: 'be', being: 'be',
  had: 'have', has: 'have', did: 'do', does: 'do', done: 'do', went: 'go', gone: 'go', goes: 'go',
  saw: 'see', seen: 'see', came: 'come', took: 'take', taken: 'take', made: 'make', got: 'get', gotten: 'get',
  gave: 'give', given: 'give', knew: 'know', known: 'know', thought: 'think', told: 'tell', said: 'say',
  found: 'find', left: 'leave', felt: 'feel', kept: 'keep', began: 'begin', begun: 'begin', brought: 'bring',
  bought: 'buy', built: 'build', caught: 'catch', chose: 'choose', chosen: 'choose', drew: 'draw', drawn: 'draw',
  drank: 'drink', drunk: 'drink', drove: 'drive', driven: 'drive', ate: 'eat', eaten: 'eat', fell: 'fall',
  fallen: 'fall', flew: 'fly', flown: 'fly', forgot: 'forget', forgotten: 'forget', grew: 'grow', grown: 'grow',
  heard: 'hear', held: 'hold', hid: 'hide', hidden: 'hide', led: 'lead', lent: 'lend', lost: 'lose', meant: 'mean',
  met: 'meet', paid: 'pay', ran: 'run', rang: 'ring', rung: 'ring', rode: 'ride', ridden: 'ride', rose: 'rise',
  risen: 'rise', sold: 'sell', sent: 'send', shook: 'shake', shaken: 'shake', shone: 'shine', shot: 'shoot',
  sang: 'sing', sung: 'sing', sat: 'sit', slept: 'sleep', spoke: 'speak', spoken: 'speak', spent: 'spend',
  stood: 'stand', stole: 'steal', stolen: 'steal', swam: 'swim', swum: 'swim', taught: 'teach', tore: 'tear',
  torn: 'tear', threw: 'throw', thrown: 'throw', understood: 'understand', woke: 'wake', woken: 'wake',
  wore: 'wear', worn: 'wear', won: 'win', wrote: 'write', written: 'write', fought: 'fight', fed: 'feed',
  froze: 'freeze', frozen: 'freeze', hung: 'hang', hurt: 'hurt', laid: 'lay', lay: 'lie', lain: 'lie',
  dealt: 'deal', dug: 'dig', bent: 'bend', bit: 'bite', bitten: 'bite', blew: 'blow', blown: 'blow',
  broke: 'break', broken: 'break', bred: 'breed', burnt: 'burn', dreamt: 'dream', fled: 'flee', forgave: 'forgive',
  forgiven: 'forgive', learnt: 'learn', mistook: 'mistake', mistaken: 'mistake', overcame: 'overcome',
  sought: 'seek', shrank: 'shrink', shrunk: 'shrink', spread: 'spread', stuck: 'stick', strove: 'strive',
  struck: 'strike', swore: 'swear', sworn: 'swear', swept: 'sweep', undertook: 'undertake', withdrew: 'withdraw',
  withdrawn: 'withdraw', wound: 'wind', arose: 'arise', arisen: 'arise', awoke: 'awake', bore: 'bear', borne: 'bear',
  became: 'become', beat: 'beat', beaten: 'beat', bet: 'bet', bound: 'bind', crept: 'creep', forbade: 'forbid',
  forbidden: 'forbid', foresaw: 'foresee', foreseen: 'foresee', ground: 'grind', knelt: 'kneel', leapt: 'leap',
  lit: 'light', misled: 'mislead', overtook: 'overtake', overtaken: 'overtake', slid: 'slide', spun: 'spin',
  sprang: 'spring', sprung: 'spring', stung: 'sting', stank: 'stink', upset: 'upset', wept: 'weep',
  children: 'child', men: 'man', women: 'woman', people: 'person', feet: 'foot', teeth: 'tooth', mice: 'mouse',
  better: 'good', best: 'good', worse: 'bad', worst: 'bad', further: 'far', farther: 'far', furthest: 'far',
  less: 'little', least: 'little', more: 'much', most: 'much', me: 'i', him: 'he', her: 'she', us: 'we', them: 'they',
  an: 'a', lives: 'life', wives: 'wife', knives: 'knife', leaves: 'leaf', halves: 'half', shelves: 'shelf',
  thieves: 'thief', wolves: 'wolf', loaves: 'loaf', analyses: 'analysis', crises: 'crisis', criteria: 'criterion',
  phenomena: 'phenomenon', data: 'data', media: 'media',
};

/**
 * Candidate base forms for a token (inflection-stripping heuristics). The caller checks
 * candidates against a known-word set, so over-generating is fine.
 */
export function lemmaCandidates(token: string): string[] {
  let w = token.toLowerCase().replace(/’/g, "'");
  const out = new Set<string>([w]);
  if (w.endsWith("'s")) {
    w = w.slice(0, -2);
    out.add(w);
  }
  if (w.endsWith("s'")) {
    w = w.slice(0, -1);
    out.add(w);
  }
  const ap = w.indexOf("'");
  if (ap > 0) out.add(w.slice(0, ap));
  if (IRREGULAR[w]) out.add(IRREGULAR[w]);
  const add = (s: string) => s.length > 1 && out.add(s);
  const undouble = (s: string) => (/(.)\1$/.test(s) && !/(ll|ss|ff|zz)$/.test(s) ? s.slice(0, -1) : s);
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('es')) add(w.slice(0, -2));
  if (w.endsWith('s')) add(w.slice(0, -1));
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ed')) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
    add(undouble(w.slice(0, -2)));
    if (w.endsWith('lled')) add(w.slice(0, -3)); // travelled → travel
  }
  if (w.endsWith('ing')) {
    const b = w.slice(0, -3);
    add(b);
    add(b + 'e');
    add(undouble(b));
    if (b.endsWith('ll')) add(b.slice(0, -1)); // travelling → travel
    if (b.endsWith('y')) add(b.slice(0, -1) + 'ie');
  }
  if (w.endsWith('er')) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
    add(undouble(w.slice(0, -2)));
    if (w.endsWith('ier')) add(w.slice(0, -3) + 'y');
  }
  if (w.endsWith('est')) {
    add(w.slice(0, -3));
    add(w.slice(0, -2));
    add(undouble(w.slice(0, -3)));
    if (w.endsWith('iest')) add(w.slice(0, -4) + 'y');
  }
  if (w.endsWith('ly')) {
    add(w.slice(0, -2));
    if (w.endsWith('ily')) add(w.slice(0, -3) + 'y');
    if (w.endsWith('ally')) add(w.slice(0, -4));
    if (w.endsWith('ably') || w.endsWith('ibly')) add(w.slice(0, -1) + 'e');
  }
  if (w.endsWith('n')) {
    // shown/known/drawn handled by IRREGULAR; "taken" etc → take
    if (w.endsWith('en')) add(w.slice(0, -2) + 'e');
  }
  return [...out];
}

/** Token-level edit distance → 0..1 similarity (for speech checks). */
export function similarity(target: string, said: string): number {
  const a = normalize(target).split(' ').filter(Boolean);
  const b = normalize(said).split(' ').filter(Boolean);
  if (!a.length) return b.length ? 0 : 1;
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return Math.max(0, 1 - dp[a.length][b.length] / a.length);
}

/** Which target words were (not) heard — for colouring the sentence after speaking. */
export function heardWords(target: string, said: string): { word: string; heard: boolean }[] {
  const heard = new Set(normalize(said).split(' '));
  return target
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const n = normalize(w);
      return { word: w, heard: !n || n.split(' ').every((p) => heard.has(p)) };
    });
}

/** Character-level Levenshtein, used to accept tiny typos in dictation. */
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

export type Verdict = 'correct' | 'almost' | 'wrong';

/** Dictation/typing check: exact (normalised) → correct; ≤1 typo per 8 chars → almost. */
export function typedVerdict(input: string, accepted: string[]): Verdict {
  if (matches(input, accepted)) return 'correct';
  const n = normalize(input);
  for (const a of accepted) {
    const t = normalize(a);
    if (t.length >= 4 && editDistance(n, t) <= Math.max(1, Math.floor(t.length / 8))) return 'almost';
  }
  return 'wrong';
}
