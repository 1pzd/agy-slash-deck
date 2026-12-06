<div align="center">

<img src="assets/banner.svg" alt="SlashDeck Banner" width="880" />

# SlashDeck (`agy-slash-deck`)

**One-click border shortcut, live command atlas, and instant execution deck for Google Antigravity**

<p>
  <a href="https://github.com/1pzd/agy-slash-deck/stargazers"><img src="https://img.shields.io/github/stars/1pzd/agy-slash-deck?style=flat-square&color=d97757" alt="GitHub Stars" /></a>
  <a href="https://github.com/1pzd/agy-slash-deck/releases"><img src="https://img.shields.io/github/v/release/1pzd/agy-slash-deck?style=flat-square&color=3b82f6" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Dependencies-Zero-2f855a?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-18181b?style=flat-square" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/i18n-5%20Languages-d97757?style=flat-square" alt="5 Languages" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-18181b?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <b>English</b> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a>
</p>

[Live Demo](https://1pzd.github.io/agy-slash-deck/) · [Features](#features) · [Quick Install](#quick-install) · [Shortcuts](#keyboard-shortcuts) · [11-in-1 Pack](https://github.com/1pzd/agy-plugins-pack) · [Discussions](https://github.com/1pzd/agy-slash-deck/discussions) · [Contributing](CONTRIBUTING.md)

<br />

<a href="https://1pzd.github.io/agy-slash-deck/">
  <img src="assets/demo.gif" alt="SlashDeck Interactive Demo — Hover toolbar shortcut, expand 87 live slash commands, scroll, star & invoke in one click" width="840" />
</a>

<sub>Hover the top-bar <code>/</code> button (or press <code>Alt + /</code>) → expand all live slash commands → scroll, star ★, insert, or run in one click.</sub>

</div>

---

> [!TIP]
> **Looking for the full Antigravity setup?** Try **[`agy-plugins-pack`](https://github.com/1pzd/agy-plugins-pack)** — a single one-line installer bundling **SlashDeck + Claude Studio + Usage Monitor + agy-fast + Tokless + Modern Web & Science suites** (11 plugins in 1 command, with full upstream credits).

## Why SlashDeck?

Typing `/` inside Antigravity only shows a narrow list of names without full explanations, examples, or cross-plugin grouping. **SlashDeck** puts a crisp **`/` button** in an idle corner of your window border (and a native Aux Pane in the side panel):

- **Click once (or press `Alt + /`)** to expand every `/slash` command available in your environment.
- **Search across all sources** — built-in core commands, built-in skills, installed plugins, workspace `.agents/` workflows, and `agy` CLI commands.
- **Star favorites, track recents, and invoke in one click** — insert into the Lexical composer (auto-selecting native slash chips) or run immediately.
- **5-language live UI** — switch instantly between `简体中文`, `繁體中文`, `English`, `日本語`, and `한국어`.

---

## Features

| Capability | Description |
| :--- | :--- |
| **Border Shortcut + `Alt + /`** | Smart docking modes (`Auto` / `Toolbar` / `Right Edge`) that adapt automatically to host light/dark & `Claude Studio` palettes. |
| **Live Environment Scanner** | Scans built-in commands, `~/.gemini/config/plugins/*/skills/`, global workflows, workspace `.agents/`, and `agy` CLI reference. |
| **Smart Filtering & Deduplication** | Respects `disable-slash-command: true`, deduplicates shared plugin skills, and reads enabled/disabled plugin states safely. |
| **One-Click Insert & ▶ Run** | Inserts `/command` (with optional suffix arguments), auto-picks native slash menu chips, or triggers immediate submission. |
| **Favorites & Recent History** | Star (`★`) key commands to pin them at the top; recently used commands are persisted in `PLUGIN_DATA/prefs.json`. |
| **Dual Entry (Overlay + Aux Pane)** | Works both as a border floating deck and as a native Antigravity Aux Pane (`⋮ → Plugins → SlashDeck`). |
| **Zero Dependencies & Non-Invasive** | Pure Node.js ESM (`>= 20`) with a built-in RFC6455 WebSocket client. Never touches host binaries or `config.json`. |

---

## Quick Install

### Option 1: Ask Antigravity AI to Install (Zero Friction)

Send this prompt directly inside Antigravity:

> **Install this Antigravity plugin for me: `https://github.com/1pzd/agy-slash-deck`**

### Option 2: One-Line Terminal Installer

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.ps1 | iex
```

**macOS / Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.sh | bash
```

### Option 3: Download Pre-Packaged ZIP Release

1. Download **`agy-slash-deck-plugin.zip`** from [**GitHub Releases**](https://github.com/1pzd/agy-slash-deck/releases/latest).
2. Extract it so `plugin.json` lives at:
   - Windows: `%USERPROFILE%\.gemini\config\plugins\agy-slash-deck\plugin.json`
   - macOS / Linux: `~/.gemini/config/plugins/agy-slash-deck/plugin.json`
3. Enable **SlashDeck** under **Customizations → Plugins** in Antigravity.

### Option 4: Clone & Run Local Installer

```bash
git clone https://github.com/1pzd/agy-slash-deck.git
cd agy-slash-deck
node scripts/install.mjs
```

> **Note on Border Button**: The floating border button connects via Antigravity's `--remote-debugging-port=0` (already enabled if you use `Claude Studio` or `Usage Monitor`). Even without remote debugging, the native Aux Pane (`⋮ → Plugins → SlashDeck`) remains fully functional.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Alt + /` | Toggle SlashDeck floating command deck |
| `↑` / `↓` | Move selection across filtered commands |
| `Enter` | Insert or invoke the selected command |
| `Esc` | Close the floating deck |

---

## Development & Packaging

```bash
# Syntax check & local catalog scan
npm run check

# Run unit tests (Node built-in test runner)
npm test

# Build release ZIP & SHA256SUMS.txt into dist/
npm run pack:zip

# Install / hot-update into local Antigravity plugins folder
npm run install:local
```

---

## Support the Project

If **SlashDeck** saves you time every day, please consider giving this repository a **Star ⭐** on GitHub!

## License

Licensed under the [Apache-2.0](LICENSE) License.
