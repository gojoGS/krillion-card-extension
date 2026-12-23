# Firefox submission sheet (addons.mozilla.org)

| Field | Value |
| --- | --- |
| Add-on name | Krillion Dive Card |
| Package | `artifacts/krillion-dive-card-firefox-1.1.0.zip` |
| Version | 1.1.0 |
| Add-on ID | `krillion-dive-card@gojogs.github.io` |
| Platforms | Firefox desktop 149+ and Firefox for Android 149+ (same package) |
| Suggested category | Games & Entertainment |
| License | MIT |
| Price | Free |
| Homepage | https://github.com/gojoGS/krillion-card-extension |
| Support URL | https://github.com/gojoGS/krillion-card-extension/issues |
| Privacy policy | https://github.com/gojoGS/krillion-card-extension/blob/main/PRIVACY.md |
| Source code | Public repo above; shipped JS is unminified |

## Summary (max 250 characters)

Export a completed Krillion daily dive as a shareable PNG card: every prompt, your answer, its rarity tier, final score and date. Local-only.

## Description

**Turn any completed Krillion daily dive into a clean PNG card.**

Krillion Dive Card reads the dive history that krillion.io keeps in your own browser and lays it out in the site's visual style:

- Dive number, date, final score and depth (`score × 10m`)
- Overall score-band verdict
- All seven prompts with your submitted/displayed answer
- Rarity tier, pixel tier icon and points for every answer
- "Nothing landed" for misses; autocorrected answers show what you typed

**Export**

- **Save as…** opens the browser's Save As dialog for a 1080px PNG.
- **Copy image** puts the PNG on the clipboard for pasting into chats or posts.
- Pick any past dive from the dropdown if you have several days stored.

**Private by design**

- Reads only your local `krillion.io` dive stats
- No accounts, no analytics, no network requests, no data leaves your device
- Works offline once the dive is in your browser

**Mobile**

The same package works on Firefox for Android. The popup adapts to phone screens; because Firefox for Android has no downloads API, **Save PNG** downloads the image from the active `krillion.io` tab.

This is an unofficial fan extension and is not affiliated with or endorsed by krillion.io. Tier pixel art originates from krillion.io.

## Tags

krillion, daily dive, daily puzzle, word game, card, export, png, screenshot, share

## Permissions

- `activeTab`, `scripting` — read the completed dive history from localStorage in the active krillion.io tab; on Firefox for Android also trigger the PNG download from that tab.
- `downloads` — desktop Save As dialog for the PNG (ignored on Android, where the fallback is used).
- `clipboardWrite` — **Copy image** button only.
- Host permission `https://krillion.io/*` — scope storage reads to krillion.io only.

## Data collection declaration

Manifest declares `data_collection_permissions.required: ["none"]`. The extension
collects and transmits no data.

## Notes to reviewer

1. Open https://krillion.io and complete a Daily Dive (or place any history
   object in `localStorage["krillion:stats:v1"]` on the krillion.io origin).
2. Click the Krillion Dive Card toolbar button.
3. Pick the dive, then test **Save As…** and **Copy image**.

No network calls are made by the extension. All code is in the submitted zip.

## Listing assets

- Screenshots: `store/screenshots/screenshot-1.png`, `store/screenshots/screenshot-2.png` (1280×800)
- Icon: in manifest (`icons/icon-128.png`)

## Release notes — 1.1.0

Initial public release. Supports Firefox desktop and Firefox for Android from one package.
