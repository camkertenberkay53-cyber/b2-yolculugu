// Plain-text report of the learner's feedback notes (for sharing / export).
import { APP_NAME } from './brand';

export interface FeedbackLike {
  id: number;
  at: string;
  screen: string;
  text: string;
  version: string;
}

/** Human-readable screen name for a route (falls back to the route itself). */
export function screenLabel(route: string): string {
  const path = route.split('?')[0];
  const names: [RegExp, string][] = [
    [/^\/$/, 'Bugün'],
    [/^\/map/, 'Harita'],
    [/^\/study/, 'Çalış'],
    [/^\/notes/, 'Notlarım'],
    [/^\/progress/, 'İlerleme'],
    [/^\/session\/vocab/, 'Kelime bloğu'],
    [/^\/session\/grammar/, 'Gramer bloğu'],
    [/^\/session\/passage/, 'Okuma/Dinleme bloğu'],
    [/^\/session\/writing/, 'Yazma bloğu'],
    [/^\/session\/speaking/, 'Konuşma bloğu'],
    [/^\/lesson\//, 'Ders'],
    [/^\/book/, 'Ders Kitabı'],
    [/^\/exam\//, 'Sınav'],
    [/^\/week\//, 'Hafta'],
    [/^\/summary/, 'Gün sonu özeti'],
    [/^\/settings/, 'Ayarlar'],
    [/^\/onboarding/, 'Başlangıç'],
    [/^\/words/, 'Kelimeler'],
    [/^\/grammar/, 'Gramer'],
  ];
  const hit = names.find(([re]) => re.test(path));
  return hit ? `${hit[1]} (${route})` : route;
}

export function feedbackReport(notes: FeedbackLike[], device: { version: string; platform: string; os: string }): string {
  const lines = [
    `${APP_NAME} — geri bildirim notları`,
    `Uygulama: v${device.version} · ${device.platform} ${device.os}`,
    `Not sayısı: ${notes.length}`,
    '',
  ];
  [...notes]
    .sort((a, b) => a.at.localeCompare(b.at))
    .forEach((n, i) => {
      lines.push(`#${i + 1} · ${n.at.slice(0, 16).replace('T', ' ')} · v${n.version}`);
      lines.push(`Ekran: ${screenLabel(n.screen)}`);
      lines.push(n.text.trim());
      lines.push('');
    });
  return lines.join('\n');
}
