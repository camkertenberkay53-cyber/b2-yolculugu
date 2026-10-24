// Content model shared by the app, the content compiler and the QC script.
// Source content lives in /content/*.md (custom DSL, see content/README.md) and is
// compiled into src/content/generated/*.json by `npm run content:build`.

export type Cefr = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type Band = 'A2' | 'B1' | 'B2';
export type Skill = 'vocab' | 'grammar' | 'reading' | 'listening' | 'writing' | 'speaking';

export type Pos =
  | 'n'
  | 'v'
  | 'adj'
  | 'adv'
  | 'prep'
  | 'conj'
  | 'pron'
  | 'det'
  | 'num'
  | 'int'
  | 'phr'
  | 'pv';

export interface Word {
  id: string;
  en: string;
  tr: string;
  pos: Pos;
  level: Cefr;
  /** American English IPA, e.g. /ˈbækˌɡraʊnd/. */
  ipa: string;
  ex: string;
  exTr: string;
  family: string[];
  coll: string[];
  /** Turkish usage note: how and where the word is used. */
  note: string;
  /** Commonly confused words (Turkish explanation), if any. */
  confuse?: string;
  /** Turkish pronunciation tip. */
  say: string;
  week: number;
  day: number;
}

/** Grammar topic id: `g05` = week 5 grammar, `g05.3` = week 5, part 3. */
export type TopicId = string;

interface ExerciseBase {
  id: string;
  /** Turkish explanation shown after answering. */
  exp: string;
  topic: TopicId;
  /** Lesson section to go back to after a wrong answer ("Konuya dön"). */
  ref?: string;
}

export interface McqExercise extends ExerciseBase {
  type: 'mcq';
  q: string;
  options: string[];
  answer: number;
}
export interface GapExercise extends ExerciseBase {
  type: 'gap';
  q: string;
  answers: string[];
}
export interface OrderExercise extends ExerciseBase {
  type: 'order';
  answer: string;
  alts: string[];
}
export interface FixExercise extends ExerciseBase {
  type: 'fix';
  q: string;
  answers: string[];
}
export interface KwtExercise extends ExerciseBase {
  type: 'kwt';
  q: string;
  key: string;
  prompt: string;
  answers: string[];
}
export interface TfExercise extends ExerciseBase {
  type: 'tf';
  q: string;
  answer: boolean;
}
export interface HeadingExercise extends ExerciseBase {
  type: 'heading';
  paragraph: number;
  options: string[];
  answer: number;
}
export interface VocabInContextExercise extends ExerciseBase {
  type: 'vic';
  word: string;
  options: string[];
  answer: number;
}
export interface DictationExercise extends ExerciseBase {
  type: 'dict';
  answer: string;
}

export type Exercise =
  | McqExercise
  | GapExercise
  | OrderExercise
  | FixExercise
  | KwtExercise
  | TfExercise
  | HeadingExercise
  | VocabInContextExercise
  | DictationExercise;

export type LessonKind = 'grammar' | 'strategy' | 'writing' | 'speaking';

export type SectionKind =
  // grammar lessons (all ten are required)
  | 'intro'
  | 'use'
  | 'form'
  | 'turkish'
  | 'mistakes'
  | 'tips'
  | 'examples'
  | 'check'
  | 'summary'
  | 'contrast'
  // skill lessons
  | 'strategy'
  | 'structure'
  | 'phrases'
  | 'linkers'
  | 'analysis'
  | 'sound'
  | 'drill'
  | 'note';

export interface LessonSection {
  /** Unique within the lesson; exercises point here with `ref`. */
  id: string;
  kind: SectionKind;
  title: string;
  /** Turkish teaching text in lesson markdown (see RichText). */
  body: string;
  /** Mini "anladın mı?" questions (check sections only). */
  checks: Exercise[];
}

export interface Lesson {
  /** Grammar: the topic id (g01.1); skill lessons: w01d1s / w01d1w / w01d2k. */
  id: string;
  kind: LessonKind;
  title: string;
  week: number;
  day: number;
  sections: LessonSection[];
}

export interface GrammarPart {
  id: TopicId;
  part: number;
  title: string;
  lesson: Lesson;
}

/** Day vocabulary first met in context: a short dialogue or text, line by line. */
export interface VocabContext {
  title: string;
  lines: { speaker?: string; en: string; tr: string }[];
}

export interface Passage {
  id: string;
  mode: 'reading' | 'listening';
  title: string;
  /** Paragraphs. */
  text: string[];
  questions: Exercise[];
  week: number;
}

export type WritingKind = 'message' | 'note' | 'email' | 'story' | 'essay' | 'article' | 'review' | 'report' | 'letter' | 'blog';

export interface WritingTask {
  id: string;
  kind: WritingKind;
  title: string;
  /** English task instruction. */
  task: string;
  /** Turkish explanation of the task. */
  tr: string;
  minWords: number;
  maxWords: number;
  model: string;
  checklist: string[];
  week: number;
}

export type SpeakingKind = 'repeat' | 'answer' | 'describe' | 'opinion';

export interface SpeakingTask {
  id: string;
  kind: SpeakingKind;
  title: string;
  /** Turkish instruction. */
  tr: string;
  /** Sentences to repeat, or questions / prompts to answer. */
  items: string[];
  /** Model answer (for answer/describe/opinion). */
  model?: string;
  /** Useful phrases. */
  phrases: string[];
  week: number;
}

export interface DayContent {
  day: number;
  wordIds: string[];
  context: VocabContext;
  grammar: { part: GrammarPart; exercises: Exercise[] };
  /** Reading / listening strategy mini-lesson shown before the passage. */
  strategy: Lesson;
  passage: Passage;
  output:
    | { type: 'writing'; task: WritingTask; lesson: Lesson }
    | { type: 'speaking'; task: SpeakingTask; lesson: Lesson };
}

export interface WeekContent {
  week: number;
  band: Band;
  grammarTitle: string;
  theme: string;
  days: DayContent[];
  extra: {
    exercises: Exercise[];
    passages: Passage[];
    writing: WritingTask[];
    speaking: SpeakingTask[];
  };
  test: ExamSection[];
}

export interface ExamSection {
  skill: Skill;
  title: string;
  /** Optional passage the questions refer to. */
  passage?: Passage;
  exercises: Exercise[];
  writing?: WritingTask;
  /** Speaking tasks (level exams: answer, describe and opinion). */
  speaking?: SpeakingTask[];
}

export interface Exam {
  id: string;
  title: string;
  kind: 'placement' | 'level' | 'weekly';
  /** Week the exam belongs to (0 for placement). */
  week: number;
  minutes: number;
  passMark: number;
  intro: string;
  sections: ExamSection[];
}

export interface CurriculumWeek {
  week: number;
  band: Band;
  stage: string;
  grammar: string;
  theme: string;
  parts: string[];
  subthemes: string;
  writing: string;
  speaking: string;
  cumulative: string;
  wordTarget: number;
  exam?: 'A2' | 'B1' | 'B2';
}
