# İngilizce Öğren A2 - B2

İngilizce **A2 → B2** için 26 haftalık (≈6 ay), tamamen çevrimdışı çalışan mobil öğrenme
programı. Telefonda görünen adı **İngilizce A2-B2**. React Native + Expo (TypeScript),
Android ve iOS. Paket adı / bundle id: `com.b2yolculugu.app`.

- Müfredat (tek referans): [`curriculum.md`](curriculum.md)
- İçerik kaynakları ve yazım kuralları: [`content/README.md`](content/README.md)
- Kalite kontrol raporu: [`content/qc-report.md`](content/qc-report.md)
- Mağaza metinleri ve gizlilik politikası: [`docs/store/`](docs/store), [`docs/privacy-policy.md`](docs/privacy-policy.md)

## Kurulum (Android)

1. Telefonda [en son sürümün sayfasını](../../releases/latest) aç (repo gizli olduğu için
   önce tarayıcıda GitHub hesabına giriş yap).
2. **Assets** bölümünden `ingilizce-a2-b2-vX.Y.Z-….apk` dosyasını indir; tarayıcı uyarırsa
   **Yine de indir**.
3. İndirilen dosyaya dokun. "Bilinmeyen uygulamalar" uyarısında tarayıcın için
   **Bu kaynaktan izin ver**'i aç.
4. **Yükle / Güncelle**'ye dokun; Play Protect uyarısında **Yine de yükle**.
5. **Aç**; bildirim ve mikrofon izinlerini ver (konuşma alıştırmaları için).

Yeni sürümler aynı paket adıyla eskisinin üzerine kurulur; ilerleme korunur. Önemli bir
güncellemeden önce **Ayarlar → Yedekle** ile yedek almak iyi olur.

## Geliştirme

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
  `.github/workflows/android.yml` release APK'yı derler ve o Release'e ekler; Actions
  artifact'ı yüklenmez. Yeni sürüm için:
  1. `app.json` → `expo.version` ve `android.versionCode`'u artır, main'e al.
  2. İstersen `docs/release-notes/vX.Y.Z.md` yaz (Release açıklaması boşsa kullanılır).
  3. GitHub → Releases → *Draft a new release* → etiket `vX.Y.Z` (app.json sürümüyle aynı),
     başlık ve açıklama → *Publish release*. APK ≈25 dakika sonra Release'e eklenir.
- **iOS:** EAS Build (`eas.json`); henüz bir EAS projesine bağlı değil.
- **Repo temizliği:** `.github/workflows/repo-cleanup.yml` (elle; önce yalnızca listeler,
  `SIL` yazılırsa siler).

## Kaynak atıfları

- The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign
  Studies (`reference/`, kalite kontrolde bağımsız seviye doğrulaması için).
- Octanove Vocabulary Profile C1/C2 (CC BY-SA 4.0).
