# Publishing

Packages are reproducible from the repo:

```sh
npm run package
```

Outputs in `artifacts/`:

- `krillion-dive-card-firefox-1.1.0.zip` — one AMO upload for Firefox desktop + Firefox Android (manifest includes `gecko_android`)
- `krillion-dive-card-chrome-1.1.0.zip` — Chrome Web Store upload (desktop + responsive mobile layout for Android Chromium browsers that support Chrome extensions)
- `SHA256SUMS.txt`

## Firefox (AMO)

1. Go to https://addons.mozilla.org/developers/ and sign in with a Firefox Account.
2. **Submit a New Add-on** → upload `artifacts/krillion-dive-card-firefox-1.1.0.zip`.
3. Choose **listed** (public, appears in Firefox Android's Extensions menu) or **unlisted** (signed self-distribution only).
4. Copy listing fields from `store/firefox/listing.md`.
5. Select **MIT** license and confirm data collection is `none`.
6. Submit; after signing, release/download the signed `.xpi`.
7. Android release install: Firefox → Settings → About Firefox → tap logo 5× → Settings → Install Extension from File.

## Chrome Web Store

1. Register at https://chrome.google.com/webstore/devconsole (one-time $5, 2-step verification required).
2. **New item** → upload `artifacts/krillion-dive-card-chrome-1.1.0.zip`.
3. Copy listing content from `store/chrome/listing.md`.
4. Upload screenshots (`store/screenshots/screenshot-*.png`) and small promo tile (`store/promo/small-440x280.png`).
5. Fill the Privacy practices tab (single purpose, permission justifications, no data collection, no remote code) using `store/chrome/listing.md`.
6. Use **Trusted testers** if you want to install the store package first, then submit for review.

## Before public submission

- Confirm permission with the krillion.io creator to use the tier pixel icons and the Krillion name, or replace the icons/name. See `NOTICE.md`.
- Version bump: update `"version"` in all `src/platforms/*/manifest.json` and `package.json`, then run `npm run package`.
- Firefox Add-on ID is permanent after first signature: `krillion-dive-card@gojogs.github.io`.
- Chrome Web Store does not install extensions on Chrome for Android; the Chrome package is for desktop/ChromeOS and Chromium Android browsers that support Chrome extensions.
