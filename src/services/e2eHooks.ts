// Hooks for the automated UI tests. Installed only in web builds made with
// EXPO_PUBLIC_E2E=1 (never in the Android app): lets the Playwright scripts load a
// prepared progress state and read back what the app stored.
import { Platform } from 'react-native';

import { BACKUP_TABLES, SCHEMA_VERSION } from '@/db/db';
import { badges, examResults, getHistory } from '@/db/repo';
import { storeStats } from '@/db/store';
import { validateBackup } from '@/lib/backup';

import { buildBackup, restoreBackup } from './backup';

export function installE2eHooks() {
  if (Platform.OS !== 'web' || process.env.EXPO_PUBLIC_E2E !== '1') return;
  (globalThis as Record<string, unknown>).__b2e2e = {
    /** Same validation and restore path as Ayarlar → İçe aktar. */
    restore: async (raw: unknown) => {
      const v = validateBackup(raw, BACKUP_TABLES, SCHEMA_VERSION);
      if (!v.ok) throw new Error(v.error);
      await restoreBackup(v.backup);
      return v.summary;
    },
    backup: buildBackup,
    history: getHistory,
    badges: async () => Object.fromEntries(await badges()),
    exams: examResults,
    /** Invalidations / query runs since the last call (resets the counters). */
    stats: () => {
      const s = { ...storeStats };
      storeStats.invalidations = storeStats.queryRuns = storeStats.queryMs = 0;
      return s;
    },
  };
}
