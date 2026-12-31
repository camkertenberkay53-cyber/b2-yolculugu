# İngilizce Öğren A2 - B2

İngilizce **A2 → B2** için 26 haftalık (≈6 ay), tamamen çevrimdışı çalışan mobil öğrenme
programı. Telefonda görünen adı **İngilizce A2-B2**. React Native + Expo (TypeScript),
Android ve iOS. Paket adı / bundle id: `com.b2yolculugu.app`.

- Müfredat (tek referans): [`curriculum.md`](curriculum.md)
- İçerik kaynakları ve yazım kuralları: [`content/README.md`](content/README.md)
- Kalite kontrol raporu: [`content/qc-report.md`](content/qc-report.md)
- Mağaza metinleri ve gizlilik politikası: [`docs/store/`](docs/store), [`docs/privacy-policy.md`](docs/privacy-policy.md)

## Kurulum (Android)

1. Telefonda [en son sürümün sayfasını](../../releases/latest) aç.
2. **Assets** bölümünden `ingilizce-a2-b2-vX.Y.Z-….apk` dosyasını indir.
3. İndirilen APK'yı aç. Android, bilinmeyen kaynaklardan yükleme izni isterse yalnızca
   kullandığın tarayıcı için bu izni etkinleştir.
4. **Yükle / Güncelle**'ye dokun. Güncellemeden önce **Ayarlar → Yedekle** ile ilerlemeni
   yedeklemen önerilir.

Yeni sürümler aynı paket adıyla eskisinin üzerine kurulur; ilerleme korunur.

## Geliştirme

Gereksinimler: Node.js 22 ve npm.

```bash
npm ci
npm run typecheck      # TypeScript
npm test               # birim testleri (SM-2, kilitler, sınav puanı …)
npm run content:build  # content/*.md → src/content/generated/*.json
npm run qc             # içerik kalite kontrolü
npx expo run:android   # cihazda/emülatörde geliştirme derlemesi
```

## Derleme ve sürüm yayınlama

- **Kontroller:** her push'ta `.github/workflows/checks.yml` typecheck, test ve içerik
  kalite kontrolünü çalıştırır (APK derlemez).
- **Android APK:** yalnızca bir GitHub Release **yayınlandığında**
  `.github/workflows/android.yml` release APK'yı derler ve o Release'e ekler. Yeni sürüm için:
  1. `app.json` → `expo.version` ve `android.versionCode` değerlerini artır.
  2. İstersen `docs/release-notes/vX.Y.Z.md` yaz.
  3. GitHub → Releases → *Draft a new release* → `vX.Y.Z` etiketini oluştur ve yayımla.
- **iOS:** EAS Build (`eas.json`); henüz bir EAS projesine bağlı değil.
- **Repo temizliği:** `.github/workflows/repo-cleanup.yml` elle çalışır; varsayılan olarak
  yalnızca listeler, `SIL` onayı verilirse silme işlemi yapar.

## Lisans ve üçüncü taraf içerikler

Bu depodaki özgün proje kodu ve tarafımdan oluşturulan özgün materyaller MIT Lisansı
altındadır. Üçüncü taraf veri kümeleri ve bileşenler kendi lisanslarına ve atıf
koşullarına tabidir; bunlar proje lisansıyla yeniden lisanslanmaz. Ayrıntılar için
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) dosyasına bakın.

## Kaynak atıfları

- The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign
  Studies (`reference/`, kalite kontrolde bağımsız seviye doğrulaması için).
- Octanove Vocabulary Profile C1/C2 (CC BY-SA 4.0).
