import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import '../sidecars/deck/ui-locales.js';
import { buildZipArchive } from '../scripts/pack.mjs';
import { sanitizePrefs } from '../sidecars/deck/prefs-store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

test('ui-locales defines complete UI text and categories for all 5 languages', () => {
  const locales = globalThis.__agSlashDeckLocales;
  assert.ok(locales);
  const expectedLangs = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'];
  assert.deepEqual(
    locales.LANG_OPTIONS.map((x) => x.id),
    expectedLangs
  );
  for (const lang of expectedLangs) {
    const t = locales.UI_TEXT[lang];
    assert.ok(t, `Missing UI_TEXT for ${lang}`);
    assert.equal(typeof t.title, 'string');
    assert.equal(t.title, 'SlashDeck');
    assert.equal(t.btnTitle, 'SlashDeck');
    assert.equal(typeof t.statusCount, 'function');
    assert.ok(t.categories?.builtin);
    assert.ok(t.categories?.cli);
  }
});

test('sanitizePrefs accepts all 5 supported languages', () => {
  for (const lang of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko']) {
    assert.equal(sanitizePrefs({ lang }).lang, lang);
  }
});

test('buildZipArchive produces a valid ZIP container with expected files', () => {
  const zip = buildZipArchive([
    {
      zipPath: 'agy-slash-deck/plugin.json',
      data: fs.readFileSync(path.join(REPO_ROOT, 'plugin.json')),
    },
    {
      zipPath: 'agy-slash-deck/assets/banner.svg',
      data: fs.readFileSync(path.join(REPO_ROOT, 'assets', 'banner.svg')),
    },
  ]);
  // ZIP magic PK\x03\x04 at start and EOCD PK\x05\x06 near end
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50);
  assert.equal(zip.includes(Buffer.from('agy-slash-deck/plugin.json', 'utf8')), true);
});

test('injected-client implements neutral Claude-Studio-matched hover wash and floating tooltip cleanup', () => {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'sidecars', 'deck', 'injected-client.js'), 'utf8');
  assert.ok(src.includes('ag-slash-deck-tooltip'));
  assert.ok(src.includes('--ag-cs-hover-wash'));
  assert.ok(src.includes('attachButtonInteractions'));
  assert.ok(src.includes("addEventListener('mouseenter'"));
  assert.ok(src.includes("addEventListener('mouseleave'"));
  assert.ok(src.includes('tooltipEl?.remove()'));
});
