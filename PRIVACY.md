# Privacy Policy — Krillion Dive Card

Effective date: December 23, 2026

Krillion Dive Card is an unofficial browser extension that turns completed
Krillion daily dive results into a PNG image on your own device.

## Data collection

The extension collects no data. It has no servers, no analytics, no tracking,
and makes no network requests of its own. Nothing is sold or shared with
anyone.

## What the extension accesses

When you open the extension on a `krillion.io` tab, it reads the completed
daily dive history that `krillion.io` stores in that browser's `localStorage`
for its own origin (`krillion:stats:v1` and, when Google progress sync is
active, `krillion:account:<uid>:krillion:stats:v1`).

That data is used only on your device to:

- display the card preview;
- render a PNG summary card;
- copy the PNG to the clipboard, if you click **Copy image**;
- save the PNG as a file, if you click **Save as / Save PNG**.

The card contains your dive prompts, answers, rarity tiers, score, and date.
It is written only to the clipboard or to a file you choose.

## Permissions

- `activeTab` / `scripting` and host permission for `https://krillion.io/*`:
  read the active krillion.io tab's local dive stats and, on browsers without
  the downloads API, trigger the PNG download from that tab.
- `downloads`: open a Save As dialog or save the PNG you requested.
- `clipboardWrite`: copy the PNG you requested to the clipboard.
- `offscreen` (Chrome): create a temporary in-memory image URL in the
  background so the requested download keeps its filename.

## Third parties

`krillion.io` is a separate service with its own privacy policy. This
extension does not send anything to `krillion.io` or anywhere else. Uninstalling
the extension leaves `krillion.io`'s own site data untouched.

## Contact

Questions or requests: https://github.com/gojoGS/krillion-card-extension/issues
