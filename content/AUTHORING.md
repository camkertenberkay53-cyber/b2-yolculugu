# İçerik yazım rehberi (yazarlar ve yardımcı ajanlar için)

Bu rehber, bir haftanın içeriğini yeni "öğretmen" formatında yazmanın kurallarını
toplar. Biçim (DSL) ayrıntıları `content/README.md` dosyasındadır; kapsam ve sıra
`curriculum.md` dosyasındaki ilgili haftadır. **Altın standart örnek:**
`content/drafts/w01/d1.md` (kullanıcının onayladığı ders). Her gün bu derinlikte,
bu tonda ve bu yapıda olmalı.

## 1. Değişmez kurallar

1. **Özgünlük:** Bütün metinler, cümleler ve sorular sana ait olmalı. Ders kitabından,
   sınav kitabından ya da web sitesinden kopyalama yok.
2. **Amerikan İngilizcesi:** yazım (color, center, organize, traveled), kelime seçimi
   (apartment, vacation, movie, cell phone, fall, store, soccer, math, mom, line, trash),
   kullanım (on the weekend, in the hospital, Mr./Mrs./Dr. noktalı, "have" tercihi
   "have got" yerine), IPA (/oʊ/, /ɑ/, /ɝ/, /ɚ/, flap t), para birimi dolar. QC hepsini
   denetler.
3. **Doğallık:** Her İngilizce cümle, anadili İngilizce olan bir Amerikalının gerçekten
   kuracağı bir cümle olmalı. Kuralı göstermek için uydurulmuş yapay cümle yok
   ("It cooks fast" gibi). Doğal kalıplar kullan: *take a shower, sleep during the day,
   on the weekend, go grocery shopping*.
4. **Türkçe:** Açıklamalar sıcak, net, "sen" diliyle; bir öğretmenin sınıfta anlatışı
   gibi. Türkçe karakterler doğru (ç, ğ, ı, ö, ş, ü, İ). Çeviriler doğal Türkçe.
5. **Doğruluk:** Gramer bilgisi kesin doğru olmalı; emin olmadığın istisnayı yazma.
   Her alıştırmanın tek bir tartışmasız doğru cevabı olsun (gap/fix için kabul
   edilebilir alternatifleri `;` ile ekle: contractions, iki doğru sıra…).
6. **Seviye:** Örnek ve metinlerdeki kelimeler haftanın bandına uygun; QC okuma/dinleme
   metinlerinde bilinen kelime oranını (%90) ölçer.
7. **Açıklamalar öğretici olmalı:** Her alıştırma açıklaması *neden* doğru olduğunu tam bir Türkçe
   cümleyle anlatır. QC uyarısını susturmak için anlamsız dolgu cümleler ("Bu yüzden doğru cevap bu.")
   ya da "Yasak → must not." gibi kısaltmalar yazma.
8. **Ayraç tuzağı:** mcq/vic/heading seçeneklerinde " / " ayraçtır; seçenek metninde
   " / " kullanma. Alanlarda "|" kullanma.

## 2. Bir günün parçaları (sırayla)

### 2.1 Kelimeler (`--- words`)
- Bandın günlük sayısı: A2 ve B2 haftaları 17,17,17,17,16,16; B1 haftaları 16,16,15,15,15,15.
- Seviye: haftanın bandı (A2/B1/B2); en fazla %10 bir alt seviye. B1'den itibaren haftada ≥8
  phrasal verb / kalıp (pos `pv`/`phr`).
- 12 alan: `en | tr | pos | level | örnek | örnek TR | aile | kalıplar | ipa | kullanım | karıştırma | telaffuz`
  - **ipa:** Amerikan IPA, ör. `/ˈæpəl/`, `/ˈwɔːtɚ/`.
  - **kullanım:** 1–2 cümle Türkçe: hangi bağlamda, hangi kalıpla, resmî mi gündelik mi.
  - **karıştırma:** Türklerin karıştırdığı kelimeyle farkı (make/do, say/tell, borrow/lend,
    fun/funny, bored/boring, job/work…). Günde en az 2–3 kelimede dolu, diğerlerinde `-`.
  - **telaffuz:** Türkçe ipucu: vurgulu hece (BÜYÜK harfle gösterebilirsin), zor ses,
    Türklerin tipik hatası. "Sessiz harfi yutma", "th dişler arası" gibi somut.
- Örnek cümle kelimeyi içermeli ve doğal olmalı.

### 2.2 Bağlam (`--- context | Başlık`)
- Günün kelimelerinin **hepsini** (en az %80) kullanan, temaya uygun, 10–18 satırlık doğal bir
  diyalog (2 kişi) ya da kısa metin. Her satır `Ad: English — Türkçe`.

### 2.3 Gramer dersi (`--- grammar n | Başlık` + `--- exercises`)
Başlık curriculum.md'deki o günün G-bölümüyle örtüşmeli. **10 bölümün hepsi**, altın
standarttaki sırayla ve derinlikte:

| Bölüm | Ne yazılır |
| --- | --- |
| `@intro` | Gerçek hayattan bir sahne + 3–4 örnek + "Bu derste öğreneceklerin" listesi + kısa öğretmen notu |
| `@use` | Her kullanım `## 1. Başlık` altında, kısa Türkçe açıklama + **en az 2 örnek** |
| `@check` | 2–3 soru (mcq/gap/tf), `@use`'dan sonra |
| `@form#…` | Tablolar: olumlu / olumsuz / soru / kısa cevap, **tüm şahıslar**; yazım ve telaffuz kuralları tabloyla; `!!` uyarı; gerekiyorsa ikinci `@form` ekranı |
| `@check` | 2–3 soru, yapıdan sonra |
| `@turkish` | Türkçe düşününce nerede yanılırız: 3–4 madde, ✗/✓ ve örneklerle, gerekirse TR/EN sıra tablosu |
| `@mistakes` | **≥5** (ideal 6–8) tipik Türk hatası: `## Hata n: …`, `✗ …` ve `✓ … — neden` |
| `@tips` | Signal words çip satırı (`~ a ; b ; c`), zarf/kelime yeri tablosu, istisnalar, düzensizler |
| `@examples` | **≥12** (ideal 14) doğal, temaya bağlı örnek; her biri `> English — Türkçe` |
| `@check` | 2–3 soru, örneklerden sonra (`mcq>turkish` gibi farklı bölümlere işaret edebilir) |
| `@contrast` | Karıştırılan konu(lar)la tablo + örnek: önceki haftalarla ya da sonraki konuyla bağlantı |
| `@summary` | 6–8 maddelik özet kartı (Notlarım'a kaydedilir) |

- QC sınırları: ≥30 örnek cümle (`>` + `✓`), tahmini süre ≥10 dk (hedef 13–18 dk;
  `--verbose` ile görürsün), her `>` satırı Türkçe çevirili.
- **Alıştırmalar:** en az 8 (ideal 10), en az 3 tip (gap, mcq, fix, order…), **her biri
  `>bölüm`** ile anlatımdaki ilgili ekrana bağlı (`gap>yazim`, `fix>mistakes`, `mcq>use`).
  Açıklamalar Türkçe ve öğretici (neden doğru?).
- Önceki haftaların konularına `@contrast` ve `@tips` içinde atıf yap ("1. haftada
  gördüğümüz Present Simple'dan farkı…"); yeni konuyu eskisiyle bağla.

### 2.4 Strateji dersi (`--- strategy | Başlık`)
- Tek günler okuma, çift günler dinleme stratejisi. `@strategy` bölümü (+ isteğe bağlı
  ikinci `@strategy`/`@note`/`@check`): stratejinin ne olduğu, 3 adımda nasıl uygulanacağı,
  **o günün metninden** en az 2 örnek (`> English — Türkçe`), "Bugünkü metin için" görev
  kutusu. ≥150 kelime.
- Stratejiler haftalar boyunca çeşitlensin (aşağıdaki listeden; önceki haftalarda
  kullanılanları `grep -h "^--- strategy" content/weeks/*/*.md content/drafts/*/*.md`
  ile kontrol et, aynı başlığı tekrarlama; aynı stratejinin ileri seviye uygulaması olabilir):
  - Okuma: tahmin (başlık/ilk cümle), skimming (ana fikir), scanning (belirli bilgi),
    bilinmeyen kelimeyi bağlamdan çıkarma, zamir/gönderim (it, they, this),
    paragrafın konu cümlesi, bağlaçlarla akışı izleme (but, however, so), olgu ve görüş,
    yazarın amacı ve tonu, zaman çizelgesi çıkarma, karşılaştırma tablosu, çıkarım yapma
    (inference), başlık eşleştirme, eş anlamlıyla soru-metin eşleştirme, not alarak okuma,
    akademik metinde hedging, grafik/sayı okuma…
  - Dinleme: dinlemeden önce soruları okuma, anahtar kelime dinleme, sayılar/tarihler,
    konuşmacının tutumu (tonlama), bağlantılı konuşma (gonna, wanna, linking), zayıf
    biçimler (/ə/), flap t (water, better), not alma, sinyal kelimeler (first, then,
    finally), tekrar ve düzeltmeler (I mean…), ana fikir vs ayrıntı, dikte teknikleri,
    duygu ve ima, aksan farkları…

### 2.5 Okuma / dinleme metni
- Mod gün paritesine göre (tek: reading, çift: listening). Uzunluk: A2 okuma 120–180,
  dinleme 80–130; B1 180–280 / 120–200; B2 280–400 / 180–280 kelime. Okumada 4–6,
  dinlemede 4–7 soru (dinlemede bir `dict`). Haftanın grameri ve günün kelimeleri (≥4) metinde.

### 2.6 Yazma dersi + görevi (tek günler)
`--- writing-lesson | Başlık`: `@structure` (metin türünün bölümleri tabloyla),
`@phrases` (≥5 kalıp cümle `> EN — TR`, başlıklarla gruplu), `@linkers` (≥4 bağlaç tablo +
örnek), `@analysis` (**o günün model cevabının** satır satır açıklamalı analizi + "Ne
öğrendik?" listesi), isteğe bağlı `@mistakes`/`@check`. ≥320 kelime. Sonra `--- writing`.
Kelime aralıkları: A2 35–70, B1 80–130, B2 140–190. Model cevap aralığın içinde.

### 2.7 Konuşma & telaffuz dersi + görevi (çift günler)
`--- speaking-lesson | Başlık`: `@sound` (telaffuz konusu: ağız/dil konumu, Türkçeyle
karşılaştırma, minimal pair tablosu, Amerikan aksanı ipuçları), `@drill` (≥6–8
`> English — Türkçe` dinle-tekrar et satırı, kolaydan zora), `@phrases` (o günkü konuşma
görevi için ≥4 günlük kalıp). ≥220 kelime. Sonra `--- speaking` görevi.

**Telaffuz takvimi** (her hafta 3 konuşma günü; sırayla izle):

| Hafta | Gün 2 | Gün 4 | Gün 6 |
| --- | --- | --- | --- |
| 1 | -s sonu: /s/ /z/ /ɪz/ | th: /θ/ ve /ð/ | Soru tonlaması (Wh- iniş, Yes/No çıkış) |
| 2 | -ed sonu: /t/ /d/ /ɪd/ | /ɪ/ – /iː/ (ship/sheep) | was/were zayıf biçimleri |
| 3 | going to → gonna, want to → wanna | /w/ – /v/ | will'in kısaltması ('ll) |
| 4 | /æ/ – /e/ (bad/bed) | can /kən/ – can't /kænt/ | Sayılar: -teen / -ty vurgusu |
| 5 | Karşılaştırma: -er /ɚ/, than /ðən/ | Kelime vurgusu (2 heceli) | Cümle vurgusu |
| 6 | have/has zayıf biçim | Amerikan r /ɹ/ ve /ɝ/ | /ʌ/ – /ɑ/ (cup/cop) |
| 7 | for/since zayıf biçim, linking | /ʃ/ – /tʃ/ (ship/chip) | Flap t (water, better) |
| 8 | was/were + -ing ritmi | Ünsüz kümeleri (str-, -sts) | Hikâye anlatımında tonlama |
| 9 | must/should/can zayıf biçim | /ʊ/ – /uː/ (full/fool) | Kibar ricalarda tonlama |
| 10 | -ing /ɪŋ/ (n değil) | /h/ sesi ve düşen h | Vurgu ile anlam değişimi |
| 11 | Bağlantılı konuşma: ünsüz+ünlü | Schwa /ə/ | if cümlelerinde tonlama |
| 12 | would /wəd/, 'd | /ŋ/ – /n/ | Diller arası tuzaklar (comfortable, vegetable) |
| 13 | Edilgen: was/were + V3 ritmi | Sessiz harfler (knife, write) | Haber dili okuma |
| 14 | Aktarılan sözde ritim | Tarih ve sayılar | Soru türlerinde tonlama |
| 15 | who/which/that zayıf biçim | Bileşik isim vurgusu | Duraklama ve anlam grupları |
| 16 | used to /ˈjuːstə/ | Phrasal verb vurgusu | Genel tekrar: en zor sesler |
| 17 | had /həd/, 'd | Kelime ailelerinde vurgu kayması (PHOtograph, phoTOGraphy) | Hikâyede gerilim tonlaması |
| 18 | will have /ˈwɪləv/ | Tarih/saat ifadeleri | Sunum açılış cümleleri |
| 19 | would have → would've /ˈwʊdəv/ | Duygu tonlaması (pişmanlık) | Vurgulu yardımcı fiil (I DID call) |
| 20 | Edilgen modal ritmi | Resmî telefon konuşması | Sayı ve yüzde okuma |
| 21 | Ara cümlelerde tonlama (non-defining) | Sanat kelimeleri vurgusu | Kibar fikir belirtme |
| 22 | must have /ˈmʌstəv/, can't have | Tahmin tonlaması (maybe…) | Hızlı konuşmada kısalmalar |
| 23 | Söylem belirteçlerinde duraklama | Karşıt vurgu (contrastive stress) | Tartışmada söz alma |
| 24 | Rapor fiillerinde vurgu | E-posta okuma ve resmî ton | İş görüşmesi cevapları |
| 25 | Akademik kelimelerde vurgu | Collocation'larda ritim | Sunum: vurgu ve hız |
| 26 | Genel tekrar: ünlüler | Genel tekrar: ünsüzler | Genel tekrar: ritim ve tonlama |

## 3. EXTRA ve TEST
- **EXTRA:** ≥80 alıştırma (6 bölümün hepsinden; `tip@n` ve mümkünse `>bölüm`),
  ≥12 metin (yarısına yakını dinleme), ≥6 yazma, ≥6 konuşma görevi.
- **TEST:** vocab / grammar / reading / listening bölümleri, ≥20 soru; 2. haftadan
  itibaren ≥3 kümülatif gramer sorusu (`mcq#g01.3` gibi önceki haftalardan).
- 4., 16. ve 26. haftalarda haftalık test yerine seviye sınavı vardır (TEST bölümü
  yazılmaz; sınav `content/exams/level-*.md`).

## 4. Çalışma ve doğrulama
- Dosyalar: `content/drafts/wNN/00-week.md` (`@week N`), `d1.md` … `d6.md`, `extra.md`,
  `test.md`. Yalnızca kendi klasöründe çalış; başka dosyaya dokunma; git commit yapma.
- Her günden sonra doğrula:
  `cd /home/user/b2-yolculugu && npx tsx scripts/qc/run.ts --draft content/drafts/wNN --week N --verbose`
  Bitirdiğinde **0 hata** olmalı; uyarıları da mümkün olduğunca temizle (özellikle
  BrE uyarıları: film→movie, shop→store, holiday→vacation, flat→apartment; "towards" →
  "toward").
- Eski formatta yazılmış kaynak varsa (`content/drafts/eski-format/wNN.md`) kelimeleri,
  alıştırmaları, metinleri ve görevleri yeniden kullanabilirsin: Amerikan İngilizcesine
  çevir, eksik alanları ekle, alıştırmalara `>bölüm` ekle. Gramer anlatımını ise yeni
  10 bölümlü formatta baştan yaz.
