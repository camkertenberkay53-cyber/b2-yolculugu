// Backup file format and validation (pure, unit-tested).

import { APP_NAME } from './brand';

/** Technical tag inside backup files; unchanged so backups from earlier versions still restore. */
export const BACKUP_APP = 'b2-yolculugu';
export const BACKUP_FORMAT = 1;

export type Row = Record<string, string | number | null>;

export interface BackupFile {
  app: typeof BACKUP_APP;
  format: number;
  schema: number;
  exportedAt: string;
  tables: Record<string, Row[]>;
}

export function makeBackup(schema: number, tables: Record<string, Row[]>, now = new Date()): BackupFile {
  return { app: BACKUP_APP, format: BACKUP_FORMAT, schema, exportedAt: now.toISOString(), tables };
}

export type ValidateResult = { ok: true; backup: BackupFile; summary: BackupSummary } | { ok: false; error: string };

export interface BackupSummary {
  exportedAt: string;
  completedDays: number;
  words: number;
  notes: number;
  minutes: number;
}

/** Checks a parsed JSON value; only known tables and scalar values are accepted. */
export function validateBackup(raw: unknown, knownTables: readonly string[], schema: number): ValidateResult {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'Dosya okunamadı (JSON değil).' };
  const b = raw as Partial<BackupFile>;
  if (b.app !== BACKUP_APP) return { ok: false, error: `Bu dosya bir ${APP_NAME} yedeği değil.` };
  if (b.format !== BACKUP_FORMAT) return { ok: false, error: 'Yedek biçimi desteklenmiyor.' };
  if (typeof b.schema !== 'number' || b.schema > schema) return { ok: false, error: 'Yedek, uygulamanın daha yeni bir sürümünden. Önce uygulamayı güncelleyin.' };
  if (!b.tables || typeof b.tables !== 'object') return { ok: false, error: 'Yedekte veri yok.' };
  for (const [name, rows] of Object.entries(b.tables)) {
    if (!knownTables.includes(name)) return { ok: false, error: `Bilinmeyen tablo: ${name}` };
    if (!Array.isArray(rows)) return { ok: false, error: `Bozuk tablo: ${name}` };
    for (const r of rows) {
      if (!r || typeof r !== 'object' || Array.isArray(r)) return { ok: false, error: `Bozuk satır: ${name}` };
      for (const [k, v] of Object.entries(r)) {
        if (!/^[a-z_]+$/.test(k)) return { ok: false, error: `Geçersiz sütun: ${name}.${k}` };
        if (v !== null && typeof v !== 'string' && typeof v !== 'number') return { ok: false, error: `Geçersiz değer: ${name}.${k}` };
      }
    }
  }
  const t = b.tables;
  const summary: BackupSummary = {
    exportedAt: String(b.exportedAt ?? ''),
    completedDays: t.completions?.length ?? 0,
    words: t.srs?.length ?? 0,
    notes: t.notes?.length ?? 0,
    minutes: Math.round((t.sessions ?? []).reduce((s, r) => s + (Number(r.seconds) || 0), 0) / 60),
  };
  return { ok: true, backup: b as BackupFile, summary };
}
