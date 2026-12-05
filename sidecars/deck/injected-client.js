/**
 * @fileoverview SlashDeck (agy-slash-deck) 注入至 Antigravity 主窗口的边框快捷按键与 Shadow DOM 控制台。
 *
 * 特性：
 * - 支持自动嵌入对话顶栏空闲位置或右侧边缘悬浮停靠（`auto` / `toolbar` / `edge`）
 * - 支持 5 国语言切换（简体中文 / 繁體中文 / English / 日本語 / 한국어）、收藏夹（★）、最近使用、搜索
 * - 一键填入 Antigravity Lexical 输入框（自动点选原生 Slash Chip）或立即发送调用
 */
(() => {
  const GLOBAL_KEY = '__agSlashDeckRuntime';
  const CLEANUP_KEY = '__agSlashDeckCleanup';
  const BRIDGE_NAME = '__agSlashDeckBridge';

  for (const fnName of [CLEANUP_KEY, '__agSlashPaletteCleanup']) {
    if (typeof window[fnName] === 'function') {
      try { window[fnName](); } catch {}
    }
  }

  const LOCALES = window.__agSlashDeckLocales || {};
  const UI_TEXT = LOCALES.UI_TEXT || {};
  const LANG_OPTIONS = LOCALES.LANG_OPTIONS || [
    { id: 'zh-CN', label: '简体中文' },
    { id: 'zh-TW', label: '繁體中文' },
    { id: 'en', label: 'English' },
    { id: 'ja', label: '日本語' },
    { id: 'ko', label: '한국어' },
  ];
  const COMMAND_EXTRA_I18N = LOCALES.COMMAND_EXTRA_I18N || {};

  const state = {
    catalog: null,
    prefs: { lang: 'zh-CN', dockMode: 'auto', showDisabled: false, favorites: [], recent: [] },
    open: false,
    query: '',
    category: 'all',
    selectedIndex: 0,
    extraText: '',
    destroyed: false,
  };

  let toolbarBtnEl = null;
  let edgeBtnEl = null;
  let hoveredBtn = null;
  let pressedBtn = null;
  let tooltipEl = null;
  let tooltipAnchorBtn = null;
  let hostEl = null;
  let shadowRoot = null;
  let syncScheduled = false;
  let observer = null;
  let syncTimer = null;
  let toastHideTimer = null;
  const activeTimers = new Set();

  const curLang = () => (UI_TEXT[state.prefs?.lang] ? state.prefs.lang : 'zh-CN');
  const t = () => UI_TEXT[curLang()] || UI_TEXT['zh-CN'] || {};

  function resolveCommandTexts(cmd, lang) {
    const extra = COMMAND_EXTRA_I18N[cmd.name]?.[lang];
    if (extra) {
      return {
        title: extra.title || cmd.titleEn || cmd.title || cmd.name,
        summary: extra.summary || cmd.summaryEn || cmd.summary || '',
        detail: lang === 'zh-TW' ? (cmd.detail || '') : (cmd.detailEn || ''),
      };
    }
    if (lang === 'zh-CN' || lang === 'zh-TW') {
      return {
        title: cmd.title || cmd.titleEn || cmd.name,
        summary: cmd.summary || cmd.summaryEn || '',
        detail: cmd.detail || '',
      };
    }
    return {
      title: cmd.titleEn || cmd.title || cmd.name,
      summary: cmd.summaryEn || cmd.summary || '',
      detail: cmd.detailEn || '',
    };
  }

  function trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      if (!state.destroyed) fn();
    }, ms);
    activeTimers.add(id);
    return id;
  }

  function clearTrackedTimers() {
    for (const id of activeTimers) clearTimeout(id);
    activeTimers.clear();
  }

  function sendBridge(payload) {
    try {
      const fn = window[BRIDGE_NAME];
      if (typeof fn === 'function') fn(JSON.stringify(payload));
    } catch {}
  }

  function isColorDark(colorStr) {
    const m = String(colorStr || '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) return (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) / 255 < 0.5;
    if (colorStr.startsWith('#') && colorStr.length >= 7) {
      const r = parseInt(colorStr.slice(1, 3), 16);
      const g = parseInt(colorStr.slice(3, 5), 16);
      const b = parseInt(colorStr.slice(5, 7), 16);
      return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
    }
    return false;
  }

  function readHostTheme() {
    const root = document.documentElement;
    const cs = getComputedStyle(root);
    const bodyCs = document.body ? getComputedStyle(document.body) : cs;
    const palette = root.getAttribute('data-palette') || '';
    const scheme = (cs.colorScheme || '').toLowerCase();
    const bgRaw = cs.getPropertyValue('--background').trim() || bodyCs.backgroundColor || '#18181b';
    const fgRaw = cs.getPropertyValue('--foreground').trim() || bodyCs.color || '#f4f4f5';
    const isDark =
      palette.endsWith('-dark') ||
      root.classList.contains('dark') ||
      scheme.includes('dark') ||
      isColorDark(bgRaw);
    const accent =
      cs.getPropertyValue('--ag-cs-accent').trim() ||
      cs.getPropertyValue('--primary').trim() ||
      '#d97757';

    return {
      isDark,
      bg: isDark ? (palette === 'claude-dark' ? '#1f1e1c' : '#18191d') : (palette === 'claude' ? '#faf9f5' : '#ffffff'),
      card: isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(15, 23, 42, 0.032)',
      cardHover: isDark ? 'rgba(255, 255, 255, 0.085)' : 'rgba(15, 23, 42, 0.065)',
      fg: fgRaw || (isDark ? '#f2f3f5' : '#18181b'),
      muted: isDark ? '#9ca3af' : '#64748b',
      border: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.12)',
      selectBg: isDark ? '#23242a' : '#ffffff',
      accent,
    };
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function findTargetComposerEditor() {
    const boxes = Array.from(document.querySelectorAll('[data-testid="agent-input-box"]'));
    for (const box of boxes) {
      if (!isVisible(box)) continue;
      const ed = box.querySelector('[contenteditable="true"]');
      if (ed && isVisible(ed)) return { box, ed };
    }
    const fallback = document.querySelector('[contenteditable="true"]');
    return fallback ? { box: fallback.closest('[data-testid="agent-input-box"]') || fallback.parentElement, ed: fallback } : { box: null, ed: null };
  }

  function getEditorTextClean(ed) {
    return String(ed?.textContent || '').replace(/[\u200B\uFEFF\u00A0]/g, ' ').trim();
  }

  function findLexicalCmd(lex, name) {
    if (!lex || !lex._commands || typeof lex._commands.keys !== 'function') return null;
    for (const key of lex._commands.keys()) {
      if (key && (key.type === name || key.name === name)) return key;
    }
    return null;
  }

  function clearEditor(ed) {
    if (!ed) return false;
    ed.focus();
    const lex = ed.__lexicalEditor;
    if (lex) {
      try {
        const clearSticky = findLexicalCmd(lex, 'CLEAR_DISMISSED_STICKY_MENTION_COMMAND');
        if (clearSticky && typeof lex.dispatchCommand === 'function') {
          lex.dispatchCommand(clearSticky, undefined);
        }
        if (typeof lex.update === 'function') {
          lex.update(() => {
            const root = lex._pendingEditorState?._nodeMap?.get?.('root') || lex._editorState?._nodeMap?.get?.('root');
            if (root && typeof root.clear === 'function') {
              root.clear();
              if (typeof root.select === 'function') root.select();
            }
          }, { discrete: true });
        }
      } catch {}
    }
    if (getEditorTextClean(ed) || ed.querySelector('[data-lexical-decorator], [data-chip]')) {
      try {
        document.execCommand('selectAll', false, null);
        document.execCommand('delete', false, null);
      } catch {}
    }
    return !getEditorTextClean(ed);
  }

  function insertPlainTextAtEnd(ed, text) {
    if (!ed || !text) return false;
    ed.focus();
    try {
      const range = document.createRange();
      range.selectNodeContents(ed);
      range.collapse(false);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch {}

    let inserted = false;
    if (typeof document.execCommand === 'function') {
      try {
        inserted = Boolean(document.execCommand('insertText', false, text));
      } catch {}
    }
    if (!inserted && typeof DataTransfer === 'function' && typeof ClipboardEvent === 'function') {
      try {
        const dt = new DataTransfer();
        dt.setData('text/plain', text);
        ed.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }));
        inserted = true;
      } catch {}
    }
    return inserted;
  }

  function trySelectSlashMenuOption(cmdName) {
    const target = String(cmdName || '').replace(/^\//, '').trim().toLowerCase();
    if (!target) return false;
    const candidates = Array.from(
      new Set(
        document.querySelectorAll(
          '[data-mention-menu] [role="option"], [role="listbox"] [role="option"], [role="option"], [role="listbox"] button, [role="listbox"] > div'
        )
      )
    );
    for (const el of candidates) {
      if (!isVisible(el) || el.getAttribute('aria-disabled') === 'true') continue;
      const labelEl = el.querySelector?.('[data-testid="menu-option-label"]');
      const labelTxt = String(labelEl ? labelEl.textContent : el.textContent || '')
        .replace(/^\s*\//, '')
        .trim()
        .toLowerCase();
      const firstToken = labelTxt.split(/\s+/)[0] || '';
      if (labelTxt !== target && firstToken !== target) continue;

      const clickable =
        (labelEl && labelEl.parentElement && labelEl.parentElement !== el ? labelEl.parentElement : null) ||
        el.querySelector?.('[class*="cursor-pointer"], button, a') ||
        labelEl ||
        el;
      try {
        clickable.dispatchEvent?.(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        if (typeof clickable.click === 'function') clickable.click();
        else clickable.dispatchEvent?.(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return true;
      } catch {}
    }
    return false;
  }

  function findSubmitButton(box) {
    if (!box) return null;
    for (const b of box.querySelectorAll('button')) {
      if (!isVisible(b)) continue;
      const tid = String(b.getAttribute('data-testid') || '');
      const aria = String(b.getAttribute('aria-label') || '');
      const type = String(b.getAttribute('type') || '');
      if (type === 'submit' || /send|submit/i.test(tid) || /send|submit|发送|傳送|送信/i.test(aria)) {
        return b;
      }
    }
    return null;
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function copyToClipboard(text) {
    if (navigator.clipboard?.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function submitComposer(box, ed, cmdName) {
    const copy = t();
    const btn = findSubmitButton(box);
    if (btn && !btn.disabled && btn.getAttribute('aria-disabled') !== 'true') {
      btn.click();
      showToast(copy.toastRan(cmdName));
      return;
    }
    ed.focus();
    showToast(copy.toastNeedArgs(cmdName));
  }

  function invokeCommand(cmd, mode = 'fill', extraText = '') {
    const copy = t();
    const cmdName = String(cmd?.name || '').replace(/^\//, '').trim();
    if (!cmdName) return { ok: false, reason: 'empty_command' };
    const cleanExtra = String(extraText || '').trim();

    sendBridge({ type: 'recordRecent', name: cmdName });

    if (mode === 'copy' || cmd?.surface === 'cli') {
      const copyStr = cleanExtra ? `/${cmdName} ${cleanExtra}` : `/${cmdName}`;
      void copyToClipboard(copyStr);
      showToast(copy.toastCopied(copyStr));
      return { ok: true, action: 'copied' };
    }

    const { box, ed } = findTargetComposerEditor();
    if (!ed) {
      const fallbackStr = cleanExtra ? `/${cmdName} ${cleanExtra}` : `/${cmdName}`;
      void copyToClipboard(fallbackStr);
      showToast(copy.toastNoComposer(fallbackStr));
      return { ok: false, reason: 'composer_not_found' };
    }

    const existing = getEditorTextClean(ed);
    const isJustSlash = !existing || /^\/[a-z0-9_-]*$/i.test(existing);
    if (isJustSlash || ed.querySelector('[data-lexical-decorator], [data-chip]')) {
      clearEditor(ed);
    } else if (existing) {
      insertPlainTextAtEnd(ed, '\n');
    }

    ed.focus();
    const okInsert = insertPlainTextAtEnd(ed, `/${cmdName}`);
    if (!okInsert) {
      showToast(copy.toastInsertFail);
      void copyToClipboard(`/${cmdName}`);
      return { ok: false, reason: 'insert_failed' };
    }

    const delays = [50, 95, 145, 210];
    let step = 0;

    const finalizeAfterMenu = (selectedFromMenu) => {
      if (!selectedFromMenu) insertPlainTextAtEnd(ed, ' ');
      if (cleanExtra) {
        trackTimeout(() => {
          insertPlainTextAtEnd(ed, cleanExtra);
          if (mode === 'run') {
            trackTimeout(() => submitComposer(box, ed, cmdName), 70);
          }
        }, 40);
        return;
      }
      if (mode === 'run') {
        trackTimeout(() => submitComposer(box, ed, cmdName), 70);
      } else {
        ed.focus();
        showToast(copy.toastFilled(cmdName));
      }
    };

    const pollMenu = () => {
      if (trySelectSlashMenuOption(cmdName)) {
        finalizeAfterMenu(true);
        return;
      }
      if (step < delays.length) trackTimeout(pollMenu, delays[step++]);
      else finalizeAfterMenu(false);
    };

    trackTimeout(pollMenu, delays[step++]);
    if (state.open) setOpen(false);
    return { ok: true, action: mode };
  }

  function findActiveToolbar() {
    const split = document.querySelector('[data-testid="aux-pane-split"]');
    const candidates = split
      ? Array.from(split.querySelectorAll('[data-testid="pane-titlebar-toolbar"]'))
      : Array.from(document.querySelectorAll('[data-testid="pane-titlebar-toolbar"]'));
    return candidates.find(isVisible) || Array.from(document.querySelectorAll('[data-testid="pane-titlebar-toolbar"]')).find(isVisible) || null;
  }

  function createButtonSvg() {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" stroke-opacity="0.48"/><path d="M14.5 7.5L9.5 16.5"/></svg>`;
  }

  function ensureTooltipEl() {
    if (tooltipEl && tooltipEl.isConnected) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'ag-slash-deck-tooltip';
    tooltipEl.className = 'ag-sd-tooltip notranslate';
    tooltipEl.setAttribute('data-ag-no-i18n', '1');
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.style.cssText = [
      'position:fixed',
      'top:-9999px',
      'left:-9999px',
      'z-index:2147483647',
      'padding:4px 8px',
      'border-radius:6px',
      'font-family:system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif',
      'font-size:11.5px',
      'font-weight:500',
      'line-height:1.35',
      'white-space:nowrap',
      'pointer-events:none',
      'opacity:0',
      'transform:translateY(-3px)',
      'transition:opacity 120ms ease,transform 120ms ease',
    ].join(';');
    if (document.body) document.body.appendChild(tooltipEl);
    return tooltipEl;
  }

  function showTooltip(btn) {
    if (state.destroyed || !btn || !btn.isConnected) return;
    const tip = ensureTooltipEl();
    if (!tip || !tip.isConnected) return;
    const theme = readHostTheme();
    const copy = t();
    tooltipAnchorBtn = btn;
    tip.textContent = copy.btnTitle || 'SlashDeck';
    tip.style.background = theme.isDark ? '#23242a' : '#ffffff';
    tip.style.color = theme.fg;
    tip.style.border = `1px solid ${theme.border}`;
    tip.style.boxShadow = theme.isDark
      ? '0 8px 24px rgba(0, 0, 0, 0.42)'
      : '0 8px 24px rgba(15, 23, 42, 0.14)';

    const btnRect = btn.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;

    let left = btnRect.left + btnRect.width / 2 - tipRect.width / 2;
    left = Math.max(8, Math.min(vw - tipRect.width - 8, left));
    let top = btnRect.bottom + 8;
    if (top + tipRect.height > vh - 8 && btnRect.top - tipRect.height - 8 >= 8) {
      top = btnRect.top - tipRect.height - 8;
    }

    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
    tip.style.opacity = '1';
    tip.style.transform = 'translateY(0)';
  }

  function hideTooltip() {
    tooltipAnchorBtn = null;
    if (!tooltipEl) return;
    tooltipEl.style.opacity = '0';
    tooltipEl.style.transform = 'translateY(-3px)';
  }

  function applyBorderButtonStyle(btn, isEdge) {
    const theme = readHostTheme();
    const isHovered = hoveredBtn === btn;
    const isPressed = pressedBtn === btn;
    const hoverWash = `var(--secondary, var(--ag-cs-hover-wash, ${theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(6, 6, 6, 0.07)'}))`;
    if (isEdge) {
      const edgeHoverBg = `color-mix(in srgb, var(--foreground, ${theme.fg}) 8%, ${theme.bg})`;
      const edgeOpenBg = `color-mix(in srgb, ${theme.accent} 14%, ${theme.bg})`;
      btn.style.cssText = [
        'position:fixed',
        'top:54px',
        'right:14px',
        'z-index:2147483000',
        'height:30px',
        'padding:0 10px',
        'border-radius:999px',
        `border:1px solid ${state.open ? theme.accent : theme.border}`,
        `background:${state.open ? edgeOpenBg : isHovered ? edgeHoverBg : theme.bg}`,
        `color:var(--foreground, ${theme.fg})`,
        'display:inline-flex',
        'align-items:center',
        'gap:5px',
        'font-size:12px',
        'font-weight:600',
        'font-family:system-ui,-apple-system,"Segoe UI",sans-serif',
        'cursor:pointer',
        'box-shadow:0 4px 14px rgba(0,0,0,0.18)',
        `transform:${isPressed ? 'scale(0.95)' : 'none'}`,
        '-webkit-app-region:no-drag',
        'app-region:no-drag',
        'transition:background 120ms ease,color 120ms ease,transform 120ms ease,border-color 120ms ease',
      ].join(';');
    } else {
      const activeBg = `color-mix(in srgb, var(--ag-cs-accent, var(--primary, ${theme.accent})) 14%, transparent)`;
      const activeHoverBg = `color-mix(in srgb, var(--ag-cs-accent, var(--primary, ${theme.accent})) 20%, transparent)`;
      btn.style.cssText = [
        'width:28px',
        'height:28px',
        'padding:0',
        'margin-right:4px',
        'border:0',
        'border-radius:8px',
        `background:${state.open ? (isHovered ? activeHoverBg : activeBg) : isHovered ? hoverWash : 'transparent'}`,
        `color:var(--foreground, ${theme.fg})`,
        'display:inline-flex',
        'align-items:center',
        'justify-content:center',
        'flex-shrink:0',
        'cursor:pointer',
        `transform:${isPressed ? 'scale(0.95)' : 'none'}`,
        '-webkit-app-region:no-drag',
        'app-region:no-drag',
        'transition:background 120ms ease,transform 120ms ease,color 120ms ease',
      ].join(';');
    }
  }

  function attachButtonInteractions(btn, isEdge) {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      hideTooltip();
      setOpen(!state.open);
    });
    btn.addEventListener('mousedown', () => {
      pressedBtn = btn;
      applyBorderButtonStyle(btn, isEdge);
    });
    btn.addEventListener('mouseup', () => {
      if (pressedBtn === btn) {
        pressedBtn = null;
        applyBorderButtonStyle(btn, isEdge);
      }
    });
    btn.addEventListener('mouseenter', () => {
      hoveredBtn = btn;
      applyBorderButtonStyle(btn, isEdge);
      showTooltip(btn);
    });
    btn.addEventListener('mouseleave', () => {
      if (hoveredBtn === btn) hoveredBtn = null;
      if (pressedBtn === btn) pressedBtn = null;
      applyBorderButtonStyle(btn, isEdge);
      if (tooltipAnchorBtn === btn) hideTooltip();
    });
    btn.addEventListener('focusin', () => {
      hoveredBtn = btn;
      applyBorderButtonStyle(btn, isEdge);
      showTooltip(btn);
    });
    btn.addEventListener('focusout', () => {
      if (hoveredBtn === btn) hoveredBtn = null;
      if (pressedBtn === btn) pressedBtn = null;
      applyBorderButtonStyle(btn, isEdge);
      if (tooltipAnchorBtn === btn) hideTooltip();
    });
  }

  function syncBorderButton() {
    if (state.destroyed) return;
    const copy = t();
    const dockMode = state.prefs?.dockMode || 'auto';
    const toolbar = dockMode === 'edge' ? null : findActiveToolbar();

    if (toolbar) {
      if (hoveredBtn === edgeBtnEl) hoveredBtn = null;
      if (tooltipAnchorBtn === edgeBtnEl) hideTooltip();
      edgeBtnEl?.remove();
      if (!toolbarBtnEl) {
        toolbarBtnEl = document.createElement('button');
        toolbarBtnEl.type = 'button';
        toolbarBtnEl.className = 'ag-sd-toolbar-btn notranslate';
        toolbarBtnEl.setAttribute('data-ag-no-i18n', '1');
        toolbarBtnEl.setAttribute('data-testid', 'ag-slash-deck-btn');
        toolbarBtnEl.innerHTML = createButtonSvg();
        attachButtonInteractions(toolbarBtnEl, false);
      }
      toolbarBtnEl.removeAttribute('title');
      toolbarBtnEl.setAttribute('aria-label', copy.btnTitle);
      applyBorderButtonStyle(toolbarBtnEl, false);

      const kids = Array.from(toolbar.children || []).filter((ch) => ch !== toolbarBtnEl);
      const refNode =
        kids.find((ch) => ch.classList?.contains('ag-cs-toolbar-pin-group') || ch.classList?.contains('ag-cs-dock-toolbar-btn')) ||
        kids.find((ch) => !ch.classList?.contains('wm-capsule-host')) ||
        null;

      if (refNode) {
        if (toolbarBtnEl.parentElement !== toolbar || toolbarBtnEl.nextElementSibling !== refNode) {
          toolbar.insertBefore(toolbarBtnEl, refNode);
        }
      } else if (toolbarBtnEl.parentElement !== toolbar) {
        toolbar.appendChild(toolbarBtnEl);
      }
    } else {
      if (hoveredBtn === toolbarBtnEl) hoveredBtn = null;
      if (tooltipAnchorBtn === toolbarBtnEl) hideTooltip();
      toolbarBtnEl?.remove();
      if (!edgeBtnEl) {
        edgeBtnEl = document.createElement('button');
        edgeBtnEl.type = 'button';
        edgeBtnEl.className = 'ag-sd-edge-btn notranslate';
        edgeBtnEl.setAttribute('data-ag-no-i18n', '1');
        edgeBtnEl.setAttribute('data-testid', 'ag-slash-deck-btn');
        attachButtonInteractions(edgeBtnEl, true);
      }
      edgeBtnEl.innerHTML = `${createButtonSvg()}<span>${copy.edgeLabel}</span>`;
      edgeBtnEl.removeAttribute('title');
      edgeBtnEl.setAttribute('aria-label', copy.btnTitle);
      applyBorderButtonStyle(edgeBtnEl, true);
      if (edgeBtnEl.parentElement !== document.body && document.body) {
        document.body.appendChild(edgeBtnEl);
      }
    }

    if (tooltipAnchorBtn && hoveredBtn === tooltipAnchorBtn && tooltipAnchorBtn.isConnected) {
      showTooltip(tooltipAnchorBtn);
    }
  }

  function ensureOverlayRoot() {
    if (hostEl && hostEl.isConnected && shadowRoot) return;
    hostEl = document.createElement('div');
    hostEl.id = 'ag-slash-deck-host';
    hostEl.className = 'notranslate';
    hostEl.setAttribute('data-ag-no-i18n', '1');
    hostEl.style.cssText = 'position:fixed;inset:0;z-index:2147483500;pointer-events:none;display:none;';
    shadowRoot = hostEl.attachShadow({ mode: 'open' });
    shadowRoot.innerHTML = `
      <style>
        :host { all: initial; font-family: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
        * { box-sizing: border-box; }
        .backdrop { position: fixed; inset: 0; pointer-events: auto; background: rgba(0, 0, 0, 0.22); }
        .panel {
          position: fixed; top: 48px; right: 16px;
          width: min(690px, calc(100vw - 28px)); max-height: min(80vh, 740px);
          display: flex; flex-direction: column; border-radius: 14px;
          border: 1px solid var(--sd-border); background: var(--sd-bg); color: var(--sd-fg);
          box-shadow: 0 18px 48px rgba(0, 0, 0, 0.34); pointer-events: auto; overflow: hidden;
        }
        .header { padding: 12px 14px 10px; border-bottom: 1px solid var(--sd-border); display: flex; flex-direction: column; gap: 9px; }
        .title-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
        .title-left { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; }
        .badge-count {
          font-size: 11px; font-weight: 600; padding: 2px 7px; border-radius: 999px;
          background: color-mix(in srgb, var(--sd-accent) 16%, transparent); color: var(--sd-accent);
        }
        .header-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
        .icon-btn, .lang-select {
          height: 26px; padding: 0 8px; border-radius: 7px; border: 1px solid var(--sd-border);
          background: var(--sd-card); color: var(--sd-fg); font-size: 11px; cursor: pointer;
          display: inline-flex; align-items: center; gap: 4px; outline: none;
        }
        .lang-select { background: var(--sd-select-bg); padding: 0 6px; }
        .icon-btn:hover, .lang-select:hover { background: var(--sd-card-hover); }
        .icon-btn.active { border-color: var(--sd-accent); color: var(--sd-accent); }
        .search-row { display: grid; grid-template-columns: 1fr 0.72fr; gap: 8px; }
        .input-box {
          width: 100%; height: 34px; padding: 0 10px; border-radius: 8px;
          border: 1px solid var(--sd-border); background: var(--sd-card); color: var(--sd-fg);
          font-size: 13px; outline: none;
        }
        .input-box:focus { border-color: var(--sd-accent); }
        .tabs { display: flex; flex-wrap: wrap; gap: 5px; }
        .tab {
          padding: 4px 9px; border-radius: 999px; border: 1px solid var(--sd-border);
          background: transparent; color: var(--sd-muted); font-size: 11.5px; cursor: pointer;
        }
        .tab:hover { color: var(--sd-fg); background: var(--sd-card); }
        .tab.active {
          background: color-mix(in srgb, var(--sd-accent) 16%, transparent);
          border-color: color-mix(in srgb, var(--sd-accent) 45%, transparent);
          color: var(--sd-accent); font-weight: 600;
        }
        .list { flex: 1; overflow-y: auto; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
        .card {
          border: 1px solid var(--sd-border); border-radius: 10px; padding: 10px 12px;
          background: var(--sd-card); display: flex; flex-direction: column; gap: 6px;
          transition: border-color 100ms ease, background 100ms ease;
        }
        .card:hover, .card.selected {
          border-color: color-mix(in srgb, var(--sd-accent) 55%, var(--sd-border));
          background: var(--sd-card-hover);
        }
        .card.disabled-item { opacity: 0.58; }
        .card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
        .cmd-left { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
        .fav-btn {
          width: 22px; height: 22px; padding: 0; border: 0; border-radius: 6px;
          background: transparent; color: var(--sd-muted); font-size: 14px; line-height: 1; cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center;
        }
        .fav-btn:hover { background: var(--sd-card-hover); color: #eab308; }
        .fav-btn.is-fav { color: #eab308; }
        .cmd-name {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 13.5px; font-weight: 700; color: var(--sd-accent);
        }
        .cmd-title { font-size: 13px; font-weight: 600; color: var(--sd-fg); }
        .tag { font-size: 10.5px; padding: 1px 6px; border-radius: 5px; border: 1px solid var(--sd-border); color: var(--sd-muted); }
        .tag.hot { border-color: color-mix(in srgb, var(--sd-accent) 40%, transparent); color: var(--sd-accent); }
        .card-actions { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
        .act-btn {
          height: 25px; padding: 0 9px; border-radius: 6px; border: 1px solid var(--sd-border);
          background: var(--sd-bg); color: var(--sd-fg); font-size: 11.5px; font-weight: 500; cursor: pointer;
        }
        .act-btn:hover { border-color: var(--sd-accent); color: var(--sd-accent); }
        .act-btn.primary { background: var(--sd-accent); border-color: var(--sd-accent); color: #fff; }
        .act-btn.primary:hover { filter: brightness(1.08); color: #fff; }
        .summary { font-size: 12.5px; line-height: 1.5; color: var(--sd-fg); }
        .detail { font-size: 11.5px; line-height: 1.45; color: var(--sd-muted); }
        .example {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 11px; color: var(--sd-muted); padding: 4px 7px; border-radius: 6px;
          background: color-mix(in srgb, var(--sd-fg) 4%, transparent); word-break: break-all;
        }
        .footer {
          padding: 7px 14px; border-top: 1px solid var(--sd-border);
          display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: var(--sd-muted);
        }
        .empty { text-align: center; padding: 36px 16px; color: var(--sd-muted); font-size: 13px; }
        .toast {
          position: fixed; bottom: 24px; right: 24px; z-index: 2147483600;
          padding: 8px 14px; border-radius: 8px; font-size: 12.5px; font-weight: 600;
          background: #18181b; color: #fff; border: 1px solid rgba(255,255,255,0.16);
          box-shadow: 0 10px 26px rgba(0,0,0,0.3); pointer-events: none; opacity: 0; transition: opacity 150ms ease;
        }
        .toast.show { opacity: 1; }
      </style>
      <div class="backdrop"></div>
      <div class="panel" role="dialog" aria-label="SlashDeck">
        <div class="header">
          <div class="title-row">
            <div class="title-left">
              <span id="sd-title">SlashDeck</span>
              <span class="badge-count" id="sd-count">0</span>
            </div>
            <div class="header-actions">
              <button class="icon-btn" id="sd-dock" type="button"></button>
              <select class="lang-select" id="sd-lang" aria-label="Language"></select>
              <button class="icon-btn" id="sd-toggle-disabled" type="button"></button>
              <button class="icon-btn" id="sd-refresh" type="button"></button>
              <button class="icon-btn" id="sd-close" type="button">✕</button>
            </div>
          </div>
          <div class="search-row">
            <input class="input-box" id="sd-search" type="search" autocomplete="off" />
            <input class="input-box" id="sd-extra" type="text" autocomplete="off" />
          </div>
          <div class="tabs" id="sd-tabs"></div>
        </div>
        <div class="list" id="sd-list"></div>
        <div class="footer">
          <span id="sd-footer-hint"></span>
          <span id="sd-status"></span>
        </div>
      </div>
      <div class="toast" id="sd-toast"></div>
    `;

    const langSelect = shadowRoot.getElementById('sd-lang');
    for (const opt of LANG_OPTIONS) {
      const o = document.createElement('option');
      o.value = opt.id;
      o.textContent = opt.label;
      langSelect.appendChild(o);
    }
    langSelect.addEventListener('change', (e) => {
      const nextLang = e.target.value;
      state.prefs = { ...state.prefs, lang: nextLang };
      sendBridge({ type: 'patchPrefs', patch: { lang: nextLang } });
      renderPanel();
      syncBorderButton();
    });

    shadowRoot.querySelector('.backdrop').addEventListener('click', () => setOpen(false));
    shadowRoot.getElementById('sd-close').addEventListener('click', () => setOpen(false));
    shadowRoot.getElementById('sd-refresh').addEventListener('click', () => {
      shadowRoot.getElementById('sd-status').textContent = t().scanning;
      sendBridge({ type: 'refresh' });
    });
    shadowRoot.getElementById('sd-dock').addEventListener('click', () => {
      const order = ['auto', 'toolbar', 'edge'];
      const cur = order.indexOf(state.prefs?.dockMode || 'auto');
      const nextDock = order[(cur + 1) % order.length];
      state.prefs = { ...state.prefs, dockMode: nextDock };
      sendBridge({ type: 'patchPrefs', patch: { dockMode: nextDock } });
      renderPanel();
      syncBorderButton();
    });
    shadowRoot.getElementById('sd-toggle-disabled').addEventListener('click', () => {
      const next = !state.prefs?.showDisabled;
      state.prefs = { ...state.prefs, showDisabled: next };
      state.selectedIndex = 0;
      sendBridge({ type: 'patchPrefs', patch: { showDisabled: next } });
      renderPanel();
    });

    const searchEl = shadowRoot.getElementById('sd-search');
    const extraEl = shadowRoot.getElementById('sd-extra');
    searchEl.addEventListener('input', (e) => {
      state.query = e.target.value || '';
      state.selectedIndex = 0;
      renderPanel();
    });
    extraEl.addEventListener('input', (e) => {
      state.extraText = e.target.value || '';
    });

    const handlePanelKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        return;
      }
      const filtered = getFilteredCommands();
      if (!filtered.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.selectedIndex = (state.selectedIndex + 1) % filtered.length;
        renderListOnly(filtered);
        shadowRoot.querySelector('.card.selected')?.scrollIntoView?.({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.selectedIndex = (state.selectedIndex - 1 + filtered.length) % filtered.length;
        renderListOnly(filtered);
        shadowRoot.querySelector('.card.selected')?.scrollIntoView?.({ block: 'nearest' });
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const chosen = filtered[state.selectedIndex] || filtered[0];
        if (chosen) {
          const mode = chosen.surface === 'cli' ? 'copy' : (chosen.needsArgs && !state.extraText.trim() ? 'fill' : 'run');
          invokeCommand(chosen, mode, state.extraText);
        }
      }
    };
    searchEl.addEventListener('keydown', handlePanelKeyDown);
    extraEl.addEventListener('keydown', handlePanelKeyDown);

    (document.body || document.documentElement).appendChild(hostEl);
  }

  function showToast(msg) {
    ensureOverlayRoot();
    const toast = shadowRoot?.getElementById('sd-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    if (toastHideTimer) clearTimeout(toastHideTimer);
    toastHideTimer = trackTimeout(() => toast.classList.remove('show'), 2200);
  }

  function applyThemeVarsToHost() {
    if (!hostEl) return;
    const th = readHostTheme();
    hostEl.style.setProperty('--sd-bg', th.bg);
    hostEl.style.setProperty('--sd-card', th.card);
    hostEl.style.setProperty('--sd-card-hover', th.cardHover);
    hostEl.style.setProperty('--sd-fg', th.fg);
    hostEl.style.setProperty('--sd-muted', th.muted);
    hostEl.style.setProperty('--sd-border', th.border);
    hostEl.style.setProperty('--sd-select-bg', th.selectBg);
    hostEl.style.setProperty('--sd-accent', th.accent);
  }

  function getFilteredCommands() {
    const items = Array.isArray(state.catalog?.commands) ? state.catalog.commands : [];
    const favSet = new Set(state.prefs?.favorites || []);
    const recentList = state.prefs?.recent || [];
    const recentIndex = new Map(recentList.map((n, i) => [n, i]));
    const showDisabled = Boolean(state.prefs?.showDisabled);
    const q = state.query.trim().toLowerCase();

    const filtered = items.filter((cmd) => {
      if (!showDisabled && cmd.disabled) return false;
      if (state.category === 'favorites') {
        if (!favSet.has(cmd.name)) return false;
      } else if (state.category === 'recent') {
        if (!recentIndex.has(cmd.name)) return false;
      } else if (state.category !== 'all' && cmd.category !== state.category) {
        return false;
      }
      if (!q) return true;
      const extraAll = Object.values(COMMAND_EXTRA_I18N[cmd.name] || {}).flatMap((x) => [x.title, x.summary]);
      const hay = [
        '/' + cmd.name,
        cmd.name,
        cmd.title,
        cmd.titleEn,
        cmd.summary,
        cmd.summaryEn,
        cmd.detail,
        cmd.detailEn,
        cmd.sourceLabel,
        cmd.sourceLabelEn,
        ...extraAll,
        ...(cmd.keywords || []),
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((part) => hay.includes(part));
    });

    if (state.category === 'recent') {
      return [...filtered].sort((a, b) => (recentIndex.get(a.name) ?? 999) - (recentIndex.get(b.name) ?? 999));
    }
    if (state.category === 'all' && !q) {
      return [...filtered].sort((a, b) => (favSet.has(a.name) ? 0 : 1) - (favSet.has(b.name) ? 0 : 1));
    }
    return filtered;
  }

  function renderTabs() {
    const tabsEl = shadowRoot?.getElementById('sd-tabs');
    if (!tabsEl) return;
    const copy = t();
    const catMap = copy.categories || {};
    const favCount = (state.prefs?.favorites || []).length;
    const recentCount = (state.prefs?.recent || []).length;
    const cats = [
      { id: 'all', label: copy.allTab || catMap.all || 'All', count: state.catalog?.stats?.enabled || 0 },
      { id: 'favorites', label: copy.favTab, count: favCount },
      { id: 'recent', label: copy.recentTab, count: recentCount },
      ...(state.catalog?.categories || []).filter((c) => c.id !== 'all').map((c) => ({
        id: c.id,
        label: catMap[c.id] || c.labelEn || c.label,
        count: c.count,
      })),
    ];

    tabsEl.innerHTML = '';
    for (const cat of cats) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tab' + (state.category === cat.id ? ' active' : '');
      btn.textContent = `${cat.label} (${cat.count})`;
      btn.addEventListener('click', () => {
        state.category = cat.id;
        state.selectedIndex = 0;
        renderPanel();
      });
      tabsEl.appendChild(btn);
    }
  }

  function renderListOnly(filtered) {
    const listEl = shadowRoot?.getElementById('sd-list');
    const countEl = shadowRoot?.getElementById('sd-count');
    if (!listEl) return;
    const lang = curLang();
    const copy = t();
    const useEnSource = lang !== 'zh-CN' && lang !== 'zh-TW';
    const favSet = new Set(state.prefs?.favorites || []);
    if (countEl) countEl.textContent = String(filtered.length);
    if (state.selectedIndex >= filtered.length) state.selectedIndex = 0;

    listEl.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = copy.empty;
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach((cmd, idx) => {
      const localized = resolveCommandTexts(cmd, lang);
      const isFav = favSet.has(cmd.name);
      const card = document.createElement('div');
      card.className =
        'card' +
        (idx === state.selectedIndex ? ' selected' : '') +
        (cmd.disabled ? ' disabled-item' : '');

      const top = document.createElement('div');
      top.className = 'card-top';

      const left = document.createElement('div');
      left.className = 'cmd-left';

      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = 'fav-btn' + (isFav ? ' is-fav' : '');
      favBtn.textContent = isFav ? '★' : '☆';
      favBtn.title = isFav ? copy.favDelTitle : copy.favAddTitle;
      favBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const nextFavs = isFav
          ? (state.prefs.favorites || []).filter((x) => x !== cmd.name)
          : [cmd.name, ...(state.prefs.favorites || [])];
        state.prefs = { ...state.prefs, favorites: nextFavs };
        sendBridge({ type: 'toggleFavorite', name: cmd.name });
        renderPanel();
      });
      left.appendChild(favBtn);

      const nameSpan = document.createElement('span');
      nameSpan.className = 'cmd-name';
      nameSpan.textContent = `/${cmd.name}`;
      left.appendChild(nameSpan);

      const titleSpan = document.createElement('span');
      titleSpan.className = 'cmd-title';
      titleSpan.textContent = localized.title;
      left.appendChild(titleSpan);

      if (cmd.hot) {
        const hotTag = document.createElement('span');
        hotTag.className = 'tag hot';
        hotTag.textContent = copy.hotTag;
        left.appendChild(hotTag);
      }

      const srcLabel = useEnSource ? (cmd.sourceLabelEn || cmd.sourceLabel) : cmd.sourceLabel;
      const srcTag = document.createElement('span');
      srcTag.className = 'tag';
      srcTag.textContent = cmd.disabled ? `${srcLabel} · ${copy.disabledSuffix}` : srcLabel;
      left.appendChild(srcTag);

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      if (cmd.surface === 'cli') {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'act-btn primary';
        copyBtn.textContent = copy.copyCliBtn;
        copyBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          invokeCommand(cmd, 'copy', state.extraText);
        });
        actions.appendChild(copyBtn);
      } else {
        const fillBtn = document.createElement('button');
        fillBtn.type = 'button';
        fillBtn.className = 'act-btn';
        fillBtn.textContent = copy.fillBtn;
        fillBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          invokeCommand(cmd, 'fill', state.extraText);
        });

        const runBtn = document.createElement('button');
        runBtn.type = 'button';
        runBtn.className = 'act-btn primary';
        runBtn.textContent = copy.runBtn;
        runBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          invokeCommand(cmd, 'run', state.extraText);
        });

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'act-btn';
        copyBtn.textContent = copy.copyBtn;
        copyBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          invokeCommand(cmd, 'copy', state.extraText);
        });

        actions.append(fillBtn, runBtn, copyBtn);
      }

      top.append(left, actions);
      card.appendChild(top);

      const summary = document.createElement('div');
      summary.className = 'summary';
      summary.textContent = localized.summary;
      card.appendChild(summary);

      if (localized.detail && localized.detail !== localized.summary) {
        const detail = document.createElement('div');
        detail.className = 'detail';
        detail.textContent = localized.detail;
        card.appendChild(detail);
      }

      if (cmd.example) {
        const ex = document.createElement('div');
        ex.className = 'example';
        ex.textContent = `${copy.examplePrefix}${cmd.example}`;
        card.appendChild(ex);
      }

      card.addEventListener('click', () => {
        state.selectedIndex = idx;
        renderListOnly(filtered);
      });

      listEl.appendChild(card);
    });
  }

  function renderPanel() {
    ensureOverlayRoot();
    applyThemeVarsToHost();
    const copy = t();
    shadowRoot.getElementById('sd-title').textContent = copy.title;
    shadowRoot.getElementById('sd-search').placeholder = copy.searchPlaceholder;
    shadowRoot.getElementById('sd-extra').placeholder = copy.extraPlaceholder;
    shadowRoot.getElementById('sd-lang').value = curLang();
    shadowRoot.getElementById('sd-refresh').textContent = copy.refresh;
    shadowRoot.getElementById('sd-footer-hint').textContent = copy.footerHint;

    const dockBtn = shadowRoot.getElementById('sd-dock');
    const dm = state.prefs?.dockMode || 'auto';
    dockBtn.textContent = dm === 'toolbar' ? copy.dockToolbar : dm === 'edge' ? copy.dockEdge : copy.dockAuto;

    const disBtn = shadowRoot.getElementById('sd-toggle-disabled');
    disBtn.textContent = copy.showDisabled;
    disBtn.classList.toggle('active', Boolean(state.prefs?.showDisabled));

    if (state.catalog?.stats) {
      shadowRoot.getElementById('sd-status').textContent = copy.statusCount(state.catalog.stats.enabled);
    }
    renderTabs();
    renderListOnly(getFilteredCommands());
  }

  function setOpen(nextOpen) {
    state.open = Boolean(nextOpen);
    ensureOverlayRoot();
    if (state.open) {
      applyThemeVarsToHost();
      hostEl.style.display = 'block';
      renderPanel();
      sendBridge({ type: 'refresh' });
      trackTimeout(() => {
        const searchEl = shadowRoot?.getElementById('sd-search');
        searchEl?.focus();
        searchEl?.select();
      }, 20);
    } else if (hostEl) {
      hostEl.style.display = 'none';
    }
    syncBorderButton();
  }

  function scheduleSync() {
    if (state.destroyed || syncScheduled) return;
    syncScheduled = true;
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 16);
    raf(() => {
      syncScheduled = false;
      if (!state.destroyed) syncBorderButton();
    });
  }

  function onGlobalKeyDown(e) {
    if (state.destroyed) return;
    if (e.altKey && (e.key === '/' || e.code === 'Slash')) {
      e.preventDefault();
      setOpen(!state.open);
    } else if (e.key === 'Escape' && state.open) {
      e.preventDefault();
      setOpen(false);
    }
  }

  window.addEventListener('keydown', onGlobalKeyDown, true);
  window.addEventListener('blur', hideTooltip);

  if (typeof MutationObserver === 'function' && document.body) {
    observer = new MutationObserver(() => scheduleSync());
    observer.observe(document.body, { childList: true, subtree: true });
  }
  syncTimer = setInterval(syncBorderButton, 2000);

  window[GLOBAL_KEY] = {
    setState(payload) {
      if (!payload || typeof payload !== 'object') return;
      const prevDock = state.prefs?.dockMode;
      const prevLang = state.prefs?.lang;
      if (payload.catalog) state.catalog = payload.catalog;
      if (payload.prefs) state.prefs = payload.prefs;
      if (state.open) renderPanel();
      if (prevDock !== state.prefs?.dockMode || prevLang !== state.prefs?.lang) syncBorderButton();
    },
    invoke(cmd, mode, extraText) {
      return invokeCommand(cmd, mode, extraText);
    },
    toggle() {
      setOpen(!state.open);
    },
  };

  window[CLEANUP_KEY] = () => {
    state.destroyed = true;
    clearTrackedTimers();
    if (syncTimer) clearInterval(syncTimer);
    if (observer) observer.disconnect();
    window.removeEventListener('keydown', onGlobalKeyDown, true);
    window.removeEventListener('blur', hideTooltip);
    hoveredBtn = null;
    pressedBtn = null;
    tooltipAnchorBtn = null;
    tooltipEl?.remove();
    toolbarBtnEl?.remove();
    edgeBtnEl?.remove();
    hostEl?.remove();
    delete window[GLOBAL_KEY];
    delete window[CLEANUP_KEY];
  };

  syncBorderButton();
})();
