import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, "src");
const shared = path.join(src, "shared");
const platforms = path.join(src, "platforms");
const dist = path.join(root, "dist");

const targets = [
  // Store release packages (unified per browser engine; mobile UI adapts by user agent).
  {
    id: "firefox",
    manifestDir: "firefox",
    channel: "firefox",
    platform: { id: "firefox", isMobile: false }
  },
  {
    id: "chrome",
    manifestDir: "chrome",
    channel: "chrome",
    platform: { id: "chrome", isMobile: false },
    extraFiles: ["chrome/offscreen.html", "chrome/offscreen.js"]
  },

  // Per-platform development builds.
  {
    id: "firefox-desktop",
    manifestDir: "firefox-desktop",
    channel: "firefox",
    platform: { id: "firefox-desktop", isMobile: false }
  },
  {
    id: "firefox-android",
    manifestDir: "firefox-android",
    channel: "firefox",
    platform: { id: "firefox-android", isMobile: true }
  },
  {
    id: "chrome-desktop",
    manifestDir: "chrome-desktop",
    channel: "chrome",
    platform: { id: "chrome-desktop", isMobile: false },
    extraFiles: ["chrome/offscreen.html", "chrome/offscreen.js"]
  },
  {
    id: "chrome-android",
    manifestDir: "chrome-android",
    channel: "chrome",
    platform: { id: "chrome-android", isMobile: true },
    extraFiles: ["chrome/offscreen.html", "chrome/offscreen.js"]
  }
];

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(source, target);
    else copyFile(source, target);
  }
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const target of targets) {
  const out = path.join(dist, target.id);
  fs.mkdirSync(out, { recursive: true });

  // Shared UI + rendering core.
  for (const name of ["popup.html", "popup.css", "popup.js", "data.js", "card.js"]) {
    copyFile(path.join(shared, name), path.join(out, name));
  }
  copyDir(path.join(shared, "assets"), path.join(out, "assets"));
  copyDir(path.join(shared, "fonts"), path.join(out, "fonts"));
  copyDir(path.join(shared, "icons"), path.join(out, "icons"));

  // Shared background helper lives under shared/ because both manifests reference it.
  copyFile(path.join(shared, "download-core.js"), path.join(out, "shared", "download-core.js"));

  // Platform adapter: manifest + background entry point.
  copyFile(path.join(platforms, target.manifestDir, "manifest.json"), path.join(out, "manifest.json"));
  copyFile(path.join(platforms, target.channel, "background.js"), path.join(out, "background.js"));

  for (const extra of target.extraFiles || []) {
    copyFile(path.join(platforms, extra), path.join(out, path.basename(extra)));
  }

  // Injected before popup.js to adapt labels / behaviour per target.
  // Android devices switch to the mobile layout even in unified builds.
  const mobileExpr = target.platform.isMobile
    ? "true"
    : '/Android/i.test(navigator.userAgent)';
  fs.writeFileSync(
    path.join(out, "platform.js"),
    `globalThis.KrillionPlatform = Object.freeze({ id: ${JSON.stringify(target.platform.id)}, isMobile: ${mobileExpr} });\n`
  );

  console.log(`built ${target.id}`);
}
