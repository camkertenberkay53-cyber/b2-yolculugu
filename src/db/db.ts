// SQLite connection and schema migrations (PRAGMA user_version).
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const DB_NAME = 'b2yolculugu.db';

const MIGRATIONS: string[] = [
  // v1
  `
  CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS srs (
    word_id TEXT PRIMARY KEY NOT NULL, ef REAL NOT NULL, interval INTEGER NOT NULL, reps INTEGER NOT NULL,
    due TEXT NOT NULL, lapses INTEGER NOT NULL, last_review TEXT, introduced TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS srs_due ON srs(due);
  CREATE TABLE IF NOT EXISTS completions (week INTEGER NOT NULL, day INTEGER NOT NULL, date TEXT NOT NULL, PRIMARY KEY (week, day));
  CREATE TABLE IF NOT EXISTS blocks (week INTEGER NOT NULL, day INTEGER NOT NULL, block TEXT NOT NULL, date TEXT NOT NULL, PRIMARY KEY (week, day, block));
  CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, kind TEXT NOT NULL, seconds INTEGER NOT NULL, week INTEGER, day INTEGER);
  CREATE INDEX IF NOT EXISTS sessions_date ON sessions(date);
  CREATE TABLE IF NOT EXISTS attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, topic TEXT NOT NULL, item TEXT NOT NULL, correct INTEGER NOT NULL, source TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS attempts_topic ON attempts(topic);
  CREATE TABLE IF NOT EXISTS exams (id INTEGER PRIMARY KEY AUTOINCREMENT, exam_id TEXT NOT NULL, date TEXT NOT NULL, score REAL NOT NULL, skills TEXT NOT NULL, passed INTEGER NOT NULL, detail TEXT);
  CREATE TABLE IF NOT EXISTS writings (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id TEXT NOT NULL, date TEXT NOT NULL, text TEXT NOT NULL, words INTEGER NOT NULL, self TEXT, ai TEXT);
  CREATE TABLE IF NOT EXISTS speakings (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id TEXT NOT NULL, date TEXT NOT NULL, transcript TEXT, score REAL);
  CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT NOT NULL, tags TEXT NOT NULL, link_kind TEXT, link_id TEXT, created TEXT NOT NULL, updated TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS passive (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, minutes INTEGER NOT NULL, kind TEXT NOT NULL, title TEXT);
  CREATE TABLE IF NOT EXISTS badges (id TEXT PRIMARY KEY NOT NULL, date TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS extras (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, kind TEXT NOT NULL, week INTEGER NOT NULL, ref TEXT);
  CREATE TABLE IF NOT EXISTS seen (item TEXT PRIMARY KEY NOT NULL, date TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS remedial (band TEXT NOT NULL, topic TEXT NOT NULL, done INTEGER NOT NULL, PRIMARY KEY (band, topic));
  `,
];

/** Tables included in backups, in restore order. */
export const BACKUP_TABLES = [
  'kv',
  'srs',
  'completions',
  'blocks',
  'sessions',
  'attempts',
  'exams',
  'writings',
  'speakings',
  'notes',
  'passive',
  'badges',
  'extras',
  'seen',
  'remedial',
] as const;

export const SCHEMA_VERSION = MIGRATIONS.length;

/**
 * Runs `fn` in a transaction. Native uses an exclusive transaction (only fn's queries
 * are inside it); the web build (used for automated UI tests) only has the plain one.
 */
export async function inTransaction(db: SQLite.SQLiteDatabase, fn: (tx: SQLite.SQLiteDatabase) => Promise<void>) {
  if (Platform.OS === 'web') await db.withTransactionAsync(() => fn(db));
  else await db.withExclusiveTransactionAsync(fn);
}

async function migrate(db: SQLite.SQLiteDatabase) {
  if (Platform.OS !== 'web') await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let v = row?.user_version ?? 0;
  while (v < MIGRATIONS.length) {
    await inTransaction(db, async (tx) => {
      await tx.execAsync(MIGRATIONS[v]);
    });
    v++;
    await db.execAsync(`PRAGMA user_version = ${v}`);
  }
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await migrate(db);
      return db;
    })();
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}
