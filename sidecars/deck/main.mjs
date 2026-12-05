/**
 * @fileoverview SlashDeck (agy-slash-deck) Sidecar 主入口。
 *
 * - 通过 `sidecar_sdk` 托管 Aux Pane Web UI 与受保护 API
 * - 启动轻量 CDP 控制器在 Antigravity 主窗口边框挂载按键与浮动控制台
 * - 监听 Antigravity Language Server 心跳与退出信号，停用/退出时自动清理注入 DOM
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCommandCatalog } from './command-catalog.mjs';
import { createCdpOverlayManager } from './cdp-overlay.mjs';
import { createPrefsStore } from './prefs-store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_PATH = path.join(__dirname, 'index.html');
const LOCALES_PATH = path.join(__dirname, 'ui-locales.js');
const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, no-cache, must-revalidate', 'Referrer-Policy': 'no-referrer' };

let cachedCatalog = null;

function getLatestCatalog(force = false) {
  if (!cachedCatalog || force) {
    cachedCatalog = buildCommandCatalog();
  }
  return cachedCatalog;
}

function startHostWatchdog({ lsAddress, onShutdown }) {
  const addr = String(lsAddress || '').trim();
  if (!addr || addr === 'test.invalid') return { stop: () => {} };

  let failCount = 0;
  let stopped = false;
  const timer = setInterval(async () => {
    if (stopped) return;
    try {
      const res = await fetch(`http://${addr}/healthz`, { signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        failCount = 0;
        return;
      }
      failCount += 1;
    } catch {
      failCount += 1;
    }
    if (failCount >= 2 && !stopped) {
      stopped = true;
      clearInterval(timer);
      onShutdown();
    }
  }, 3000);
  timer.unref?.();

  return {
    stop() {
      stopped = true;
      clearInterval(timer);
    },
  };
}

export function registerDeckApis(app, { prefsStore, overlay }) {
  app.api('/api/state', async () => ({
    catalog: getLatestCatalog(true),
    prefs: prefsStore.read(),
  }), 'POST');

  app.api('/api/refresh', async () => {
    const catalog = getLatestCatalog(true);
    const prefs = prefsStore.read();
    await overlay.pushStateToAllPages().catch(() => {});
    return { catalog, prefs };
  }, 'POST');

  app.api('/api/prefs', async (data) => {
    let prefs;
    if (data?.toggleFavorite) {
      prefs = prefsStore.toggleFavorite(data.toggleFavorite);
    } else if (data?.patch && typeof data.patch === 'object') {
      prefs = prefsStore.patch(data.patch);
    } else {
      prefs = prefsStore.read();
    }
    await overlay.pushStateToAllPages().catch(() => {});
    return { ok: true, prefs };
  }, 'POST');

  app.api('/api/invoke', async (data) => {
    const cmdName = data?.cmd?.name;
    if (cmdName) prefsStore.recordRecent(cmdName);
    const res = await overlay.invokeInActivePage(data?.cmd, data?.mode || 'fill', data?.extraText || '');
    await overlay.pushStateToAllPages().catch(() => {});
    return { ...res, prefs: prefsStore.read() };
  }, 'POST');
}

async function startDeckSidecar() {
  if (!process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN?.trim()) {
    throw new Error('Missing Antigravity sidecar UI token');
  }

  const { Response, SidecarApp } = await import('sidecar_sdk');
  const app = new SidecarApp();
  const prefsStore = createPrefsStore();

  const overlay = createCdpOverlayManager({
    getCatalog: () => getLatestCatalog(false),
    getPrefs: () => prefsStore.read(),
    onBridgeMessage: async (msg) => {
      if (msg?.type === 'refresh') {
        getLatestCatalog(true);
      } else if (msg?.type === 'patchPrefs') {
        prefsStore.patch(msg.patch);
      } else if (msg?.type === 'toggleFavorite') {
        prefsStore.toggleFavorite(msg.name);
      } else if (msg?.type === 'recordRecent') {
        prefsStore.recordRecent(msg.name);
      }
    },
  });

  app.page('/', () => new Response(fs.readFileSync(HTML_PATH, 'utf8'), {
    status: 200,
    contentType: 'text/html; charset=utf-8',
    headers: NO_STORE_HEADERS,
  }));

  app.page('/ui-locales.js', () => new Response(fs.readFileSync(LOCALES_PATH, 'utf8'), {
    status: 200,
    contentType: 'application/javascript; charset=utf-8',
    headers: NO_STORE_HEADERS,
  }));

  registerDeckApis(app, { prefsStore, overlay });

  let shuttingDown = false;
  let watchdog = null;

  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    const forceTimer = setTimeout(() => process.exit(0), 2000);
    forceTimer.unref?.();
    try {
      watchdog?.stop();
      await overlay.cleanupAllPages();
      await app.close();
    } catch {
      // ignore
    } finally {
      clearTimeout(forceTimer);
      process.exit(0);
    }
  };

  process.on('SIGTERM', () => { void shutdown(); });
  process.on('SIGINT', () => { void shutdown(); });
  process.stdin?.on?.('close', () => { void shutdown(); });

  watchdog = startHostWatchdog({
    lsAddress: process.env.ANTIGRAVITY_LS_ADDRESS,
    onShutdown: () => { void shutdown(); },
  });

  getLatestCatalog(true);
  overlay.start(4000);
  await app.run();
  return app;
}

if (process.argv.includes('--check')) {
  const catalog = getLatestCatalog(true);
  const prefsStore = createPrefsStore();
  console.log(JSON.stringify({
    ok: true,
    stats: catalog.stats,
    plugins: catalog.plugins.length,
    prefsFile: prefsStore.filePath,
  }, null, 2));
} else if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  startDeckSidecar().catch((err) => {
    console.error('[agy-slash-deck sidecar] failed:', err?.message || err);
    process.exit(1);
  });
}
