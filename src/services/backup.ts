// Export / import of all user progress as a JSON file.
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { BACKUP_TABLES, getDb, SCHEMA_VERSION } from '@/db/db';
import { invalidate } from '@/db/store';
import { makeBackup, validateBackup, type BackupFile, type BackupSummary, type Row } from '@/lib/backup';
import { today } from '@/lib/dates';

import { resetSettingsCache } from '@/db/repo';

export async function buildBackup(): Promise<BackupFile> {
  const db = await getDb();
  const tables: Record<string, Row[]> = {};
  for (const t of BACKUP_TABLES) tables[t] = await db.getAllAsync<Row>(`SELECT * FROM ${t}`);
  return makeBackup(SCHEMA_VERSION, tables);
}

/** Writes the backup to a file and opens the share sheet (Drive, Dosyalar, e-posta …). */
export async function exportBackup(): Promise<void> {
  const data = await buildBackup();
  const file = new File(Paths.cache, `b2-yolculugu-yedek-${today()}.json`);
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(data));
  if (!(await Sharing.isAvailableAsync())) throw new Error('Bu cihazda paylaşım kullanılamıyor.');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Yedeği kaydet', UTI: 'public.json' });
}

export interface PickedBackup {
  backup: BackupFile;
  summary: BackupSummary;
}

export async function pickBackup(): Promise<PickedBackup | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (res.canceled) return null;
  const file = new File(res.assets[0].uri);
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('Dosya okunamadı. Doğru yedek dosyasını seçtiğinizden emin olun.');
  }
  const v = validateBackup(parsed, BACKUP_TABLES, SCHEMA_VERSION);
  if (!v.ok) throw new Error(v.error);
  return { backup: v.backup, summary: v.summary };
}

/** Replaces all local progress with the backup's contents (single transaction). */
export async function restoreBackup(b: BackupFile): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (const t of BACKUP_TABLES) {
      await tx.runAsync(`DELETE FROM ${t}`);
      const rows = b.tables[t] ?? [];
      for (const r of rows) {
        const cols = Object.keys(r);
        if (!cols.length) continue;
        await tx.runAsync(
          `INSERT OR REPLACE INTO ${t} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
          cols.map((c) => r[c]),
        );
      }
    }
  });
  resetSettingsCache();
  invalidate();
}

/** Deletes all progress (Ayarlar → Sıfırla). */
export async function wipeAll(): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (const t of BACKUP_TABLES) await tx.runAsync(`DELETE FROM ${t}`);
  });
  resetSettingsCache();
  invalidate();
}
