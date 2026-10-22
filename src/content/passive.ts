// Passive listening suggestions per level. Only well-known, existing titles; no links.
// Availability differs by country/platform, so the app only names them.

export interface PassiveSuggestion {
  title: string;
  kind: 'Dizi' | 'Podcast' | 'YouTube' | 'Belgesel' | 'Film' | 'Radyo';
  note: string;
}

export const PASSIVE_KINDS = ['Dizi / Film', 'Podcast', 'YouTube / Video', 'Belgesel', 'Müzik', 'Diğer'] as const;

export const PASSIVE_SUGGESTIONS: Record<'A2' | 'B1' | 'B2', { tip: string; items: PassiveSuggestion[] }> = {
  A2: {
    tip: 'Önce İngilizce altyazıyla izle; anlamadığın sahneleri tekrar oynat. Kısa bölümler ve öğrenciler için hazırlanmış içerikler en verimlisidir.',
    items: [
      { title: 'BBC Learning English – 6 Minute English', kind: 'Podcast', note: 'Kısa bölümler, yavaş ve net konuşma, kelime açıklamaları.' },
      { title: 'VOA Learning English', kind: 'Radyo', note: 'Yavaşlatılmış haber İngilizcesi ve basit kelimeler.' },
      { title: 'Easy English (Easy Languages)', kind: 'YouTube', note: 'Sokak röportajları, ekranda İngilizce altyazı.' },
      { title: 'Extra English', kind: 'Dizi', note: 'Dil öğrenenler için yazılmış komedi dizisi.' },
      { title: 'Peppa Pig / Bluey', kind: 'Dizi', note: 'Çok kısa bölümler, günlük hayat kelimeleri.' },
    ],
  },
  B1: {
    tip: 'İngilizce altyazıyla izle, bildiğin sahnelerde altyazıyı kapatmayı dene. Beğendiğin kalıpları Notlarım’a yaz.',
    items: [
      { title: 'Friends', kind: 'Dizi', note: 'Günlük konuşma dili, tekrar eden durumlar.' },
      { title: 'Modern Family', kind: 'Dizi', note: 'Aile hayatı, doğal ve anlaşılır diyaloglar.' },
      { title: 'BBC Learning English – The English We Speak', kind: 'Podcast', note: 'Günlük deyim ve kalıplar, kısa bölümler.' },
      { title: 'All Ears English', kind: 'Podcast', note: 'Doğal Amerikan İngilizcesi, günlük konular.' },
      { title: 'TED-Ed', kind: 'YouTube', note: 'Kısa animasyonlu dersler, net anlatım.' },
    ],
  },
  B2: {
    tip: 'Altyazısız izlemeyi dene; sadece takıldığın yerlerde İngilizce altyazı aç. Farklı aksanlara alış.',
    items: [
      { title: 'TED Talks', kind: 'YouTube', note: 'Görüş ve sunum dili; B2 konuşma görevleri için ideal.' },
      { title: 'Luke’s English Podcast', kind: 'Podcast', note: 'Uzun, doğal İngiliz İngilizcesi.' },
      { title: 'BBC Global News Podcast', kind: 'Podcast', note: 'Gerçek haber İngilizcesi.' },
      { title: 'The Crown', kind: 'Dizi', note: 'İngiliz aksanı, resmî dil, tarih.' },
      { title: 'Planet Earth (David Attenborough)', kind: 'Belgesel', note: 'Zengin kelime, açık anlatım.' },
    ],
  },
};
