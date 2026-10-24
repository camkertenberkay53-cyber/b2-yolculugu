# B2 Yolculuğu — Müfredat (TEK REFERANS)

Bu dosya, uygulamadaki **tüm içeriğin tek referansıdır**. Kelime listeleri, gramer
anlatımları, alıştırmalar, okuma/dinleme metinleri, yazma ve konuşma görevleri ile
sınavlar yalnızca burada tanımlanan kapsam, sıra ve hedeflere göre üretilir.
Kalite kontrol scripti (`npm run qc`) içeriği bu dosyadaki tabloya göre denetler;
makine tarafından okunan özet `content/curriculum.json` dosyasındadır ve bu belgeyle
birebir aynı tutulur.

## 1. Dayanaklar

| Kaynak | Kullanım şekli |
| --- | --- |
| CEFR (Ortak Avrupa Dil Çerçevesi) — A2, B1, B2 tanımlayıcıları | Her seviyenin "yapabilir" hedefleri, beceri dengesi |
| Cambridge English Grammar Profile (EGP) | Gramer konularının seviyelere dağılımı ve sırası |
| English Vocabulary Profile (EVP), Oxford 3000/5000 seviyeleri | Kelime seçimi ve seviye ataması (yazar bilgisine dayalı) |
| CEFR-J Wordlist v1.5 (Tono Lab., TUFS) | Kalite kontrolde bağımsız seviye doğrulaması ve "bilinen temel kelime" listesi (A1) |
| Cambridge B1 Preliminary ve B2 First sınav formatları | Seviye sınavlarının bölüm ve soru tipleri |

> Tüm metinler, cümleler ve sorular **özgündür**; hiçbir ders kitabından veya sınav
> kitabından kopyalanmamıştır. Sınav formatlarına yalnızca *soru tipi* düzeyinde
> benzerlik vardır.
>
> CEFR-J Wordlist: *The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo
> University of Foreign Studies.* (`reference/` klasöründe, kullanım koşulları gereği atıf ile)

## 2. Programın yapısı

- **Süre:** 26 hafta (≈ 6 ay). Her hafta **6 çalışma günü + 1 tekrar/sınav günü** (7. gün).
- **Toplam hedef çalışma:** ≈ **350 saat** (aktif uygulama süresi + pasif dinleme).
  - Çekirdek: 26 × 6 × 60 dk ≈ 156 saat
  - Haftalık testler + seviye sınavları ≈ 20 saat
  - Ek bloklar ve pasif dinleme ≈ 175 saat (günde ortalama 1 saat ek)
- **Seviye bantları:**

| Bant | Haftalar | Hedef seviye | Yeni kelime |
| --- | --- | --- | --- |
| A2 Sağlamlaştırma | 1–4 | A2 | ≈ 400 (haftada 100) |
| B1 Başlangıç | 5–10 | B1 | ≈ 550 (haftada 92) |
| B1 Tamamlama | 11–16 | B1 | ≈ 550 (haftada 92) |
| B2 Başlangıç | 17–22 | B2 | ≈ 600 (haftada 100) |
| B2 Tamamlama | 23–26 | B2 | ≈ 400 (haftada 100) |
| **Toplam** | | | **≈ 2500** |

### 2.1 Günlük yapı

**Çekirdek ders (≈ 60 dk, her gün zorunlu)** — sırası sabittir:

1. **Kelime (15 dk):** günün 15–17 yeni kelimesi önce **bağlam içinde** (kısa diyalog
   veya metin) verilir; sonra her kelime tek tek işlenir (anlam, kullanım, kalıplar,
   karıştırılan kelimeler, Amerikan telaffuzu + IPA) → eşleştirme → boşluk doldurma →
   dinleyip yazma + SM-2 aralıklı tekrar kartları (çekirdekte en fazla 40 tekrar kartı;
   fazlası *Tekrar Turu* ek bloğuna aktarılır).
2. **Gramer (15 dk + anlatım):** haftanın gramer konusunun o güne düşen bölümü önce bir
   öğretmen gibi **ayrıntılı anlatılır** (bkz. 2.3, okuma süresi 10–15 dk), sonra en az
   8 alıştırma (+2 kümülatif tekrar) yapılır.
3. **Okuma / Dinleme (15 dk):** önce kısa bir **strateji dersi** (skimming, scanning,
   bağlamdan anlam çıkarma, tahmin, not alma…). 1., 3., 5. günler **okuma**; 2., 4., 6.
   günler **dinleme** (metin cihazda en-US sesle okunur, normal/yavaş hız). Metin haftanın
   temasında, haftanın gramerini ve kelimelerini içerir. 4–6 anlama sorusu (+ dinlemede dikte).
4. **Yazma / Konuşma (15 dk):** 1., 3., 5. günler **yazma** (önce metin türünün yapısı,
   kalıp cümleler, bağlaçlar ve açıklamalı örnek metin analizi); 2., 4., 6. günler
   **konuşma** (önce telaffuz dersi: th, w/v, uzun/kısa ünlüler, vurgu ve tonlama; dinle-tekrar
   et; günlük kalıplar).

**Ders akışı:** Konu Anlatımı → Örnekler → Mini kontrol → Alıştırmalar → Gün sonu özeti.
Öğrenci anlatımı atlayıp doğrudan alıştırmaya geçebilir, ama uygulama önce anlatımı önerir.
Yanlış cevaplanan alıştırmada ilgili anlatım bölümüne **"Konuya dön"** bağlantısı çıkar.

**Ek bloklar (çekirdek bittikten sonra açılır, her biri 20–30 dk, isteğe bağlı):**

| Blok | İçerik |
| --- | --- |
| Tekrar Turu | Vadesi gelmiş/birikmiş SM-2 kartları + zayıf kelimeler |
| Ekstra Okuma/Dinleme | Haftanın ek metin havuzundan bir metin + sorular |
| Konuşma Pratiği | Ek konuşma görevleri (tekrar, soru-cevap, anlatma, görüş) |
| Yazma Atölyesi | Ek yazma görevi + model cevap + kontrol listesi |
| Zayıf Konu Takviyesi | En çok hata yapılan gramer konusundan otomatik seçilmiş alıştırmalar |

Her hafta için ek içerik havuzu, çekirdeğin yaklaşık **2 katıdır**: ≈ 96 ek gramer
alıştırması, 12 ek okuma/dinleme metni, 6 ek yazma ve 6 ek konuşma görevi.

**7. gün (Tekrar & Sınav günü):** haftanın SM-2 tekrarı + **haftalık test**
(kelime, gramer, okuma, dinleme bölümleri; önceki haftalardan %20 kümülatif soru).
4., 16. ve 26. haftaların 7. günü haftalık test yerine **seviye sınavı** yapılır.

### 2.2 Gramer konu anlatımı (her gün, 10 zorunlu bölüm)

Her gramer bölümü ekran ekran (her bölüm bir ekran) şu sırayla anlatılır; aralara 2–3
soruluk **"Anladın mı?"** kutuları yerleştirilir:

1. **Giriş:** konunun gerçek hayatta nerede karşımıza çıktığı (bir durum/sahne).
2. **Ne zaman kullanılır:** her kullanım ayrı başlık altında, her biri en az 2 örnekle.
3. **Yapı tabloları:** olumlu / olumsuz / soru / kısa cevap, tüm şahıslar.
4. **Türkçe ile karşılaştırma:** Türkçe düşününce nerede yanılırız?
5. **Türklerin sık yaptığı hatalar:** ✗ yanlış / ✓ doğru kutuları (en az 5).
6. **İpuçları:** signal words, istisnalar, düzensiz durumlar.
7. **Bol örnek cümle:** her biri Türkçe çevirili ve sesli dinlenebilir (en az 12).
8. **Mini kontroller:** bölümler arasında en az 2 kutu, her birinde 2–3 soru.
9. **Özet kartı:** tek dokunuşla Notlarım'a kaydedilir.
10. **Benzer konularla farkı:** karıştırılan konularla karşılaştırma.

Her anlatımın tahmini okuma süresi en az 10 dakikadır; kalite kontrol scripti 10 bölümün
varlığını, örnek sayılarını ve okuma süresini denetler. Bütün dersler **Ders Kitabı**
modülünden (seviye → hafta → konu, arama, yer imleri, kaldığın yerden devam) her zaman
tekrar okunabilir.

### 2.3 Dil standardı: Amerikan İngilizcesi

Uygulamanın tamamında **Amerikan İngilizcesi** kullanılır: yazım (color, center, organize,
traveled), kelime seçimi (apartment, vacation, cell phone, movie, fall), kullanım
(on the weekend, in the hospital, Mr./Mrs.), IPA gösterimi (/ɡoʊ/, /hɑːt/, /bɝːd/) ve
sesli okuma (en-US ses). Kalite kontrol scripti İngiliz yazım/kelime/IPA kullanımlarını
hata olarak raporlar.

### 2.4 İlerleme kuralları

- Program her zaman **1. haftanın 1. gününden** başlar (seviye tespit sınavı başlangıç
  noktasını değiştirmez, yalnızca zayıf alanları işaretler).
- Bir gün, o günün çekirdek dersi bitince tamamlanır. **Aynı takvim gününde en fazla
  2 program günü** tamamlanabilir (yani günde en fazla 1 gün ileri gidilebilir) —
  aralıklı tekrarın düzeni bozulmasın diye.
- Kaçırılan günler **cezalandırılmaz**: program kaldığı yerden devam eder. Biriken tekrar
  kartları her gün en fazla 40'ı çekirdekte, kalanı Tekrar Turu'nda olmak üzere, en çok
  gecikmiş olandan başlayarak dağıtılır.
- **Seviye kilidi:** A2 sınavı (4. hafta) ve B1 sınavı (16. hafta) **%70** altında ise bir
  sonraki seviye kilitli kalır. Uygulama zayıf konulara göre özel tekrar planı oluşturur;
  plan tamamlanınca sınav tekrar alınabilir. B2 deneme sınavı (26. hafta) programın
  bitirme sınavıdır; %70 ve üzeri "B2 hedefine ulaşıldı" rozetini verir.

## 3. Haftalık müfredat

Gösterim: **Gramer** | Tema → gün gün gramer bölümleri, tema alt başlıkları, üretim görevleri.
"Kümülatif" sütunu, o haftanın alıştırmalarına karıştırılan önceki konuları gösterir
(her hafta önceki tüm haftalardan örneklem alınır; listelenenler ağırlıklı olanlardır).

### A2 SAĞLAMLAŞTIRMA (Hafta 1–4)

#### Hafta 1 — Present Simple vs Present Continuous | Kendim, aile, günlük rutin
- G1: Present Simple olumlu (he/she/it -s, yazım kuralları)
- G2: Present Simple olumsuz ve soru (do/does), kısa cevaplar
- G3: Sıklık zarfları (always, usually, often, sometimes, never) ve yerleri
- G4: Present Continuous (am/is/are + -ing, yazım kuralları)
- G5: Simple vs Continuous: rutin ↔ şu an / geçici durum; now, at the moment, these days
- G6: Durum fiilleri (like, want, know, need, believe) Continuous almaz
- Tema alt başlıkları: kendini tanıtma, aile ve akrabalar, günlük rutin, ev işleri, kişilik
- Yazma (A2, ≈50 kelime): kendini tanıtan mesaj; aile üyesini anlatan not; günlük rutin notu
- Konuşma: kendini tanıtma, "Şu an ne yapıyorsun?", aile fotoğrafı anlatma
- Kelime: 100 (A2)

#### Hafta 2 — Past Simple (düzenli/düzensiz fiiller) | Geçmiş olaylar, tatil
- G1: was/were (olumlu, olumsuz, soru)
- G2: Düzenli fiiller -ed (yazım ve okunuş /t/ /d/ /ɪd/)
- G3: Sık düzensiz fiiller (go-went, see-saw, buy-bought …)
- G4: Olumsuz ve soru (did/didn't), kısa cevaplar
- G5: Zaman ifadeleri: yesterday, last…, … ago, in 2019; Wh- soruları
- G6: Olay sıralama: first, then, after that, finally
- Tema: geçen hafta sonu, tatil anıları, seyahat, çocukluk anısı, otel/plaj
- Yazma: tatil kartpostalı; geçen hafta sonunu anlatan mesaj; kayıp eşya notu
- Konuşma: dün ne yaptın, tatil fotoğrafı anlatma, geçmiş olay sıralama
- Kümülatif: H1
- Kelime: 100 (A2)

#### Hafta 3 — will / going to / planlar için Present Continuous | Planlar, hava durumu
- G1: going to — niyet ve planlar
- G2: going to — kanıta dayalı tahmin (Look at the clouds!)
- G3: will — anlık karar, söz, teklif
- G4: will — fikir/tahmin (I think…, probably, definitely)
- G5: Present Continuous — kesinleşmiş planlar (randevu, bilet)
- G6: Üç yapının karşılaştırılması; hava durumu tahminleri
- Tema: hafta sonu planları, hava durumu, mevsimler, davetler, randevular
- Yazma: davet mesajı; daveti kabul/ret notu; hafta sonu planı mesajı
- Konuşma: gelecek planlarını anlatma, hava tahmini sunma, teklif ve söz verme
- Kümülatif: H1–H2
- Kelime: 100 (A2)

#### Hafta 4 — Sayılabilen/sayılamayan, some/any, much/many/a lot of | Yemek, alışveriş
- G1: Sayılabilen ve sayılamayan isimler; a/an
- G2: some / any (olumlu, olumsuz, soru; teklif ve ricada some)
- G3: much / many / a lot of / lots of
- G4: How much / How many; fiyat sorma
- G5: a few / a little; too much / too many / (not) enough
- G6: Kaplar ve ölçüler (a bottle of, a kilo of, a slice of …)
- Tema: yiyecek-içecek, alışveriş listesi, market, restoran, tarif
- Yazma: alışveriş listesi notu; arkadaşa tarif mesajı; restoran değerlendirmesi notu
- Konuşma: restoranda sipariş, markette soru sorma, en sevdiğin yemeği anlatma
- Kümülatif: H1–H3
- Kelime: 100 (A2)
- **→ 7. gün: A2 SEVİYE SINAVI** (geçme: %70)

### B1 BAŞLANGIÇ (Hafta 5–10)

#### Hafta 5 — Comparatives/superlatives, as…as | Şehirler, ulaşım
- G1: Comparative (-er, more, yazım kuralları), than
- G2: Superlative (the -est, the most), in/of
- G3: Düzensizler (good-better-best, bad-worse-worst, far-farther/further)
- G4: as … as / not as … as
- G5: much/a lot/a bit + comparative; the same as, different from
- G6: Karşılaştırmalı anlatım: şehirler ve ulaşım türleri
- Tema: şehir hayatı, ulaşım araçları, yön tarifi, şehir vs köy
- Yazma (B1, ≈100 kelime): iki şehri karşılaştıran e-posta; ulaşım önerisi e-postası; şehir tanıtımı
- Konuşma: iki fotoğrafı karşılaştırma, en iyi ulaşım yolu, yaşadığın şehir
- Kümülatif: H1–H4
- Kelime: 92 (B1)

#### Hafta 6 — Present Perfect (ever/never, just, already, yet) | Deneyimler, seyahat
- G1: Present Perfect yapısı (have/has + V3), V3 düzensizler
- G2: Deneyim: ever / never; Have you ever…?
- G3: just / already / yet
- G4: been vs gone
- G5: Olumsuz ve sorular; kısa cevaplar
- G6: Present Perfect ile seyahat deneyimleri anlatma
- Tema: seyahat deneyimleri, havalimanı, konaklama, maceralar, yapılacaklar listesi
- Yazma: seyahat deneyimini anlatan e-posta; tatil önerisi; "henüz yapmadıklarım" listesi yazısı
- Konuşma: Have you ever…? röportajı, en ilginç deneyim, seyahat sorunları
- Kümülatif: H1–H5
- Kelime: 92 (B1)

#### Hafta 7 — Present Perfect vs Past Simple, for/since | İş ve meslekler
- G1: for / since
- G2: How long…? + Present Perfect
- G3: Present Perfect vs Past Simple: belirli zaman ↔ belirsiz/süren zaman
- G4: Zaman ifadeleri: this week, recently, so far ↔ last year, in 2020
- G5: Özgeçmiş ve iş deneyimi anlatma
- G6: Karışık uygulama ve iş görüşmesi dili
- Tema: meslekler, iş yeri, iş başvurusu, özgeçmiş, çalışma koşulları
- Yazma: iş başvuru e-postası; eski bir iş arkadaşına e-posta; meslek tanıtımı
- Konuşma: iş görüşmesi soruları, hayalindeki meslek, iş deneyimi anlatma
- Kümülatif: H1–H6 (ağırlık: H2, H6)
- Kelime: 92 (B1)

#### Hafta 8 — Past Continuous, when/while | Hikâye anlatma, olaylar
- G1: Past Continuous yapısı (was/were + -ing)
- G2: Geçmişte belirli bir anda süren eylem
- G3: when + Past Simple (kesilen eylem)
- G4: while + Past Continuous (eşzamanlı eylemler)
- G5: Hikâye arka planı: Past Continuous + Past Simple
- G6: Hikâye anlatımında bağlayıcılar (suddenly, as soon as, eventually)
- Tema: ilginç olaylar, kazalar, şaşırtıcı anlar, hikâyeler, tanıklık
- Yazma: "When I opened the door…" ile başlayan hikâye; olay anlatan e-posta; tanık ifadesi
- Konuşma: resimdeki olayı anlatma, unutulmaz bir anı, "Saat 8'de ne yapıyordun?"
- Kümülatif: H1–H7 (ağırlık: H2)
- Kelime: 92 (B1)

#### Hafta 9 — must, have to, should, can, could | Sağlık, kurallar
- G1: must / mustn't (zorunluluk, yasak)
- G2: have to / don't have to (dışsal zorunluluk, gereklilik yokluğu)
- G3: should / shouldn't (tavsiye)
- G4: can / can't / could (izin, yetenek, geçmiş yetenek)
- G5: must vs have to; mustn't vs don't have to
- G6: Rica ve izin: Could you…? Can I…? May I…?
- Tema: sağlık, hastalık belirtileri, doktor, sağlıklı yaşam, kurallar (okul, iş, trafik)
- Yazma: hasta arkadaşa tavsiye e-postası; kurallar duyurusu; sağlıklı yaşam önerileri
- Konuşma: doktorda belirti anlatma, tavsiye verme, kuralları açıklama
- Kümülatif: H1–H8
- Kelime: 92 (B1)

#### Hafta 10 — Gerund ve infinitive | Hobiler, boş zaman
- G1: Gerund alan fiiller (enjoy, finish, mind, avoid, suggest)
- G2: to-infinitive alan fiiller (want, decide, hope, plan, promise)
- G3: Edat + gerund (interested in doing, good at doing)
- G4: Özne olarak gerund (Swimming is…)
- G5: Amaç bildiren to-infinitive (I went out to buy…)
- G6: like/love/hate + -ing / to; stop/remember/try farkı (giriş)
- Tema: hobiler, spor, boş zaman, kulüpler, yeni beceri öğrenme
- Yazma: kulübe katılma e-postası; hobini anlatan blog yazısı; arkadaşa aktivite önerisi
- Konuşma: hobilerini anlatma, boş zaman tercihleri, birini bir aktiviteye ikna etme
- Kümülatif: H1–H9
- Kelime: 92 (B1)

### B1 TAMAMLAMA (Hafta 11–16)

#### Hafta 11 — Zero ve First Conditional | Çevre, ihtimaller
- G1: Zero Conditional (genel doğrular)
- G2: First Conditional (if + present, will)
- G3: unless, as soon as, when (gelecek zaman bağlaçları)
- G4: First Conditional'da may/might/can
- G5: Zero vs First Conditional
- G6: Uyarılar ve tehditler, çevre sorunlarına çözümler
- Tema: çevre, iklim, geri dönüşüm, enerji, doğa
- Yazma: çevre önerileri e-postası; okul/iş yerine geri dönüşüm önerisi; kısa makale
- Konuşma: çevre sorunu ve çözümü, "Eğer … olursa", ihtimalleri tartışma
- Kümülatif: H1–H10 (ağırlık: H3, H9)
- Kelime: 92 (B1)

#### Hafta 12 — Second Conditional, wish (şimdiki zaman) | Hayaller, kararlar
- G1: Second Conditional yapısı (if + past, would)
- G2: If I were you… (tavsiye)
- G3: First vs Second Conditional (gerçekçi ↔ hayali)
- G4: wish + Past Simple (şimdiki durumdan şikâyet)
- G5: wish + could; would rather (giriş)
- G6: Karar verme ve hayaller üzerine konuşma
- Tema: hayaller, piyango, karar verme, yaşam seçimleri, ideal hayat
- Yazma: "Piyangoyu kazansaydım" hikâyesi; karar konusunda tavsiye e-postası; hayal dünya yazısı
- Konuşma: "Ne yapardın?" soruları, hayaller, ikilemler
- Kümülatif: H1–H11 (ağırlık: H11)
- Kelime: 92 (B1)

#### Hafta 13 — Passive (Present ve Past Simple) | Teknoloji, üretim
- G1: Present Simple Passive (is/are + V3)
- G2: Past Simple Passive (was/were + V3)
- G3: by + yapan; ne zaman by kullanılmaz
- G4: Passive sorular ve olumsuzlar
- G5: Active ↔ Passive dönüşümü
- G6: Süreç anlatımı (How is paper made?)
- Tema: teknoloji, icatlar, üretim süreçleri, akıllı telefonlar, internet
- Yazma: bir icadı anlatan yazı; ürün şikâyet e-postası; üretim sürecini anlatma
- Konuşma: bir cihazı tarif etme, icatlar, teknolojinin etkileri
- Kümülatif: H1–H12 (ağırlık: H6, H7)
- Kelime: 92 (B1)

#### Hafta 14 — Reported Speech (ifadeler ve sorular) | Haberler, medya
- G1: say vs tell; ifadelerin aktarılması
- G2: Zaman kaydırma (backshift)
- G3: Zaman ve yer ifadelerinin değişimi (today → that day …)
- G4: Evet/hayır sorularının aktarılması (if/whether)
- G5: Wh- sorularının aktarılması (soru sırası yok)
- G6: Rica ve emirler (told me to / asked me not to)
- Tema: haberler, gazetecilik, sosyal medya, röportaj, söylentiler
- Yazma: duyduğun haberi arkadaşına aktaran e-posta; röportaj özeti; haber metni
- Konuşma: bir haberi aktarma, röportaj, söylenenleri özetleme
- Kümülatif: H1–H13 (ağırlık: H8)
- Kelime: 92 (B1)

#### Hafta 15 — Defining relative clauses (who, which, that, where) | İnsanları ve yerleri tarif
- G1: who / that (insanlar)
- G2: which / that (nesneler)
- G3: where (yerler), whose (sahiplik)
- G4: Zamirin düşürülmesi (the book (that) I read)
- G5: Tanımlama ve tarif cümleleri
- G6: Relative clause ile cümle birleştirme
- Tema: insanları tarif etme, dış görünüş, kişilik, yerler, ünlüler
- Yazma: bir arkadaşı tanıtan e-posta; sevdiğin bir yeri anlatan blog; kayıp kişi/eşya ilanı
- Konuşma: birini/bir yeri tarif etme, "Bu kim?" tahmin oyunu, tanım verme
- Kümülatif: H1–H14 (ağırlık: H5)
- Kelime: 92 (B1)

#### Hafta 16 — used to / be used to / get used to, sık phrasal verb'ler | Genel tekrar
- G1: used to (geçmiş alışkanlık), didn't use to
- G2: be used to + -ing (alışkın olmak)
- G3: get used to + -ing (alışmak)
- G4: Sık phrasal verb'ler: get up, give up, look for, find out, turn on/off …
- G5: Ayrılabilen/ayrılamayan phrasal verb'ler
- G6: B1 genel tekrar (H5–H15)
- Tema: geçmiş ve şimdi, değişim, yeni bir ülkeye taşınma, alışkanlıklar
- Yazma: "Eskiden ve şimdi" yazısı; yeni şehre alışma e-postası; B1 tekrar yazısı
- Konuşma: çocukluk alışkanlıkları, değişimler, yeni ortama alışma
- Kümülatif: H1–H15 (B1 genel tekrar)
- Kelime: 92 (B1, phrasal verb ağırlıklı)
- **→ 7. gün: B1 SEVİYE SINAVI** (geçme: %70)

### B2 BAŞLANGIÇ (Hafta 17–22)

#### Hafta 17 — Past Perfect Simple ve Continuous, narrative tenses | Biyografi, hikâye
- G1: Past Perfect Simple (had + V3)
- G2: Past Perfect vs Past Simple (olay sırası; by the time, before, after)
- G3: Past Perfect Continuous (had been + -ing)
- G4: Past Perfect Simple vs Continuous
- G5: Narrative tenses: dört geçmiş zamanın birlikte kullanımı
- G6: Biyografi yazımı ve hikâye anlatımı
- Tema: biyografiler, ünlü hayatlar, dönüm noktaları, kısa hikâyeler
- Yazma (B2, 150–190 kelime): hikâye (verilen cümleyle başlayan); biyografi; anı yazısı
- Konuşma: bir biyografiyi özetleme, hayatındaki dönüm noktası, hikâye anlatma
- Kümülatif: H1–H16 (ağırlık: H2, H8)
- Kelime: 100 (B2)

#### Hafta 18 — Future Continuous ve Future Perfect | Kariyer planları
- G1: Future Continuous (will be + -ing)
- G2: Future Perfect (will have + V3), by + zaman
- G3: Future Perfect Continuous (giriş)
- G4: Gelecek zamanların karşılaştırılması (will, going to, continuous, perfect)
- G5: Kibar sorular: Will you be using…?
- G6: Kariyer hedefleri ve uzun vadeli planlar
- Tema: kariyer planları, eğitim, girişimcilik, gelecekte iş dünyası
- Yazma: "10 yıl sonra" makalesi; kariyer planı mektubu; burs başvurusu
- Konuşma: 5 yıllık plan, gelecekte iş dünyası, kariyer tavsiyesi
- Kümülatif: H1–H17 (ağırlık: H3)
- Kelime: 100 (B2)

#### Hafta 19 — Third ve Mixed Conditional, wish/if only (geçmiş) | Pişmanlık, alternatif senaryolar
- G1: Third Conditional (if + had V3, would have V3)
- G2: Third Conditional: olumsuz ve sorular; could have / might have
- G3: Mixed Conditional (geçmiş → şimdi, şimdi → geçmiş)
- G4: wish / if only + Past Perfect (geçmiş pişmanlık)
- G5: wish + would (şikâyet), should have
- G6: Tüm conditional türlerinin karşılaştırılması
- Tema: pişmanlıklar, kararlar, tarih "ya olsaydı", şans ve tesadüf
- Yazma: pişmanlık hikâyesi; "Tarih farklı olsaydı" makalesi; tavsiye mektubu
- Konuşma: geçmiş kararlar, alternatif senaryolar, pişmanlık ifade etme
- Kümülatif: H1–H18 (ağırlık: H11, H12)
- Kelime: 100 (B2)

#### Hafta 20 — İleri passive (perfect/modal passive), have something done | Hizmetler, iş dünyası
- G1: Perfect passive (has been done, had been done)
- G2: Continuous passive (is being done, was being done)
- G3: Modal passive (must be done, should have been done)
- G4: have/get something done
- G5: It is said that… / He is believed to… (bilgi aktaran passive)
- G6: Resmî dilde passive kullanımı
- Tema: hizmetler (tamir, kuaför, kargo), iş dünyası, müşteri hizmetleri, şirketler
- Yazma: resmî şikâyet e-postası; hizmet raporu; şirket tanıtımı
- Konuşma: hizmet talep etme, bir süreci anlatma, şikâyet bildirme
- Kümülatif: H1–H19 (ağırlık: H13)
- Kelime: 100 (B2)

#### Hafta 21 — Non-defining relative clauses, participle clauses | Kültür, sanat
- G1: Non-defining relative clauses (virgüller, that kullanılmaz)
- G2: which ile tüm cümleye gönderme
- G3: Edatlı relative clauses (in which, to whom), whose, whom
- G4: Present participle clauses (-ing)
- G5: Past participle clauses (V3) ve kısaltılmış relative clauses
- G6: Kültür-sanat metinlerinde bilgi yoğun cümleler
- Tema: sanat, müzeler, sinema, müzik, edebiyat, kültürel miras
- Yazma: film/kitap eleştirisi (review); sergi tanıtımı; kültürel etkinlik makalesi
- Konuşma: bir eseri tanıtma, sanat zevkleri, kültürel etkinlik önerme
- Kümülatif: H1–H20 (ağırlık: H15)
- Kelime: 100 (B2)

#### Hafta 22 — Tahmin modal'ları (must have, can't have, might have) | Gizemler, olaylar
- G1: Şimdiki zaman çıkarımı: must / can't / might / could be
- G2: Geçmiş çıkarım: must have done
- G3: can't have / couldn't have done
- G4: might / may / could have done
- G5: should have / needn't have (eleştiri ve gereksizlik)
- G6: Kanıtlara dayalı akıl yürütme
- Tema: gizemler, çözülmemiş olaylar, dedektif hikâyeleri, kayıp eşyalar, bilim gizemleri
- Yazma: gizem hikâyesi; olay hakkında spekülatif makale; tanıklık raporu
- Konuşma: fotoğraftan çıkarım yapma, gizemi çözme, olası açıklamalar
- Kümülatif: H1–H21 (ağırlık: H9)
- Kelime: 100 (B2)

### B2 TAMAMLAMA (Hafta 23–26)

#### Hafta 23 — Bağlaçlar ve söylem belirteçleri | Görüş yazısı, tartışma
- G1: Zıtlık: although / even though / though
- G2: despite / in spite of (+ isim/-ing, the fact that)
- G3: however / nevertheless / on the other hand
- G4: whereas / while; neden-sonuç (therefore, as a result, due to)
- G5: Ekleme ve sıralama (moreover, furthermore, in addition, firstly)
- G6: Görüş yazısı yapısı ve sonuç bağlaçları (to sum up, overall)
- Tema: tartışmalı konular, eğitim, toplum, teknoloji ve etik, görüş bildirme
- Yazma: görüş yazısı (for and against); tartışma makalesi; gazeteye mektup
- Konuşma: görüş savunma, karşı görüşe cevap, artı-eksi tartışma
- Kümülatif: H1–H22
- Kelime: 100 (B2)

#### Hafta 24 — Reporting verbs (suggest, deny, admit, recommend) | E-posta, iş yazışmaları
- G1: verb + to-infinitive (agree, refuse, promise, offer, threaten)
- G2: verb + object + to-infinitive (advise, remind, warn, persuade)
- G3: verb + -ing (deny, admit, suggest, recommend)
- G4: verb + preposition + -ing (apologize for, accuse of, insist on)
- G5: suggest/recommend + that; reporting verbs ile özetleme
- G6: Resmî ve yarı resmî e-posta dili
- Tema: iş yazışmaları, toplantılar, müzakere, şikâyetler, özür ve teklif
- Yazma: resmî e-posta (öneri/şikâyet); toplantı özeti raporu; teklif e-postası
- Konuşma: toplantı özetleme, öneri sunma, müzakere
- Kümülatif: H1–H23 (ağırlık: H14)
- Kelime: 100 (B2)

#### Hafta 25 — Collocation'lar, vurgu yapıları | Akademik İngilizce
- G1: Fiil + isim collocation'ları (make/do/take/have)
- G2: Sıfat + isim ve zarf + sıfat collocation'ları (highly unlikely, strong evidence)
- G3: Cleft sentences (It is … that / What … is …)
- G4: Vurgulu do/does/did; such / so
- G5: Inversion (Never have I…, Not only…, Rarely…)
- G6: Akademik dil: hedging (tend to, appear to), nominalisation
- Tema: akademik İngilizce, araştırma, üniversite hayatı, sunum, bilim
- Yazma: akademik makale (essay); araştırma özeti raporu; öneri raporu
- Konuşma: mini sunum, bir grafiği yorumlama, akademik tartışma
- Kümülatif: H1–H24
- Kelime: 100 (B2)

#### Hafta 26 — Genel tekrar | B2 deneme sınavı
- G1: Zamanlar tekrarı (tüm tense'ler)
- G2: Conditionals ve wish tekrarı
- G3: Passive ve reported speech tekrarı
- G4: Relative / participle clauses tekrarı
- G5: Modal'lar ve bağlaçlar tekrarı
- G6: Key word transformation ve sınav stratejileri
- Tema: genel tekrar, sınav hazırlığı, yaşam boyu öğrenme, gelecek hedefleri
- Yazma: B2 First tipi essay; B2 tipi article/review; B2 tipi e-posta
- Konuşma: B2 First tipi bölümler (kişisel sorular, karşılaştırma, tartışma)
- Kümülatif: H1–H25 (tamamı)
- Kelime: 100 (B2)
- **→ 7. gün: B2 DENEME SINAVI** (B2 First formatına yakın)

## 4. Kelime kuralları

- Toplam ≈ 2500 kelime: A2 ≈ 400 (H1–4), B1 ≈ 1100 (H5–16), B2 ≈ 1000 (H17–26).
- Günde 15–17 yeni kelime (A2/B2 haftaları 17-17-17-17-16-16; B1 haftaları 16-16-15-15-15-15).
- Kelimeler haftanın temasıyla uyumludur; gramer, kelime ve okuma metni aynı tema
  etrafında birbirini destekler.
- Bir kelime programda **yalnızca bir kez** yeni kelime olarak öğretilir.
- Kelimenin seviyesi bulunduğu bandın seviyesindedir (bir alt seviyeden "eksik kalmış"
  kelimeler bant başına en fazla %10).
- B1'den itibaren her hafta phrasal verb ve kalıp ifadeler eklenir (haftada en az 8).
- **Kelime kartı:** İngilizce kelime, Türkçe anlam, kelime türü, CEFR seviyesi,
  Amerikan IPA, örnek cümle + Türkçe çevirisi, kelime ailesi, sık collocation'lar/kalıplar,
  kullanım notu, karıştırılan kelimeler (make/do, say/tell…), telaffuz ipucu ve butonu.
- **Bağlam:** her günün kelimeleri önce kısa bir diyalog veya metin içinde verilir.
- **SM-2:** Bilmiyorum (q=1) / Zor (q=3) / Kolay (q=5).

## 5. Egzersiz türleri

| Beceri | Türler |
| --- | --- |
| Kelime | kart çevirme, TR→EN ve EN→TR eşleştirme, cümlede boşluk doldurma, dinleyip yazma |
| Gramer | boşluk doldurma, çoktan seçmeli, karışık kelimelerle cümle kurma, hatalı cümleyi düzeltme, key word transformation (H11 ve sonrası) |
| Okuma | doğru/yanlış, başlık eşleştirme, metinden kelime anlamı çıkarma, çoktan seçmeli |
| Dinleme | metin sesli okunur (normal/yavaş), anlama soruları, dikte |
| Yazma | A2: ≈50 kelime mesaj/not · B1: ≈100 kelime e-posta/hikâye · B2: 150–190 kelime görüş yazısı/makale; her ödevde model cevap, kontrol listesi, öz değerlendirme; opsiyonel yapay zekâ geri bildirimi |
| Konuşma | cümle tekrar (telaffuz kontrolü), soruya sesli cevap, durum/resim anlatma, B2'de görüş bildirme |

Her sorunun doğru cevabı ve kısa Türkçe açıklaması vardır.

## 6. Okuma/dinleme metin uzunlukları

| Bant | Okuma | Dinleme |
| --- | --- | --- |
| A2 (H1–4) | 120–180 kelime | 80–130 kelime |
| B1 (H5–16) | 180–280 kelime | 120–200 kelime |
| B2 (H17–26) | 280–400 kelime | 180–280 kelime |

Metinlerdeki kelimelerin ≈ %90'ı o güne kadar öğretilmiş veya daha alt seviyedendir
(kalite kontrol bunu ölçer; özel isimler hariç).

## 7. Sınavlar

| Sınav | Zaman | Bölümler | Süre |
| --- | --- | --- | --- |
| Seviye tespit | İlk açılış | Kelime, gramer, okuma, dinleme (A1–B1 karışık, 30 soru) | ≈ 15 dk |
| Haftalık test | Her haftanın 7. günü | Kelime, gramer, okuma, dinleme (%20 kümülatif) — 20 soru | ≈ 20 dk |
| A2 sınavı | H4 / 7. gün | Kelime, gramer, okuma, dinleme, yazma, konuşma | ≈ 45 dk |
| B1 sınavı | H16 / 7. gün | B1 Preliminary benzeri bölümler | ≈ 60 dk |
| B2 deneme | H26 / 7. gün | B2 First benzeri: Reading & Use of English, Writing, Listening, Speaking | ≈ 75 dk |

- Sonuçlar beceri bazlı puanlanır: kelime, gramer, okuma, dinleme, yazma, konuşma.
- Yazma bölümü kontrol listesi + öz değerlendirme ile (API anahtarı varsa yapay zekâ ile)
  puanlanır; konuşma bölümü konuşma tanıma eşleşmesi + öz değerlendirme ile puanlanır.
- Seviye sınavında %70 altı → sonraki seviye kilitli; zayıf konulara göre özel tekrar
  planı; plan tamamlanınca sınav tekrar alınabilir.
