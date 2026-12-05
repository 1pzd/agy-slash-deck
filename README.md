<div align="center">

<img src="assets/banner.svg" alt="SlashDeck Banner" width="840" />

# SlashDeck (`agy-slash-deck`)

**One-click border shortcut & searchable bilingual command deck for Google Antigravity**

<p>
  <img src="https://img.shields.io/badge/Antigravity-2.33%2B%20%7C%202.36.x-18181b?style=flat-square" alt="Antigravity" />
  <img src="https://img.shields.io/badge/Dependencies-Zero-2f855a?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-3b82f6?style=flat-square" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/i18n-ZH--CN%20%7C%20EN-d97757?style=flat-square" alt="Bilingual" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-d97757?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <b>English</b> · <a href="README.zh-CN.md">简体中文</a>
</p>

</div>

---

## Overview

**SlashDeck** (`agy-slash-deck`) adds an unobtrusive **`/` button** to an idle spot on your Antigravity window border (or opens inside the native side pane). Click once—or press `Alt + /`—to expand a live, searchable command deck containing **every `/slash` command available in your current environment**, complete with bilingual Chinese/English explanations, favorites, recent history, and one-click insertion or execution.

- **Zero third-party dependencies**: Pure Node.js ESM (`>= 20`) with a built-in RFC6455 WebSocket client compatible across Node and Electron runtimes.
- **Zero host binary modifications**: Never touches Antigravity installation files or modifies `~/.gemini/config/config.json`. Everything cleans up automatically when disabled or exited.

## Features

- **Border Shortcut + `Alt + /` Hotkey**:
  - Automatically docks inside the conversation toolbar (`auto`), forces toolbar (`toolbar`), or floats cleanly on the right window edge (`edge`).
  - Automatically adapts to your current host light/dark theme and color palette (including `Claude Studio` palettes).
- **Live Command Discovery**:
  - Aggregates built-in desktop commands (`/plan`, `/grill-me`, `/compact`, `/btw`, `/boost`, `/goal`, `/swarm`, `/browser`, `/learn`, etc.).
  - Scans built-in skills, global `~/.gemini/config/plugins/*/skills/`, user workflows, active workspace `.agents/` customizations, and `agy` CLI reference commands.
  - Respects `disable-slash-command: true`, deduplicates shared plugin skills, and reads enabled/disabled plugin states safely.
- **Bilingual Chinese & English Docs (`中文` / `EN`)**:
  - Ships with curated Chinese & English summaries, details, and usage examples, plus live `SKILL.md` parsing for any newly installed third-party plugins.
- **Favorites, Recent History & Instant Invocation**:
  - Star (`★`) frequently used commands and jump straight to recently invoked ones (persisted in `PLUGIN_DATA/prefs.json`).
  - **Insert**: Inserts `/command` into the active Lexical composer and automatically selects the native slash menu chip when available.
  - **▶ Run**: Inserts `/command` (with optional inline arguments) and submits immediately.
  - **Copy / Copy CLI**: Copies the command string to your clipboard.
- **Native Aux Pane Dual-Entry**:
  - Also registered as a standard Antigravity Aux Pane UI sidecar (`⋮ → Plugins → SlashDeck`), sharing live preferences with the border overlay.

## Installation

### Option 1: Install script (recommended for local repo)

```bash
git clone https://github.com/1pzd/agy-slash-deck.git
cd agy-slash-deck
node scripts/install.mjs
```

This installs the plugin directly into `~/.gemini/config/plugins/agy-slash-deck`.

### Option 2: Manual clone

```bash
# macOS / Linux
git clone https://github.com/1pzd/agy-slash-deck.git "$HOME/.gemini/config/plugins/agy-slash-deck"
```

```powershell
# Windows (PowerShell)
git clone https://github.com/1pzd/agy-slash-deck.git "$env:USERPROFILE\.gemini\config\plugins\agy-slash-deck"
```

> **Note on Border Shortcut**: The floating border button uses Antigravity's built-in Chrome DevTools Protocol (`--remote-debugging-port=0`). If you launch Antigravity without remote debugging, the native Aux Pane (`⋮ → Plugins → SlashDeck`) still works out of the box.

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Alt + /` | Toggle SlashDeck floating overlay |
| `↑` / `↓` | Navigate filtered commands |
| `Enter` | Insert or invoke highlighted command |
| `Esc` | Close SlashDeck overlay |

## Project Structure

```text
agy-slash-deck/
├── plugin.json                    # Antigravity plugin manifest
├── assets/
│   ├── banner.svg                 # Repository banner
│   └── logo.svg                   # Plugin icon
├── scripts/
│   └── install.mjs                # Cross-platform local installer
├── sidecars/
│   └── deck/
│       ├── sidecar.json           # Aux Pane sidecar config
│       ├── main.mjs               # Sidecar HTTP server & host watchdog
│       ├── command-catalog.mjs    # Live scanner & bilingual catalog
│       ├── prefs-store.mjs        # Atomic prefs persistence
│       ├── cdp-overlay.mjs        # Zero-dep RFC6455 CDP bridge
│       ├── injected-client.js     # Shadow DOM overlay & composer bridge
│       └── index.html             # Native Aux Pane UI
└── test/                          # Node built-in test suite
```

## Development & Testing

```bash
npm run check
npm test
```

## License

[Apache-2.0](LICENSE)
