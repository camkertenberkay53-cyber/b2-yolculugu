# İçerik kaynakları (DSL)

Uygulamadaki tüm öğrenme içeriği bu klasördeki düz metin dosyalarından üretilir ve
`npm run content:build` ile `src/content/generated/` altına JSON olarak derlenir.
`npm run qc` kalite kontrolünü çalıştırır ve `content/qc-report.md` raporunu yazar.
Tek referans: kök dizindeki `curriculum.md`.

## Hafta dosyası: `weeks/wNN.md`

```
@week 1

=== DAY 1
--- words
en | tr | pos | level | example | example TR | family (; ile) | collocations (; ile)
--- grammar 1 | Başlık
Türkçe anlatım (hafif markdown):
## Ara başlık
- madde
**kalın**
> İngilizce örnek. — Türkçe çevirisi
--- exercises
mcq | Soru ___ | *doğru / yanlış / yanlış | Türkçe açıklama
--- reading | Başlık          (tek günlerde; çift günlerde: --- listening | Başlık)
Paragraf 1 ...

Paragraf 2 ...
--- questions
tf | İfade | T | açıklama
--- writing | email | Başlık  (tek günler)   veya   --- speaking | answer | Başlık (çift günler)

=== EXTRA
--- exercises        (her satır: tip@parça, örn. gap@3)
--- reading | ... / --- listening | ... + --- questions
--- writing ... / --- speaking ...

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

### Kelime satırı

| Alan | Açıklama |
| --- | --- |
| pos | n, v, adj, adv, prep, conj, pron, det, num, int, phr (kalıp ifade), pv (phrasal verb) |
| level | A1, A2, B1, B2, C1 |
| family | `decision (n); decisive (adj)` ya da `-` |
| collocations | `make a decision; decide to do` ya da `-` |

### Alıştırma satırları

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

Tipten sonra `@3` → aynı haftanın 3. gramer bölümü; `#g02.4` → başka bir konu.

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

## Sınav dosyası: `exams/<id>.md`

```
@exam level-a2 | A2 Seviye Sınavı | level | 4 | 45 | 70
=== INTRO
Türkçe açıklama
=== SECTION vocab | Kelime
--- exercises
...
```
