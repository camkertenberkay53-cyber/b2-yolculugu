import * as Haptics from 'expo-haptics';

import { getSettings } from '@/db/repo';

export async function feedbackHaptic(ok: boolean) {
  try {
    if (!(await getSettings()).haptics) return;
    await Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  } catch {
    // haptics not available
  }
}

export async function tapHaptic() {
  try {
    if (!(await getSettings()).haptics) return;
    await Haptics.selectionAsync();
  } catch {
    // ignore
  }
}
