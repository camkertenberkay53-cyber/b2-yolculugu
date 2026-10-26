// Data access for user state. Every write calls invalidate() so screens refresh.
import type { Skill } from '@/content/types';
import { today as todayStr, type DateStr } from '@/lib/dates';
import type { Completion, LevelBand, LevelExamState, ProgramHistory } from '@/lib/program';
import type { SrsCard } from '@/lib/sm2';
import type { DailyTime } from '@/lib/time';
import type { TopicStat } from '@/lib/weak';

import { getDb, inTransaction } from './db';
import { DEFAULT_SETTINGS, type Settings } from './settings';
import { invalidate } from './store';

// ---------- settings / kv ----------

let settingsCache: Settings | null = null;

export async function getSettings(): Promise<Settings> {
  if (settingsCache) return settingsCache;
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', 'settings');
  settingsCache = { ...DEFAULT_SETTINGS, ...(row ? (JSON.parse(row.value) as Partial<Settings>) : {}) };
  return settingsCache;
}

export function resetSettingsCache() {
  settingsCache = null;
  positionCache = null;
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', 'settings', JSON.stringify(next));
  settingsCache = next;
  invalidate();
  return next;
}

export async function getKv<T>(key: string, fallback: T): Promise<T> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
  return row ? (JSON.parse(row.value) as T) : fallback;
}

export async function setKv(key: string, value: unknown) {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, JSON.stringify(value));
  invalidate();
}

/**
 * One-time changes when updating from an earlier build (runs at start-up).
 * v1.0: the feedback tab of the test builds starts off; it can be turned on in Ayarlar.
 */
export async function runUpgrades() {
  if (await getKv('upgrade.v1', false)) return;
  if ((await getSettings()).feedbackButton) await updateSettings({ feedbackButton: false });
  await setKv('upgrade.v1', true);
}

// ---------- SRS ----------

interface SrsRow {
  word_id: string;
  ef: number;
  interval: number;
  reps: number;
  due: string;
  lapses: number;
  last_review: string | null;
  introduced: string;
}

const toCard = (r: SrsRow): SrsCard => ({
  wordId: r.word_id,
  ef: r.ef,
  interval: r.interval,
  reps: r.reps,
  due: r.due,
  lapses: r.lapses,
  lastReview: r.last_review,
  introduced: r.introduced,
});

export async function allCards(): Promise<SrsCard[]> {
  const db = await getDb();
  return (await db.getAllAsync<SrsRow>('SELECT * FROM srs')).map(toCard);
}

export async function getCards(ids: string[]): Promise<Map<string, SrsCard>> {
  const db = await getDb();
  const out = new Map<string, SrsCard>();
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    const rows = await db.getAllAsync<SrsRow>(`SELECT * FROM srs WHERE word_id IN (${chunk.map(() => '?').join(',')})`, chunk);
    for (const r of rows) out.set(r.word_id, toCard(r));
  }
  return out;
}

export async function saveCard(c: SrsCard, notify = true) {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO srs (word_id, ef, interval, reps, due, lapses, last_review, introduced) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    c.wordId,
    c.ef,
    c.interval,
    c.reps,
    c.due,
    c.lapses,
    c.lastReview,
    c.introduced,
  );
  if (notify) invalidate();
}

/** Reviews done today (cards whose last review is today but were introduced earlier). */
export async function reviewsDoneToday(date: DateStr = todayStr()): Promise<number> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM attempts WHERE date = ? AND source = 'review'",
    date,
  );
  return r?.n ?? 0;
}

// ---------- program progress ----------

export async function getCompletions(): Promise<Completion[]> {
  const db = await getDb();
  return db.getAllAsync<Completion>('SELECT week, day, date FROM completions ORDER BY week, day');
}

export async function completeDay(week: number, day: number, date: DateStr = todayStr()) {
  const db = await getDb();
  await db.runAsync('INSERT OR IGNORE INTO completions (week, day, date) VALUES (?, ?, ?)', week, day, date);
  invalidate();
}

export async function getBlocks(week: number, day: number): Promise<Set<string>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ block: string }>('SELECT block FROM blocks WHERE week = ? AND day = ?', week, day);
  return new Set(rows.map((r) => r.block));
}

export async function completeBlock(week: number, day: number, block: string, date: DateStr = todayStr()) {
  const db = await getDb();
  await db.runAsync('INSERT OR IGNORE INTO blocks (week, day, block, date) VALUES (?, ?, ?, ?)', week, day, block, date);
  invalidate();
}

export async function getLevelExams(): Promise<Partial<Record<LevelBand, LevelExamState>>> {
  const db = await getDb();
  const out: Partial<Record<LevelBand, LevelExamState>> = {};
  const rows = await db.getAllAsync<{ exam_id: string; score: number; passed: number; date: string; id: number }>(
    "SELECT id, exam_id, score, passed, date FROM exams WHERE exam_id LIKE 'level-%' ORDER BY id",
  );
  const remedial = await db.getAllAsync<{ band: string; done: number }>('SELECT band, done FROM remedial');
  for (const r of rows) {
    const band = r.exam_id.replace('level-', '').toUpperCase() as LevelBand;
    const cur = out[band] ?? { taken: false, passed: false, best: 0, retakeReady: false };
    cur.taken = true;
    cur.passed = cur.passed || r.passed === 1;
    cur.best = Math.max(cur.best, r.score);
    out[band] = cur;
  }
  for (const band of Object.keys(out) as LevelBand[]) {
    const st = out[band]!;
    if (st.passed) continue;
    const items = remedial.filter((x) => x.band === band);
    st.retakeReady = items.length > 0 && items.every((x) => x.done === 1);
  }
  return out;
}

export async function getHistory(): Promise<ProgramHistory> {
  const [completions, levelExams] = await Promise.all([getCompletions(), getLevelExams()]);
  return { completions, levelExams };
}

// ---------- remedial plan ----------

export async function setRemedialPlan(band: LevelBand, topics: string[]) {
  const db = await getDb();
  await inTransaction(db, async (tx) => {
    await tx.runAsync('DELETE FROM remedial WHERE band = ?', band);
    for (const t of topics) await tx.runAsync('INSERT INTO remedial (band, topic, done) VALUES (?, ?, 0)', band, t);
  });
  invalidate();
}

export async function getRemedialPlan(band: LevelBand): Promise<{ topic: string; done: boolean }[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ topic: string; done: number }>('SELECT topic, done FROM remedial WHERE band = ?', band);
  return rows.map((r) => ({ topic: r.topic, done: r.done === 1 }));
}

export async function markRemedialDone(topic: string) {
  const db = await getDb();
  await db.runAsync('UPDATE remedial SET done = 1 WHERE topic = ? OR ? LIKE topic || \'.%\'', topic, topic);
  invalidate();
}

// ---------- time ----------

export async function addSession(kind: string, seconds: number, week?: number, day?: number, date: DateStr = todayStr()) {
  if (seconds < 1) return;
  const db = await getDb();
  await db.runAsync('INSERT INTO sessions (date, kind, seconds, week, day) VALUES (?, ?, ?, ?, ?)', date, kind, Math.round(seconds), week ?? null, day ?? null);
  invalidate();
}

export async function dailyTimes(): Promise<DailyTime[]> {
  const db = await getDb();
  const act = await db.getAllAsync<{ date: string; s: number }>('SELECT date, SUM(seconds) AS s FROM sessions GROUP BY date');
  const pas = await db.getAllAsync<{ date: string; m: number }>('SELECT date, SUM(minutes) AS m FROM passive GROUP BY date');
  const map = new Map<string, DailyTime>();
  for (const r of act) map.set(r.date, { date: r.date, activeSec: r.s, passiveMin: 0 });
  for (const r of pas) {
    const cur = map.get(r.date) ?? { date: r.date, activeSec: 0, passiveMin: 0 };
    cur.passiveMin = r.m;
    map.set(r.date, cur);
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export async function secondsToday(date: DateStr = todayStr()): Promise<number> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ s: number | null }>('SELECT SUM(seconds) AS s FROM sessions WHERE date = ?', date);
  return r?.s ?? 0;
}

export async function timeByKind(): Promise<Record<string, number>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ kind: string; s: number }>('SELECT kind, SUM(seconds) AS s FROM sessions GROUP BY kind');
  return Object.fromEntries(rows.map((r) => [r.kind, r.s]));
}

/** Calendar days that count for the streak: a finished core day or ≥ 5 active minutes. */
export async function activeDates(): Promise<DateStr[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ date: string }>(
    `SELECT date FROM completions
     UNION SELECT date FROM sessions GROUP BY date HAVING SUM(seconds) >= 300`,
  );
  return rows.map((r) => r.date);
}

// ---------- passive listening ----------

export interface PassiveLog {
  id: number;
  date: DateStr;
  minutes: number;
  kind: string;
  title: string | null;
}

export async function addPassive(minutes: number, kind: string, title?: string, date: DateStr = todayStr()) {
  const db = await getDb();
  await db.runAsync('INSERT INTO passive (date, minutes, kind, title) VALUES (?, ?, ?, ?)', date, minutes, kind, title ?? null);
  invalidate();
}

export async function passiveLogs(limit = 50): Promise<PassiveLog[]> {
  const db = await getDb();
  return db.getAllAsync<PassiveLog>('SELECT * FROM passive ORDER BY id DESC LIMIT ?', limit);
}

export async function deletePassive(id: number) {
  const db = await getDb();
  await db.runAsync('DELETE FROM passive WHERE id = ?', id);
  invalidate();
}

// ---------- attempts / accuracy ----------

export type AttemptSource = 'core' | 'extra' | 'review' | 'test' | 'exam' | 'placement' | 'practice';

export async function recordAttempt(topic: string, item: string, correct: boolean, source: AttemptSource, date: DateStr = todayStr()) {
  const db = await getDb();
  await db.runAsync('INSERT INTO attempts (date, topic, item, correct, source) VALUES (?, ?, ?, ?, ?)', date, topic, item, correct ? 1 : 0, source);
}

export async function topicStats(sinceDays?: number): Promise<TopicStat[]> {
  const db = await getDb();
  const rows = sinceDays
    ? await db.getAllAsync<TopicStat>(
        "SELECT topic, SUM(correct) AS correct, COUNT(*) AS total FROM attempts WHERE date >= date('now', ?) GROUP BY topic",
        `-${sinceDays} days`,
      )
    : await db.getAllAsync<TopicStat>('SELECT topic, SUM(correct) AS correct, COUNT(*) AS total FROM attempts GROUP BY topic');
  return rows;
}

export async function weeklyAccuracy(): Promise<{ week: string; correct: number; total: number }[]> {
  const db = await getDb();
  return db.getAllAsync("SELECT strftime('%Y-%W', date) AS week, SUM(correct) AS correct, COUNT(*) AS total FROM attempts GROUP BY week ORDER BY week");
}

// ---------- exams ----------

export interface ExamRow {
  id: number;
  examId: string;
  date: DateStr;
  score: number;
  skills: Partial<Record<Skill, number>>;
  passed: boolean;
}

export async function saveExam(examId: string, score: number, skills: Partial<Record<Skill, number>>, passed: boolean, detail?: unknown) {
  const db = await getDb();
  const r = await db.runAsync(
    'INSERT INTO exams (exam_id, date, score, skills, passed, detail) VALUES (?, ?, ?, ?, ?, ?)',
    examId,
    todayStr(),
    score,
    JSON.stringify(skills),
    passed ? 1 : 0,
    detail ? JSON.stringify(detail) : null,
  );
  invalidate();
  return r.lastInsertRowId;
}

export async function examResults(examId?: string): Promise<ExamRow[]> {
  const db = await getDb();
  const rows = examId
    ? await db.getAllAsync<{ id: number; exam_id: string; date: string; score: number; skills: string; passed: number }>(
        'SELECT * FROM exams WHERE exam_id = ? ORDER BY id DESC',
        examId,
      )
    : await db.getAllAsync<{ id: number; exam_id: string; date: string; score: number; skills: string; passed: number }>('SELECT * FROM exams ORDER BY id DESC');
  return rows.map((r) => ({ id: r.id, examId: r.exam_id, date: r.date, score: r.score, skills: JSON.parse(r.skills), passed: r.passed === 1 }));
}

// ---------- writing / speaking ----------

export interface WritingRow {
  id: number;
  taskId: string;
  date: DateStr;
  text: string;
  words: number;
  self: Record<string, boolean> | null;
  ai: string | null;
}

export async function saveWriting(taskId: string, text: string, words: number, self: Record<string, boolean>, ai?: string | null): Promise<number> {
  const db = await getDb();
  const r = await db.runAsync(
    'INSERT INTO writings (task_id, date, text, words, self, ai) VALUES (?, ?, ?, ?, ?, ?)',
    taskId,
    todayStr(),
    text,
    words,
    JSON.stringify(self),
    ai ?? null,
  );
  invalidate();
  return r.lastInsertRowId;
}

export async function updateWritingAi(id: number, ai: string) {
  const db = await getDb();
  await db.runAsync('UPDATE writings SET ai = ? WHERE id = ?', ai, id);
  invalidate();
}

export async function writings(): Promise<WritingRow[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: number; task_id: string; date: string; text: string; words: number; self: string | null; ai: string | null }>(
    'SELECT * FROM writings ORDER BY id DESC',
  );
  return rows.map((r) => ({ id: r.id, taskId: r.task_id, date: r.date, text: r.text, words: r.words, self: r.self ? JSON.parse(r.self) : null, ai: r.ai }));
}

export async function saveSpeaking(taskId: string, transcript: string, score: number | null) {
  const db = await getDb();
  await db.runAsync('INSERT INTO speakings (task_id, date, transcript, score) VALUES (?, ?, ?, ?)', taskId, todayStr(), transcript, score);
  invalidate();
}

export async function speakingCount(): Promise<number> {
  const db = await getDb();
  return (await db.getFirstAsync<{ n: number }>('SELECT COUNT(DISTINCT task_id || date) AS n FROM speakings'))?.n ?? 0;
}

export async function speakingHistory(): Promise<{ taskId: string; date: string; score: number | null }[]> {
  const db = await getDb();
  return db.getAllAsync('SELECT task_id AS taskId, date, MAX(score) AS score FROM speakings GROUP BY task_id, date ORDER BY date DESC');
}

// ---------- notes ----------

export interface Note {
  id: number;
  title: string;
  body: string;
  tags: string[];
  linkKind: 'word' | 'grammar' | 'lesson' | null;
  linkId: string | null;
  created: string;
  updated: string;
}

interface NoteRow {
  id: number;
  title: string;
  body: string;
  tags: string;
  link_kind: string | null;
  link_id: string | null;
  created: string;
  updated: string;
}

const toNote = (r: NoteRow): Note => ({
  id: r.id,
  title: r.title,
  body: r.body,
  tags: r.tags ? r.tags.split(',').filter(Boolean) : [],
  linkKind: (r.link_kind as Note['linkKind']) ?? null,
  linkId: r.link_id,
  created: r.created,
  updated: r.updated,
});

export async function notes(): Promise<Note[]> {
  const db = await getDb();
  return (await db.getAllAsync<NoteRow>('SELECT * FROM notes ORDER BY updated DESC')).map(toNote);
}

export async function getNote(id: number): Promise<Note | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<NoteRow>('SELECT * FROM notes WHERE id = ?', id);
  return r ? toNote(r) : null;
}

export async function notesFor(kind: 'word' | 'grammar' | 'lesson', id: string): Promise<Note[]> {
  const db = await getDb();
  return (await db.getAllAsync<NoteRow>('SELECT * FROM notes WHERE link_kind = ? AND link_id = ? ORDER BY updated DESC', kind, id)).map(toNote);
}

export async function saveNote(n: Omit<Note, 'id' | 'created' | 'updated'> & { id?: number }): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const tags = n.tags.map((t) => t.trim().toLowerCase().replace(/,/g, ' ')).filter(Boolean).join(',');
  let id = n.id;
  if (id) {
    await db.runAsync('UPDATE notes SET title = ?, body = ?, tags = ?, link_kind = ?, link_id = ?, updated = ? WHERE id = ?', n.title, n.body, tags, n.linkKind, n.linkId, now, id);
  } else {
    const r = await db.runAsync(
      'INSERT INTO notes (title, body, tags, link_kind, link_id, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?)',
      n.title,
      n.body,
      tags,
      n.linkKind,
      n.linkId,
      now,
      now,
    );
    id = r.lastInsertRowId;
  }
  invalidate();
  return id;
}

export async function deleteNote(id: number) {
  const db = await getDb();
  await db.runAsync('DELETE FROM notes WHERE id = ?', id);
  invalidate();
}

// ---------- badges ----------

export async function badges(): Promise<Map<string, string>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; date: string }>('SELECT id, date FROM badges');
  return new Map(rows.map((r) => [r.id, r.date]));
}

export async function awardBadges(ids: string[]) {
  if (!ids.length) return;
  const db = await getDb();
  for (const id of ids) await db.runAsync('INSERT OR IGNORE INTO badges (id, date) VALUES (?, ?)', id, todayStr());
  invalidate();
}

// ---------- extra blocks & rotation ----------

export async function logExtra(kind: string, week: number, ref?: string) {
  const db = await getDb();
  await db.runAsync('INSERT INTO extras (date, kind, week, ref) VALUES (?, ?, ?, ?)', todayStr(), kind, week, ref ?? null);
  invalidate();
}

export async function extrasCount(): Promise<number> {
  const db = await getDb();
  return (await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM extras'))?.n ?? 0;
}

export async function extrasToday(): Promise<string[]> {
  const db = await getDb();
  return (await db.getAllAsync<{ kind: string }>('SELECT kind FROM extras WHERE date = ?', todayStr())).map((r) => r.kind);
}

export async function markSeen(item: string) {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO seen (item, date) VALUES (?, ?)', item, todayStr());
}

export async function seenItems(): Promise<Set<string>> {
  const db = await getDb();
  return new Set((await db.getAllAsync<{ item: string }>('SELECT item FROM seen')).map((r) => r.item));
}

// ---------- counts for stats/badges ----------

export async function counts(): Promise<{ words: number; writings: number; tests: number; perfectTests: number; notes: number }> {
  const db = await getDb();
  const one = async (sql: string) => (await db.getFirstAsync<{ n: number }>(sql))?.n ?? 0;
  return {
    words: await one('SELECT COUNT(*) AS n FROM srs WHERE reps > 0 OR last_review IS NOT NULL'),
    writings: await one('SELECT COUNT(*) AS n FROM writings'),
    tests: await one("SELECT COUNT(DISTINCT exam_id) AS n FROM exams WHERE exam_id LIKE 'week-%'"),
    perfectTests: await one("SELECT COUNT(*) AS n FROM exams WHERE exam_id LIKE 'week-%' AND score >= 100"),
    notes: await one('SELECT COUNT(*) AS n FROM notes'),
  };
}

/** Active seconds recorded for a program week. */
export async function secondsForWeek(week: number): Promise<number> {
  const db = await getDb();
  return (await db.getFirstAsync<{ s: number | null }>('SELECT SUM(seconds) AS s FROM sessions WHERE week = ?', week))?.s ?? 0;
}

export async function sessionsForDay(week: number, day: number): Promise<number> {
  const db = await getDb();
  return (await db.getFirstAsync<{ s: number | null }>('SELECT SUM(seconds) AS s FROM sessions WHERE week = ? AND day = ?', week, day))?.s ?? 0;
}

/** First-try results of the core blocks on the date the day was completed. */
export async function recentAttempts(week: number, day: number): Promise<{ correct: number; total: number }> {
  const db = await getDb();
  const done = await db.getFirstAsync<{ date: string }>('SELECT date FROM completions WHERE week = ? AND day = ?', week, day);
  const date = done?.date ?? todayStr();
  const r = await db.getFirstAsync<{ c: number | null; t: number }>("SELECT SUM(correct) AS c, COUNT(*) AS t FROM attempts WHERE date = ? AND source = 'core'", date);
  return { correct: r?.c ?? 0, total: r?.t ?? 0 };
}

// ---------- Ders Kitabı (bookmarks, reading position) ----------

export interface Bookmark {
  lessonId: string;
  section: string;
  date: string;
}

export interface BookPosition {
  lessonId: string;
  section: string;
}

export async function bookmarks(): Promise<Bookmark[]> {
  return getKv<Bookmark[]>('book.bookmarks', []);
}

export async function toggleBookmark(lessonId: string, section: string): Promise<boolean> {
  const list = await bookmarks();
  const i = list.findIndex((b) => b.lessonId === lessonId && b.section === section);
  if (i >= 0) list.splice(i, 1);
  else list.unshift({ lessonId, section, date: todayStr() });
  await setKv('book.bookmarks', list);
  return i < 0;
}

export async function lastPosition(): Promise<BookPosition | null> {
  return getKv<BookPosition | null>('book.last', null);
}

let positionCache: { read: Record<string, number>; last: BookPosition | null } | null = null;

/** Remembers where the learner is and how far each lesson has been read (section index). */
export async function savePosition(lessonId: string, section: string, index: number) {
  positionCache ??= { read: await getKv<Record<string, number>>('book.read', {}), last: await lastPosition() };
  const { read, last } = positionCache;
  const further = (read[lessonId] ?? -1) < index;
  if (!further && last?.lessonId === lessonId && last.section === section) return;
  if (further) {
    read[lessonId] = index;
    await setKv('book.read', read);
  }
  positionCache.last = { lessonId, section };
  await setKv('book.last', positionCache.last);
}

export async function readProgress(): Promise<Record<string, number>> {
  return getKv<Record<string, number>>('book.read', {});
}

// ---------- Geri bildirim notları ----------

export interface FeedbackNote {
  id: number;
  /** ISO date-time. */
  at: string;
  /** Screen route the note was written on, e.g. /session/grammar?week=1&day=2. */
  screen: string;
  text: string;
  version: string;
}

export async function feedbackNotes(): Promise<FeedbackNote[]> {
  return getKv<FeedbackNote[]>('feedback.notes', []);
}

export async function addFeedbackNote(n: Omit<FeedbackNote, 'id' | 'at'>) {
  const list = await feedbackNotes();
  const id = list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  list.unshift({ ...n, id, at: new Date().toISOString() });
  await setKv('feedback.notes', list);
}

export async function deleteFeedbackNote(id: number) {
  await setKv('feedback.notes', (await feedbackNotes()).filter((n) => n.id !== id));
}
