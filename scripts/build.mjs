// Builds the extension for each browser into dist/<browser>/ and zips it for the store.
// manifest.json in the repository is the Chrome one, so the folder loads unpacked in Chrome as is.
// Usage: node scripts/build.mjs [chrome|firefox ...]   (no argument builds both)
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// Only the files the extension runs, so tests, store assets and notes never end up in a package.
const FILES = [
  "background.js", "ext.js", "lib.js", "options.html", "options.css", "options.js",
  "_locales/en/messages.json", "_locales/ja/messages.json",
  "icons/icon-16.png", "icons/icon-32.png", "icons/icon-48.png", "icons/icon-128.png",
];

const base = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));

const manifests = {
  chrome: base,
  // Firefox does not run background service workers; it runs the same module as an event page.
  // Tab groups (tabs.group, tabGroups) arrived in Firefox 139, data_collection_permissions in 140.
  firefox: {
    ...base,
    background: { scripts: ["background.js"], type: "module" },
    browser_specific_settings: {
      gecko: {
        id: "site-tab-groups@asonas.github.io",
        strict_min_version: "140.0",
        data_collection_permissions: { required: ["none"] },
      },
    },
  },
};

const targets = process.argv.slice(2);
for (const target of targets.length ? targets : Object.keys(manifests)) {
  const manifest = manifests[target];
  if (!manifest) throw new Error(`unknown target: ${target}`);
  const out = join(root, "dist", target);
  rmSync(out, { recursive: true, force: true });
  for (const file of FILES) {
    mkdirSync(dirname(join(out, file)), { recursive: true });
    cpSync(join(root, file), join(out, file));
  }
  writeFileSync(join(out, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

  const zip = join(root, "dist", `site-tab-groups-${target}-v${manifest.version}.zip`);
  rmSync(zip, { force: true });
  execFileSync("zip", ["-q", "-X", "-r", zip, "manifest.json", ...FILES], { cwd: out });
  console.log(`${target}: dist/${target}/ and ${zip.slice(root.length + 1)}`);
}
