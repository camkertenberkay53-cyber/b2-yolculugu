Expo SDK 57 / React Native app "B2 Yolculuğu" (Turkish UI, English learning A2→B2).

- `curriculum.md` is the single source of truth for content. Content lives in `content/*.md`
  (DSL documented in `content/README.md`); run `npm run content:build` and `npm run qc`
  after editing, and commit `src/content/generated/`.
- Routes in `src/app/` (expo-router); pure logic in `src/lib/` (unit-tested in
  `src/lib/__tests__`); SQLite access in `src/db/`; UI kit in `src/components/`.
- Before finishing: `npm run typecheck && npm test && npm run qc`.
- Use `npx expo install <pkg>` for dependencies. Never commit API keys; the optional
  Claude API key is stored only in expo-secure-store on the device.
