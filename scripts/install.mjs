#!/usr/bin/env node
/**
 * @fileoverview 跨平台一键安装脚本：将 agy-slash-deck 安装到 ~/.gemini/config/plugins/agy-slash-deck，
 * 并清理早期的临时预览版 slash-commands 目录。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const PLUGINS_ROOT = path.join(os.homedir(), '.gemini', 'config', 'plugins');
const TARGET_DIR = path.join(PLUGINS_ROOT, 'agy-slash-deck');
const LEGACY_TEMP_DIR = path.join(PLUGINS_ROOT, 'slash-commands');

const COPY_FILES = [
  'plugin.json',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'README.zh-TW.md',
  'README.ja.md',
  'README.ko.md',
  'CHANGELOG.md',
  'package.json',
  'assets/logo.svg',
  'assets/banner.svg',
  'sidecars/deck/package.json',
  'sidecars/deck/sidecar.json',
  'sidecars/deck/ui-locales.js',
  'sidecars/deck/command-catalog.mjs',
  'sidecars/deck/prefs-store.mjs',
  'sidecars/deck/cdp-overlay.mjs',
  'sidecars/deck/injected-client.js',
  'sidecars/deck/index.html',
  'sidecars/deck/main.mjs',
];

fs.mkdirSync(TARGET_DIR, { recursive: true });

for (const rel of COPY_FILES) {
  const src = path.join(REPO_ROOT, rel);
  const dst = path.join(TARGET_DIR, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

let removedLegacy = false;
let legacyBusy = false;
if (fs.existsSync(LEGACY_TEMP_DIR)) {
  try {
    fs.rmSync(LEGACY_TEMP_DIR, { recursive: true, force: true });
    removedLegacy = true;
  } catch {
    legacyBusy = true;
  }
}

console.log(JSON.stringify({
  ok: true,
  installedTo: TARGET_DIR,
  filesCopied: COPY_FILES.length,
  removedLegacyPreview: removedLegacy,
  legacyCleanupPending: legacyBusy,
}, null, 2));
