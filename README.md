# B2 Yolculuğu

İngilizce **A2 → B2** için 26 haftalık (≈6 ay), tamamen çevrimdışı çalışan mobil öğrenme
programı. React Native + Expo (TypeScript), Android ve iOS.

- Müfredat (tek referans): [`curriculum.md`](curriculum.md)
- İçerik kaynakları ve yazım kuralları: [`content/README.md`](content/README.md)
- Kalite kontrol raporu: [`content/qc-report.md`](content/qc-report.md)

## Geliştirme

```bash
npm ci
npm run typecheck      # TypeScript
npm test               # birim testleri (SM-2, kilitler, süre takibi …)
npm run content:build  # content/*.md → src/content/generated/*.json
npm run qc             # içerik kalite kontrolü
npx expo run:android   # cihazda/emülatörde geliştirme derlemesi
```

## Derleme

- **Android:** her push'ta GitHub Actions (`.github/workflows/android.yml`) release APK
  üretir ve "Artifacts" bölümüne yükler.
- **iOS:** EAS Build (`eas.json`) — bkz. `docs/KURULUM.md`.

## Kaynak atıfları

- The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign
  Studies (`reference/`, kalite kontrolde bağımsız seviye doğrulaması için).
- Octanove Vocabulary Profile C1/C2 (CC BY-SA 4.0).
