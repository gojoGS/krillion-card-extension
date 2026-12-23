import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, "dist");
const artifacts = path.join(root, "artifacts");

const version = JSON.parse(fs.readFileSync(path.join(dist, "firefox", "manifest.json"), "utf8")).version;

const packages = [
  { source: "firefox", file: `krillion-dive-card-firefox-${version}.zip` },
  { source: "chrome", file: `krillion-dive-card-chrome-${version}.zip` }
];

fs.rmSync(artifacts, { recursive: true, force: true });
fs.mkdirSync(artifacts, { recursive: true });

const lines = [];

for (const pkg of packages) {
  const cwd = path.join(dist, pkg.source);
  const out = path.join(artifacts, pkg.file);
  if (!fs.existsSync(path.join(cwd, "manifest.json"))) {
    throw new Error(`Missing build: ${cwd}. Run "npm run build" first.`);
  }
  execFileSync("zip", ["-r", "-q", out, ".", "-x", "*.DS_Store"], { cwd });
  const hash = crypto.createHash("sha256").update(fs.readFileSync(out)).digest("hex");
  lines.push(`${hash}  ${pkg.file}`);
  console.log(`packaged ${pkg.file}`);
}

fs.writeFileSync(path.join(artifacts, "SHA256SUMS.txt"), lines.join("\n") + "\n");
console.log("wrote artifacts/SHA256SUMS.txt");
