# İçerik kaynakları (DSL)

Uygulamadaki tüm öğrenme içeriği bu klasördeki düz metin dosyalarından üretilir ve
`npm run content:build` ile `src/content/generated/` altına JSON olarak derlenir.
`npm run qc` kalite kontrolünü çalıştırır ve `content/qc-report.md` raporunu yazar
(`npm run qc -- --week 3` yalnızca bir haftayı, `--verbose` ayrıntıları gösterir).
Tek referans: kök dizindeki `curriculum.md`.

**Dil standardı: Amerikan İngilizcesi** (color, center, organize, traveled, apartment,
vacation, movie, cell phone, fall, on the weekend, in the hospital, Mr./Mrs., IPA /oʊ/ /ɑ/ /ɝ/).
QC, İngiliz yazım/kelime/IPA kullanımını hata olarak raporlar. Bir satırda bilerek
İngiliz İngilizcesinden söz ediliyorsa (ör. "İngiliz İngilizcesinde *colour*") o satır
kontrol dışı kalır.

**Doğallık:** Bütün örnek cümleler, anadili İngilizce olan birinin gerçekten kuracağı
doğallıkta olmalı. Yalnızca kuralı göstermek için uydurulmuş yapay cümleler
("It cooks fast" gibi) kullanılmaz. Kalıplar doğal olmalı ("sleep during the day",
"take a shower", "on the weekend").

## Hafta klasörü: `weeks/wNN/`

Bir hafta tek dosya (`wNN.md`) ya da klasör (`wNN/*.md`) olabilir. Klasördeki dosyalar ad
sırasıyla birleştirilir. Önerilen düzen:

```
weeks/w01/00-week.md    → yalnızca "@week 1"
weeks/w01/d1.md … d6.md → "=== DAY n" ile başlar
weeks/w01/extra.md      → "=== EXTRA"
weeks/w01/test.md       → "=== TEST" + "=== SECTION …"
```

## Bir gün (`=== DAY n`)

Blok sırası (her blok zorunlu):

```
=== DAY 1
--- words                       günün 15–17 kelimesi (12 alanlı satırlar)
--- context | Başlık            kelimeler bağlam içinde (diyalog ya da metin)
--- grammar 1 | Başlık          gramer konu anlatımı (10 bölüm, aşağıda)
--- exercises                   en az 8 alıştırma, hepsi ">bölüm" referanslı
--- strategy | Başlık           okuma/dinleme strateji mini dersi
--- reading | Başlık            (tek günler)  veya  --- listening | Başlık (çift günler)
--- questions
--- writing-lesson | Başlık     (tek günler) yazma dersi
--- writing | kind | Başlık     (tek günler) yazma görevi
--- speaking-lesson | Başlık    (çift günler) konuşma & telaffuz dersi
--- speaking | kind | Başlık    (çift günler) konuşma görevi
```

### Kelime satırı (12 alan, `|` ile)

```
en | tr | pos | level | örnek | örnek TR | aile (;) | kalıplar (;) | ipa | kullanım | karıştırma | telaffuz
```

| Alan | Açıklama |
| --- | --- |
| pos | n, v, adj, adv, prep, conj, pron, det, num, int, phr (kalıp), pv (phrasal verb) |
| level | A1, A2, B1, B2, C1 |
| ipa | **Amerikan** IPA, eğik çizgiyle: `/ˈbækˌɡraʊnd/`. ɒ, əʊ, ɪə, eə, ʊə, ɜː kullanılmaz (→ ɑ, oʊ, ɪr, er, ʊr, ɝ) |
| aile | `decision (n); decisive (adj)` ya da `-` |
| kalıplar | sık kullanılan kalıp/collocation'lar: `make a decision; decide to do` ya da `-` |
| kullanım | Türkçe kullanım notu: nerede, nasıl, hangi kalıpla kullanılır (en az 1 tam cümle) |
| karıştırma | Karıştırılan kelime(ler) ile farkı, Türkçe: `make ≠ do: …` ya da `-` (günde en az 2 kelimede dolu) |
| telaffuz | Türkçe telaffuz ipucu: vurgu, zor ses, Türklerin hatası (`"th" dişler arasında…`) |

### Bağlam (`--- context | Başlık`)

Her satır bir cümle: `Konuşan: English — Türkçe` (diyalog) ya da `English — Türkçe` (metin).
En az 6 satır; günün kelimelerinin **en az %80'i** (hedef: hepsi) geçmeli. Uygulama bu
kelimeleri vurgular, satırları seslendirir.

```
--- context | Yeni komşu
Emma: Hi! Are you our new neighbor? — Merhaba! Yeni komşumuz sen misin?
Deniz: Yes, I just moved into apartment 4B. — Evet, 4B dairesine yeni taşındım.
```

## Ders metni (gramer, strateji, yazma, konuşma dersleri)

Ders gövdesi `@bölüm` satırlarıyla ekranlara ayrılır; **her bölüm bir ekrandır** ve
uygulamada sırayla numaralanır.

```
@kind                 varsayılan başlıkla
@kind | Başlık        özel başlıkla
@kind#kimlik | Başlık  alıştırmaların ">kimlik" ile işaret edeceği özel kimlik
```

Aynı türden ikinci bölümün kimliği otomatik `form-2`, `check-2`… olur.

### Gramer dersi: 10 zorunlu bölüm türü

| Tür | Varsayılan başlık | İçerik (QC kuralı) |
| --- | --- | --- |
| `intro` | Giriş | Gerçek hayattan bir sahne, örnekler, "bu derste öğreneceklerin" (ilk bölüm olmalı) |
| `use` | Ne zaman kullanılır? | Her kullanım ayrı `## 1. Başlık` altında, **her biri ≥2 örnek** (en az 2 kullanım) |
| `form` | Yapı | Olumlu/olumsuz/soru/kısa cevap tabloları, tüm şahıslar (≥4 tablo satırı) |
| `turkish` | Türkçe ile karşılaştırma | Türkçe düşününce yapılan yanlışlar (≥3 örnek ya da ✗/✓) |
| `mistakes` | Sık yapılan hatalar | ≥5 `✗` satırı, her birine `✓` karşılığı |
| `tips` | İpuçları ve istisnalar | Signal words (çip satırı `~ a ; b`), istisnalar, düzensizler (≥4 öğe) |
| `examples` | Örnek cümleler | **≥12** `> English — Türkçe` örnek |
| `check` | Anladın mı? | 2–3 soruluk mini kontrol (dersin içinde **en az 2 kutu**, bölümlerin arasına) |
| `summary` | Özet kartı | ≥5 madde (Notlarım'a kaydedilir) |
| `contrast` | Benzer konularla farkı | Karıştırılan konularla karşılaştırma (tablo/örnek ≥3) |

Ayrıca: dersin tamamında ≥30 örnek cümle (`>` ve `✓`), her `>` satırı Türkçe çevirili,
tahmini okuma süresi ≥10 dk (≈200 kelime/dk + örnek başına 5 sn + mini soru başına 20 sn).

### Strateji / yazma / konuşma dersleri

| Blok | Zorunlu bölümler | QC |
| --- | --- | --- |
| `--- strategy \| Başlık` | `@strategy` (+ isteğe `@check`, `@note`) | ≥150 kelime, ≥2 örnek |
| `--- writing-lesson \| Başlık` | `@structure`, `@phrases`, `@linkers`, `@analysis` (+ `@mistakes`, `@check`…) | ≥320 kelime; ≥5 kalıp cümle, ≥4 bağlaç, açıklamalı model analiz |
| `--- speaking-lesson \| Başlık` | `@sound`, `@drill`, `@phrases` | ≥220 kelime; ≥6 dinle-tekrar et satırı, ≥4 günlük kalıp |

### Ders metni biçimlendirmesi

| Satır | Görünüm |
| --- | --- |
| `## 1. Alışkanlıklar` | numaralı başlık (kullanım başlıkları) |
| `## Başlık` / `### Alt başlık` | başlık |
| `> I work at home. — Evde çalışırım.` | sesli örnek kartı (normal + yavaş) |
| `✗ He work here. — he ile fiile -s gelir` | kırmızı ✗ kutusu (açıklama isteğe bağlı) |
| `✓ He works here.` | yeşil ✓ kutusu (seslendirilebilir) |
| `!! metin` | ⚠ Dikkat kutusu |
| `?? metin` | 💡 Öğretmen notu |
| `~ every day ; usually ; on Mondays` | çipler (signal words) |
| `\| a \| b \|` | tablo (ilk satır başlık) |
| `- madde`, `1. madde` | liste |
| `**kalın**`, `*eğik*`, `==vurgu==` | satır içi |

### Mini kontrol (`@check`)

Bölüm gövdesi alıştırma satırlarıdır (yalnızca `mcq`, `gap`, `tf`). Yanlış cevapta
"Konuya dön" bağlantısı varsayılan olarak **kontrolden hemen önceki** bölüme gider;
başka bir bölüm için `mcq>form-2 | …` yazılır.

## Alıştırma satırları

| Tip | Biçim |
| --- | --- |
| mcq | `mcq \| soru \| *doğru / seçenek / seçenek \| açıklama` |
| gap | `gap \| ___ içeren cümle \| cevap ; alternatif \| açıklama` |
| order | `order \| doğru cümle ; alternatif sıra \| açıklama` (kelimeler uygulamada karıştırılır) |
| fix | `fix \| hatalı cümle \| doğru cümle ; alternatif \| açıklama` |
| kwt | `kwt \| ilk cümle \| ANAHTAR \| ___ içeren ikinci cümle \| cevap ; alternatif \| açıklama` (11. haftadan itibaren) |
| tf | `tf \| ifade \| T veya F \| açıklama` |
| heading | `heading \| paragraf no \| *başlık / başlık / başlık \| açıklama` |
| vic | `vic \| metindeki kelime \| *Türkçe anlam / ... \| açıklama` |
| dict | `dict \| metinden bir cümle \| açıklama` (yalnızca dinlemede) |

Tip başlığına ekler: `@3` → aynı haftanın 3. gramer bölümü; `#g02.4` → başka bir konu;
`>bölüm` → "Konuya dön" hedefi (o konunun dersindeki bölüm kimliği). Sıra: `gap@3>mistakes`.
**Günün çekirdek gramer alıştırmalarının hepsinde `>bölüm` zorunludur.**

### Yazma bloğu

```
--- writing | email | Başlık
task: İngilizce görev
tr: Türkçe açıklama
words: 80-120
model:
Model cevap (çok satırlı)
checklist:
- madde
```

Türler: message, note, email, story, essay, article, review, report, letter, blog.

### Konuşma bloğu

```
--- speaking | repeat | Başlık        (repeat / answer / describe / opinion)
tr: Türkçe yönerge
items:
- cümle ya da soru
model:
Model cevap (repeat dışında zorunlu)
phrases:
- faydalı kalıp
```

## EXTRA ve TEST

```
=== EXTRA
--- exercises        (her satır: tip@parça, örn. gap@3>form; ≥80, 6 parçanın hepsi)
--- reading | ... / --- listening | ... + --- questions   (≥12 metin)
--- writing ... / --- speaking ...                         (≥6 + ≥6)

=== TEST
=== SECTION vocab | Kelime
--- exercises
=== SECTION grammar | Gramer
--- exercises        (önceki haftalar için tip#g03 veya tip#g03.2)
=== SECTION reading | Okuma
--- reading | Başlık
--- questions
=== SECTION listening | Dinleme
--- listening | Başlık
--- questions
```

## Sınav dosyası: `exams/<id>.md`

```
@exam level-a2 | A2 Seviye Sınavı | level | 4 | 45 | 70
=== INTRO
Türkçe açıklama
=== SECTION vocab | Kelime
--- exercises
...
```
