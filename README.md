# HabitFlow (PWA)

Daily habit tracker PWA with offline support and streaks.

## Run
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

## APK (Trusted Web Activity)
You can wrap the hosted PWA into an APK using **Bubblewrap**:
```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://YOUR_DOMAIN/manifest.webmanifest
bubblewrap build
```

> Requires Java + Android SDK. If you want, tell me your package id and signing info and I can generate the APK here (if SDK is available).

## Notes
- Data stored locally in `localStorage`.
- Service worker caches the app shell for offline use.
