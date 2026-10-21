// Calendar-day helpers. All "dates" in the app are local calendar days as YYYY-MM-DD.

export type DateStr = string;

export function toDateStr(d: Date): DateStr {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function today(now: Date = new Date()): DateStr {
  return toDateStr(now);
}

export function parseDate(s: DateStr): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(s: DateStr, n: number): DateStr {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

/** Whole days from a to b (b - a). */
export function diffDays(a: DateStr, b: DateStr): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
}

/** Monday of the ISO week containing s. */
export function weekStart(s: DateStr): DateStr {
  const d = parseDate(s);
  const dow = (d.getDay() + 6) % 7;
  return addDays(s, -dow);
}

const TR_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const TR_DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export function formatTrDate(s: DateStr, withDay = false): string {
  const d = parseDate(s);
  const base = `${d.getDate()} ${TR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return withDay ? `${base}, ${TR_DAYS[d.getDay()]}` : base;
}

export function formatTrShort(s: DateStr): string {
  const d = parseDate(s);
  return `${d.getDate()} ${TR_MONTHS[d.getMonth()].slice(0, 3)}`;
}

export function trDayName(s: DateStr): string {
  return TR_DAYS[parseDate(s).getDay()];
}
