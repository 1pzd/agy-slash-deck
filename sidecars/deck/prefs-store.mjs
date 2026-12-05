/**
 * @fileoverview SlashDeck 持久化偏好管理（语言、停靠位置、收藏夹与最近使用记录）。
 * 数据安全保存在 `PLUGIN_DATA`（默认 `~/.gemini/antigravity/plugin_data/agy-slash-deck/prefs.json`）。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const VALID_LANGS = new Set(['zh-CN', 'zh-TW', 'en', 'ja', 'ko']);
const VALID_DOCK_MODES = new Set(['auto', 'toolbar', 'edge']);
const MAX_FAVORITES = 60;
const MAX_RECENT = 15;

export const DEFAULT_PREFS = {
  lang: 'zh-CN',
  dockMode: 'auto',
  showDisabled: false,
  favorites: [],
  recent: [],
};

export function resolvePrefsDataDir({ env = process.env, homeDir = os.homedir() } = {}) {
  const explicit = String(env?.SLASH_DECK_DATA_DIR || env?.PLUGIN_DATA || '').trim();
  if (explicit && !explicit.includes('${')) {
    return path.resolve(explicit);
  }
  return path.join(homeDir, '.gemini', 'antigravity', 'plugin_data', 'agy-slash-deck');
}

function sanitizeStringArray(arr, maxLen) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of arr) {
    const clean = String(raw || '').replace(/^\//, '').trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= maxLen) break;
  }
  return out;
}

export function sanitizePrefs(raw) {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    lang: VALID_LANGS.has(obj.lang) ? obj.lang : DEFAULT_PREFS.lang,
    dockMode: VALID_DOCK_MODES.has(obj.dockMode) ? obj.dockMode : DEFAULT_PREFS.dockMode,
    showDisabled: Boolean(obj.showDisabled),
    favorites: sanitizeStringArray(obj.favorites, MAX_FAVORITES),
    recent: sanitizeStringArray(obj.recent, MAX_RECENT),
  };
}

function writeFileAtomic(filePath, content) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  try {
    fs.writeFileSync(tmpPath, content, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch {
    try { fs.unlinkSync(tmpPath); } catch {}
    fs.writeFileSync(filePath, content, 'utf8');
  }
}

export function createPrefsStore({ filePath } = {}) {
  const prefsFile = filePath || path.join(resolvePrefsDataDir(), 'prefs.json');

  function read() {
    try {
      const raw = fs.readFileSync(prefsFile, 'utf8').replace(/^\uFEFF/, '');
      return sanitizePrefs(JSON.parse(raw));
    } catch {
      return { ...DEFAULT_PREFS, favorites: [], recent: [] };
    }
  }

  function write(nextPrefs) {
    const clean = sanitizePrefs(nextPrefs);
    try {
      writeFileAtomic(prefsFile, JSON.stringify(clean, null, 2) + '\n');
    } catch {
      // 忽略只读环境持久化失败
    }
    return clean;
  }

  function patch(partial) {
    const cur = read();
    return write({ ...cur, ...(partial && typeof partial === 'object' ? partial : {}) });
  }

  function toggleFavorite(cmdName) {
    const clean = String(cmdName || '').replace(/^\//, '').trim();
    if (!clean) return read();
    const cur = read();
    const exists = cur.favorites.includes(clean);
    const nextFavs = exists
      ? cur.favorites.filter((x) => x !== clean)
      : [clean, ...cur.favorites];
    return write({ ...cur, favorites: nextFavs });
  }

  function recordRecent(cmdName) {
    const clean = String(cmdName || '').replace(/^\//, '').trim();
    if (!clean) return read();
    const cur = read();
    const nextRecent = [clean, ...cur.recent.filter((x) => x !== clean)].slice(0, MAX_RECENT);
    return write({ ...cur, recent: nextRecent });
  }

  return {
    filePath: prefsFile,
    read,
    write,
    patch,
    toggleFavorite,
    recordRecent,
  };
}
