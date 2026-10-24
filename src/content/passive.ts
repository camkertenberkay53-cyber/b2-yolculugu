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
    tip: 'Uygulama Amerikan İngilizcesi kullanıyor; dinlediklerin de Amerikan aksanlı olursa kulağın daha hızlı alışır. Önce İngilizce altyazıyla izle, anlamadığın sahneleri tekrar oynat.',
    items: [
      { title: 'VOA Learning English', kind: 'Radyo', note: 'Amerikan yayını; yavaşlatılmış haber dili ve basit kelimeler.' },
      { title: 'Rachel’s English', kind: 'YouTube', note: 'Amerikan telaffuzu: sesler, vurgu ve bağlantılı konuşma.' },
      { title: 'Speak English With Vanessa', kind: 'YouTube', note: 'Amerikan öğretmenden günlük hayat İngilizcesi.' },
      { title: 'ESL Podcast', kind: 'Podcast', note: 'Yavaş okunan günlük diyaloglar ve açıklamaları.' },
      { title: 'Sesame Street', kind: 'Dizi', note: 'Çok kısa bölümler, temel kelimeler, net Amerikan aksanı.' },
    ],
  },
  B1: {
    tip: 'İngilizce altyazıyla izle, bildiğin sahnelerde altyazıyı kapatmayı dene. Beğendiğin kalıpları Notlarım’a yaz.',
    items: [
      { title: 'Friends', kind: 'Dizi', note: 'Günlük konuşma dili, tekrar eden durumlar.' },
      { title: 'Modern Family', kind: 'Dizi', note: 'Aile hayatı, doğal ve anlaşılır diyaloglar.' },
      { title: 'The Office (US)', kind: 'Dizi', note: 'İş yeri dili ve gündelik Amerikan mizahı.' },
      { title: 'All Ears English', kind: 'Podcast', note: 'Doğal Amerikan İngilizcesi, günlük konular.' },
      { title: 'TED-Ed', kind: 'YouTube', note: 'Kısa animasyonlu dersler, net anlatım.' },
    ],
  },
  B2: {
    tip: 'Altyazısız izlemeyi dene; sadece takıldığın yerlerde İngilizce altyazı aç. Konuşma hızına alışmak için podcast’leri 1x hızda dinle.',
    items: [
      { title: 'TED Talks', kind: 'YouTube', note: 'Görüş ve sunum dili; B2 konuşma görevleri için ideal.' },
      { title: 'Planet Money (NPR)', kind: 'Podcast', note: 'Ekonomi ve günlük hayat, anlaşılır Amerikan anlatımı.' },
      { title: 'This American Life', kind: 'Podcast', note: 'Gerçek hikâyeler, doğal konuşma ve farklı Amerikan aksanları.' },
      { title: 'The Daily (The New York Times)', kind: 'Podcast', note: 'Gerçek haber İngilizcesi, yaklaşık 20–30 dk.' },
      { title: 'Cosmos: A Spacetime Odyssey', kind: 'Belgesel', note: 'Bilim kelimeleri, açık ve yavaş anlatım.' },
    ],
  },
};
