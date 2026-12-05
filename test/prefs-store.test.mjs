import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createPrefsStore, sanitizePrefs } from '../sidecars/deck/prefs-store.mjs';

test('sanitizePrefs normalizes invalid values and deduplicates favorites/recent', () => {
  const clean = sanitizePrefs({
    lang: 'fr',
    dockMode: 'invalid',
    showDisabled: 1,
    favorites: ['/plan', 'plan', 'compact', ''],
    recent: ['/btw', 'btw', 'swarm'],
  });
  assert.equal(clean.lang, 'zh-CN');
  assert.equal(clean.dockMode, 'auto');
  assert.equal(clean.showDisabled, true);
  assert.deepEqual(clean.favorites, ['plan', 'compact']);
  assert.deepEqual(clean.recent, ['btw', 'swarm']);
});

test('createPrefsStore persists favorites, recent history, and patches atomically', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'slashdeck-prefs-'));
  const filePath = path.join(tmp, 'prefs.json');
  try {
    const store = createPrefsStore({ filePath });
    assert.equal(store.read().lang, 'zh-CN');

    store.patch({ lang: 'en', dockMode: 'edge' });
    assert.equal(store.read().lang, 'en');
    assert.equal(store.read().dockMode, 'edge');

    store.toggleFavorite('/plan');
    store.toggleFavorite('compact');
    assert.deepEqual(store.read().favorites, ['compact', 'plan']);

    store.toggleFavorite('plan');
    assert.deepEqual(store.read().favorites, ['compact']);

    store.recordRecent('btw');
    store.recordRecent('/swarm');
    store.recordRecent('btw');
    assert.deepEqual(store.read().recent, ['btw', 'swarm']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
