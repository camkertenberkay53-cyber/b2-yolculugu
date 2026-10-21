// Badge definitions and evaluation. Icons are Ionicons names.

export interface BadgeStats {
  completedDays: number;
  streakBest: number;
  wordsLearned: number;
  totalHours: number;
  passiveHours: number;
  writings: number;
  speakings: number;
  weeklyTests: number;
  perfectTests: number;
  levelPassed: ('A2' | 'B1' | 'B2')[];
  extraBlocks: number;
  notes: number;
}

export interface BadgeDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
  test: (s: BadgeStats) => boolean;
}

export const BADGES: BadgeDef[] = [
  { id: 'first-day', title: 'İlk Adım', desc: 'İlk çekirdek dersini tamamladın.', icon: 'footsteps', test: (s) => s.completedDays >= 1 },
  { id: 'first-week', title: 'İlk Hafta', desc: 'Bir haftayı baştan sona bitirdin.', icon: 'calendar', test: (s) => s.completedDays >= 7 },
  { id: 'streak-3', title: 'Isınma Turu', desc: '3 günlük seri.', icon: 'flame-outline', test: (s) => s.streakBest >= 3 },
  { id: 'streak-7', title: 'Bir Hafta Kesintisiz', desc: '7 günlük seri.', icon: 'flame', test: (s) => s.streakBest >= 7 },
  { id: 'streak-30', title: 'Alışkanlık Ustası', desc: '30 günlük seri.', icon: 'bonfire', test: (s) => s.streakBest >= 30 },
  { id: 'streak-100', title: 'Durdurulamaz', desc: '100 günlük seri.', icon: 'rocket', test: (s) => s.streakBest >= 100 },
  { id: 'words-100', title: '100 Kelime', desc: '100 kelime öğrendin.', icon: 'book-outline', test: (s) => s.wordsLearned >= 100 },
  { id: 'words-500', title: '500 Kelime', desc: '500 kelime öğrendin.', icon: 'book', test: (s) => s.wordsLearned >= 500 },
  { id: 'words-1000', title: 'Bin Kelime', desc: '1000 kelime öğrendin.', icon: 'library-outline', test: (s) => s.wordsLearned >= 1000 },
  { id: 'words-2000', title: 'Kelime Hazinesi', desc: '2000 kelime öğrendin.', icon: 'library', test: (s) => s.wordsLearned >= 2000 },
  { id: 'hours-10', title: '10 Saat', desc: 'Toplam 10 saat çalıştın.', icon: 'time-outline', test: (s) => s.totalHours >= 10 },
  { id: 'hours-50', title: '50 Saat', desc: 'Toplam 50 saat çalıştın.', icon: 'time', test: (s) => s.totalHours >= 50 },
  { id: 'hours-150', title: '150 Saat', desc: 'Toplam 150 saat çalıştın.', icon: 'hourglass-outline', test: (s) => s.totalHours >= 150 },
  { id: 'hours-350', title: '350 Saat', desc: 'B2 hedef süresine ulaştın!', icon: 'hourglass', test: (s) => s.totalHours >= 350 },
  { id: 'passive-10', title: 'Kulak Dolgunluğu', desc: '10 saat pasif dinleme.', icon: 'headset', test: (s) => s.passiveHours >= 10 },
  { id: 'writer-10', title: 'Kalem Ustası', desc: '10 yazma ödevi.', icon: 'create', test: (s) => s.writings >= 10 },
  { id: 'speaker-10', title: 'Söz Sende', desc: '10 konuşma görevi.', icon: 'mic', test: (s) => s.speakings >= 10 },
  { id: 'test-1', title: 'İlk Test', desc: 'İlk haftalık testini bitirdin.', icon: 'checkbox', test: (s) => s.weeklyTests >= 1 },
  { id: 'test-perfect', title: 'Kusursuz', desc: 'Bir haftalık testten %100 aldın.', icon: 'star', test: (s) => s.perfectTests >= 1 },
  { id: 'extra-10', title: 'Fazlasıyla', desc: '10 ek blok tamamladın.', icon: 'add-circle', test: (s) => s.extraBlocks >= 10 },
  { id: 'notes-5', title: 'Not Defteri', desc: '5 not aldın.', icon: 'document-text', test: (s) => s.notes >= 5 },
  { id: 'level-a2', title: 'A2 Tamam', desc: 'A2 seviye sınavını geçtin.', icon: 'ribbon-outline', test: (s) => s.levelPassed.includes('A2') },
  { id: 'level-b1', title: 'B1 Tamam', desc: 'B1 seviye sınavını geçtin.', icon: 'ribbon', test: (s) => s.levelPassed.includes('B1') },
  { id: 'level-b2', title: 'B2 Hedefi', desc: 'B2 deneme sınavını geçtin. Tebrikler!', icon: 'trophy', test: (s) => s.levelPassed.includes('B2') },
];

export function earnedBadges(s: BadgeStats): string[] {
  return BADGES.filter((b) => b.test(s)).map((b) => b.id);
}

export function newlyEarned(s: BadgeStats, already: Iterable<string>): BadgeDef[] {
  const have = new Set(already);
  return BADGES.filter((b) => !have.has(b.id) && b.test(s));
}
