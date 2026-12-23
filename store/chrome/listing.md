# Chrome Web Store submission sheet

| Field | Value |
| --- | --- |
| Item name | Krillion Dive Card |
| Package | `artifacts/krillion-dive-card-chrome-1.1.0.zip` |
| Version | 1.1.0 |
| Minimum Chrome version | 120 |
| Category | Fun |
| Language | English |
| Visibility | Public |
| Homepage URL | https://github.com/gojoGS/krillion-card-extension |
| Support URL | https://github.com/gojoGS/krillion-card-extension/issues |
| Privacy policy URL | https://github.com/gojoGS/krillion-card-extension/blob/main/PRIVACY.md |
| Icon | 128px icon in manifest (`icons/icon-128.png`) |
| Screenshots | `store/screenshots/screenshot-1.png`, `store/screenshots/screenshot-2.png` (1280×800) |
| Small promo tile | `store/promo/small-440x280.png` (440×280) |

## Short description (max 132 characters)

Export any completed Krillion daily dive as a shareable PNG card: prompts, answers, rarity, and score.

## Detailed description

Turn any completed Krillion daily dive into a clean, shareable PNG card.

Krillion Dive Card reads the dive history stored by krillion.io in your own browser and lays it out in the site's visual style:

- Dive number, date, final score and depth (score × 10m)
- Overall score-band verdict
- All seven prompts with your submitted/displayed answer
- Rarity tier, pixel tier icon and points for every answer
- "Nothing landed" for misses; autocorrected answers show what you typed
- Choose any past dive from the dropdown

Export options:
- Save as… opens the browser's Save As dialog for a 1080px PNG
- Copy image puts the PNG on the clipboard

Private by design:
- Reads only local krillion.io dive stats on the active tab
- No accounts, analytics, or network requests; nothing leaves your device

Mobile layout: popup UI adapts on Android-size screens, for Android browsers that support Chrome extensions (for example Vivaldi or Brave with extension support). Google Chrome for Android itself does not support extensions.

This is an unofficial fan extension and is not affiliated with or endorsed by krillion.io. Tier pixel art originates from krillion.io.

## Single purpose

Export a PNG summary card of the user's completed Krillion daily dive results.

## Permission justifications

| Permission | Justification |
| --- | --- |
| `activeTab` | Grants temporary access to the current krillion.io tab only when the user clicks the extension action. |
| `scripting` | Runs a small function in the active krillion.io tab to read its local dive history and, when needed, trigger the PNG download. |
| `downloads` | Saves the user-requested PNG card using Save As with the correct filename. |
| `clipboardWrite` | Copies the rendered PNG to the clipboard when the user clicks Copy image. |
| `offscreen` | Creates a temporary blob URL in an offscreen document so the downloaded PNG keeps its filename (Chrome service workers cannot create blob URLs). |
| Host permission `https://krillion.io/*` | Limits all page access to krillion.io, the only site whose localStorage stats are read. |

## Privacy practices tab

- Data collected: **none**. The extension performs no network requests and has no server.
- Website content: read locally from the active `krillion.io` tab's localStorage only when the popup opens; never transmitted.
- Remote code: **No**, all code is included in the package.
- Certifications: not sold to third parties; not used for creditworthiness/lending; not used for unrelated purposes.

## Notes to reviewer

1. Open https://krillion.io and complete a Daily Dive (or place any history object in `localStorage["krillion:stats:v1"]` on the krillion.io origin).
2. Click the Krillion Dive Card toolbar icon.
3. Choose a dive; test **Save as…** and **Copy image**.

No network calls are made by the extension. Chrome for Android does not accept extensions; this package's responsive mobile layout targets desktop Chrome, ChromeOS, and Android Chromium browsers that load Chrome extensions.

## Release notes — 1.1.0

Initial public release. Shared core with the Firefox build; Chrome uses a service worker plus offscreen document for Save As downloads.
