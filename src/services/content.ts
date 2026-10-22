// Read-only access to the compiled curriculum content.
import curriculumJson from '@/content/generated/curriculum.json';
import { examLoaders, weekLoaders } from '@/content/generated/index';
import wordsJson from '@/content/generated/words.json';
import type { CurriculumWeek, Exam, Exercise, GrammarPart, Passage, SpeakingTask, WeekContent, Word, WritingTask } from '@/content/types';

export const curriculum = curriculumJson as CurriculumWeek[];
export const allWords = wordsJson as Word[];

const wordMap = new Map(allWords.map((w) => [w.id, w]));
const weekCache = new Map<number, WeekContent>();

export function word(id: string): Word | undefined {
  return wordMap.get(id);
}

export function hasWeek(n: number): boolean {
  return !!weekLoaders[n];
}

export function availableWeeks(): number[] {
  return Object.keys(weekLoaders)
    .map(Number)
    .sort((a, b) => a - b);
}

export function getWeek(n: number): WeekContent | null {
  if (weekCache.has(n)) return weekCache.get(n)!;
  const load = weekLoaders[n];
  if (!load) return null;
  const w = load();
  weekCache.set(n, w);
  return w;
}

export function getExam(id: string): Exam | null {
  const load = examLoaders[id];
  return load ? load() : null;
}

export function weekInfo(n: number): CurriculumWeek {
  return curriculum[n - 1];
}

export function wordsOfDay(week: number, day: number): Word[] {
  return allWords.filter((w) => w.week === week && w.day === day);
}

/** Words introduced up to (and including) week/day. */
export function wordsUpTo(week: number, day = 7): Word[] {
  return allWords.filter((w) => w.week < week || (w.week === week && w.day <= day));
}

export function grammarParts(week: number): GrammarPart[] {
  const w = getWeek(week);
  return w ? w.days.map((d) => d.grammar.part) : [];
}

/** Every grammar exercise of a week (core + extra + test grammar section). */
export function grammarPool(week: number): Exercise[] {
  const w = getWeek(week);
  if (!w) return [];
  return [
    ...w.days.flatMap((d) => d.grammar.exercises),
    ...w.extra.exercises,
    ...w.test.filter((s) => s.skill === 'grammar').flatMap((s) => s.exercises.filter((e) => e.topic.startsWith(`g${String(week).padStart(2, '0')}`))),
  ];
}

/** Exercises for a topic id like g05 or g05.3. */
export function exercisesForTopic(topic: string): Exercise[] {
  const week = Number(topic.slice(1, 3));
  return grammarPool(week).filter((e) => e.topic === topic || e.topic.startsWith(`${topic}.`));
}

export function topicTitle(topic: string): string {
  const week = Number(topic.slice(1, 3));
  const info = curriculum[week - 1];
  if (!info) return topic;
  const kind = topic[0];
  if (kind === 'g') {
    const part = topic.includes('.') ? Number(topic.split('.')[1]) : 0;
    return part ? info.parts[part - 1] : info.grammar;
  }
  if (kind === 'v') return `Kelime — Hafta ${week}`;
  if (kind === 'r') return `Okuma — Hafta ${week}`;
  if (kind === 'l') return `Dinleme — Hafta ${week}`;
  return topic;
}

export interface PassageRef {
  passage: Passage;
  week: number;
  core: boolean;
  day?: number;
}

export function passagesOfWeek(week: number): PassageRef[] {
  const w = getWeek(week);
  if (!w) return [];
  return [
    ...w.days.map((d) => ({ passage: d.passage, week, core: true, day: d.day })),
    ...w.extra.passages.map((p) => ({ passage: p, week, core: false })),
  ];
}

export function findPassage(id: string): PassageRef | null {
  const week = Number(id.slice(1, 3));
  return passagesOfWeek(week).find((p) => p.passage.id === id) ?? null;
}

export function writingTasksOfWeek(week: number): { task: WritingTask; core: boolean; day?: number }[] {
  const w = getWeek(week);
  if (!w) return [];
  return [
    ...w.days.flatMap((d) => (d.output.type === 'writing' ? [{ task: d.output.task, core: true, day: d.day }] : [])),
    ...w.extra.writing.map((t) => ({ task: t, core: false })),
  ];
}

export function speakingTasksOfWeek(week: number): { task: SpeakingTask; core: boolean; day?: number }[] {
  const w = getWeek(week);
  if (!w) return [];
  return [
    ...w.days.flatMap((d) => (d.output.type === 'speaking' ? [{ task: d.output.task, core: true, day: d.day }] : [])),
    ...w.extra.speaking.map((t) => ({ task: t, core: false })),
  ];
}

export function findWritingTask(id: string): WritingTask | null {
  const week = Number(id.slice(1, 3));
  const fromWeek = writingTasksOfWeek(week).find((t) => t.task.id === id)?.task;
  if (fromWeek) return fromWeek;
  for (const examId of Object.keys(examLoaders)) {
    const e = getExam(examId);
    const s = e?.sections.find((x) => x.writing?.id === id);
    if (s?.writing) return s.writing;
  }
  return null;
}

export function findSpeakingTask(id: string): SpeakingTask | null {
  const week = Number(id.slice(1, 3));
  return speakingTasksOfWeek(week).find((t) => t.task.id === id)?.task ?? null;
}

export const POS_TR: Record<string, string> = {
  n: 'isim',
  v: 'fiil',
  adj: 'sıfat',
  adv: 'zarf',
  prep: 'edat',
  conj: 'bağlaç',
  pron: 'zamir',
  det: 'belirteç',
  num: 'sayı',
  int: 'ünlem',
  phr: 'kalıp ifade',
  pv: 'phrasal verb',
};

/** The 7th-day weekly test of a week, as an Exam. */
export function weeklyExam(week: number): Exam | null {
  const w = getWeek(week);
  if (!w || !w.test.length) return null;
  return {
    id: `week-${String(week).padStart(2, '0')}`,
    title: `Hafta ${week} Testi`,
    kind: 'weekly',
    week,
    minutes: 20,
    passMark: 0,
    intro: `Bu test ${w.grammarTitle} konusunu, haftanın kelimelerini ve önceki haftaların konularını (%20) ölçer. Her sorudan sonra doğru cevabı ve açıklamasını göreceksin.`,
    sections: w.test,
  };
}

export function examById(id: string): Exam | null {
  if (id.startsWith('week-')) return weeklyExam(Number(id.slice(5)));
  return getExam(id);
}

/** Weeks whose content the learner has reached (current week and earlier). */
export function unlockedWeeks(currentWeek: number | null): number[] {
  const max = currentWeek ?? 26;
  return availableWeeks().filter((w) => w <= max);
}
