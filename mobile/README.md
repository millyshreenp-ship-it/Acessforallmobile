# AccessForAll Android app
Needs Node 22+, Android Studio and its JDK.

    cd mobile
    npm install
    npm run sync
    npm run open     # then press Run in Android Studio

Edit the site in `../web`, then run `npm run sync` again.

## Phone layout
`../web` is the desktop website and is not reshaped for the app. The phone layout is added at build time:
- `src/mobile.css` phone styles, all scoped to `html.afa-app`
- `src/shell.js` top bar, bottom tabs (Demo, Scan, Tools, Camera, Learn), display settings as a bottom sheet, Android back button
- `src/reader.html` the Camera tab
The app opens straight into the demo screen; the marketing landing page is not shipped. System-bar sizes come from
`env(safe-area-inset-*)` or Capacitor's `--safe-area-inset-*`, whichever the WebView provides.
## APK without Android Studio
Push the project to GitHub, open Actions > Android APK > Run workflow, then download the artifact.

## Scan a real page
Run `docker compose up --build` on a laptop. In the app, open Server settings and enter
`http://LAPTOP-IP:8000` (same Wi-Fi), or use `adb reverse tcp:8000 tcp:8000` over USB and keep
`http://localhost:8000`. The app allows plain HTTP for this; use HTTPS and turn that off before publishing.

## Camera reader
Runs on the phone, offline. English printed text only.
