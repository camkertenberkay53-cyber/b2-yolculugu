// Offline writing analysis: word count, connectors, lexical variety, sentence stats.
import { tokens, wordCount } from './text';

const CONNECTORS = [
  'and', 'but', 'or', 'so', 'because', 'then', 'also', 'first', 'firstly', 'secondly', 'finally', 'after that',
  'however', 'although', 'though', 'even though', 'while', 'whereas', 'despite', 'in spite of', 'therefore',
  'as a result', 'moreover', 'furthermore', 'in addition', 'on the other hand', 'for example', 'for instance',
  'in my opinion', 'to sum up', 'in conclusion', 'overall', 'unless', 'if', 'when', 'since', 'as soon as',
  'nevertheless', 'besides', 'what is more', 'such as', 'due to', 'because of', 'so that', 'in order to',
];

export interface WritingStats {
  words: number;
  sentences: number;
  avgSentence: number;
  connectors: string[];
  /** distinct words / words, 0..1 */
  variety: number;
  repeated: string[];
}

const STOP = new Set(['the', 'a', 'an', 'and', 'to', 'of', 'in', 'i', 'is', 'it', 'my', 'you', 'we', 'was', 'for', 'on', 'at', 'be', 'are', 'that', 'with', 'have', 'this', 'he', 'she', 'they', 'me', 'but', 'so', 'not', 'do']);

export function analyzeWriting(text: string): WritingStats {
  const words = wordCount(text);
  const sentences = Math.max(1, (text.match(/[.!?]+(\s|$)/g) ?? []).length || (text.trim() ? 1 : 0));
  const lower = ` ${text.toLowerCase().replace(/[^a-z' ]+/g, ' ')} `;
  const connectors = CONNECTORS.filter((c) => lower.includes(` ${c} `));
  const toks = tokens(text).map((t) => t.toLowerCase());
  const distinct = new Set(toks);
  const freq = new Map<string, number>();
  for (const t of toks) if (!STOP.has(t) && t.length > 2) freq.set(t, (freq.get(t) ?? 0) + 1);
  const repeated = [...freq.entries()].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).map(([w]) => w).slice(0, 5);
  return {
    words,
    sentences,
    avgSentence: words / sentences,
    connectors,
    variety: toks.length ? distinct.size / toks.length : 0,
    repeated,
  };
}
