# Krillion Dive Card

Unofficial browser extension that exports a PNG summary card of any completed Krillion daily dive stored in your browser's `localStorage`. Shared core, packaged for Firefox (desktop + Android) and Chrome/Chromium (desktop + mobile layout).

## Features

- Pick any completed dive from `krillion:stats:v1` (and account-scoped stats when Google sync is active)
- 1080px PNG card with the dive number, date, final score, depth, score-band verdict
- All seven prompts with answer, rarity tier, tier icon (+points); misses and autocorrect notes handled
- **Save as…** / **Save PNG** and **Copy image**
- No network calls, analytics, or accounts; reads only local `krillion.io` stats

## Release artifacts

Built with `npm run package`:

- `artifacts/krillion-dive-card-firefox-1.1.0.zip` → AMO (Firefox desktop 149+ and Firefox Android 149+ in one package)
- `artifacts/krillion-dive-card-chrome-1.1.0.zip` → Chrome Web Store (Chrome 120+; responsive mobile layout)
- `artifacts/SHA256SUMS.txt`

Store copy, permission justifications, and publishing steps: [`store/README.md`](store/README.md), [`store/firefox/listing.md`](store/firefox/listing.md), [`store/chrome/listing.md`](store/chrome/listing.md).

## Source layout

```
src/shared/          Shared core
  data.js            Tiers, score bands, history normalization
  card.js            Canvas card renderer
  popup.html/css/js  Popup UI, localStorage extraction, copy/save flow
  download-core.js   Background message handler + Firefox blob-URL saver
  assets/ fonts/ icons/
src/platforms/
  firefox/           Event-page background, offscreen-free blob saver, unified manifest
  chrome/            Service worker + offscreen BLOB document, unified manifest
  firefox-desktop/ firefox-android/ chrome-desktop/ chrome-android/  dev manifests
build.mjs            Builds dist/<target> from the shared core
package.mjs          Zips store packages into artifacts/
store/               Listing copy, screenshots, promo tile
```

## Build, package, test

```sh
npm run build      # writes dist/firefox, dist/chrome + per-platform dev builds
npm run package    # build + artifacts/*.zip + SHA256SUMS.txt
npx web-ext lint --source-dir dist/firefox
```

Load locally:

- Firefox desktop: `about:debugging` → Load Temporary Add-on → `dist/firefox-desktop/manifest.json` (or `dist/firefox/manifest.json`)
- Firefox Android: `npx web-ext run --target=firefox-android --source-dir dist/firefox`
- Chrome desktop: `chrome://extensions` → Developer mode → Load unpacked → `dist/chrome-desktop` (or `dist/chrome`)

## Store notes

- **Firefox Android** has no `downloads` API; the popup falls back to downloading a blob from the active `krillion.io` tab (`SAVE PNG`). Release installs require an AMO-signed XPI; `web-ext run` handles dev installs.
- **Chrome for Android does not support extensions** (as of Dec 2026). `dist/chrome` uses the same Chrome Web Store package with a mobile-responsive popup for Android Chromium browsers that load Chrome extensions (e.g. Vivaldi 8.2+, Brave with the extensions flag). The CWS package does not install into the Chrome Android app.
- Chrome's service worker cannot create blob URLs and `data:` downloads lose the filename, so the background worker asks an offscreen document (`BLOB` reason) for the blob URL and keeps it until the download settles.
- Firefox Add-on ID: `krillion-dive-card@gojogs.github.io`.
- Third-party assets / branding: see [`NOTICE.md`](NOTICE.md). Privacy policy: [`PRIVACY.md`](PRIVACY.md). Code license: [`LICENSE`](LICENSE) (MIT; third-party assets excluded).
