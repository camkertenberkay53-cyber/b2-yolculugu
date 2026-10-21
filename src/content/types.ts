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
  ex: string;
  exTr: string;
  family: string[];
  coll: string[];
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

export interface GrammarPart {
  id: TopicId;
  part: number;
  title: string;
  /** Turkish explanation, light markdown (**bold**, bullet lines, `> EN example`). */
  body: string;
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
  grammar: { part: GrammarPart; exercises: Exercise[] };
  passage: Passage;
  output: { type: 'writing'; task: WritingTask } | { type: 'speaking'; task: SpeakingTask };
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
  speaking?: SpeakingTask;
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
