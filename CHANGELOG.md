# Changelog

All notable changes to **SlashDeck (`agy-slash-deck`)** will be documented in this file.

## [1.1.2] - 2026-12-05

### Improved
- Matched the border shortcut button's hover background and active press feedback directly to `Claude Studio` (`.ag-cs-toolbar-pin-btn`: neutral subtle `--secondary` / `--ag-cs-hover-wash` wash instead of orange tint).
- Simplified all UI titles and floating hover tooltip labels across all 5 languages to `SlashDeck`.

## [1.1.1] - 2026-12-05

### Improved
- Added vivid accent hover highlight (`mouseenter` / `focusin`) and subtle scale/elevation feedback to both the toolbar and edge `/` shortcut buttons.
- Replaced native Electron `title` hints (which often fail to appear inside frameless `-webkit-app-region: no-drag` titlebars) with an instant, viewport-clamped floating tooltip (`#ag-slash-deck-tooltip`) matching the host dark/light theme and 5 UI languages.

## [1.1.0] - 2026-12-05

### Added
- **5-language live UI & catalog**: `简体中文`, `繁體中文`, `English`, `日本語`, and `한국어` via shared `sidecars/deck/ui-locales.js` and an instant language selector.
- **5-language README suite**: `README.md`, `README.zh-CN.md`, `README.zh-TW.md`, `README.ja.md`, and `README.ko.md`.
- **Easy distribution & installers**:
  - Zero-dependency cross-platform ZIP packager (`scripts/pack.mjs`, generating `agy-slash-deck-vX.Y.Z.zip`, `agy-slash-deck-plugin.zip`, and `SHA256SUMS.txt`).
  - One-line PowerShell installer (`scripts/install.ps1`) and Bash installer (`scripts/install.sh`).
  - GitHub Actions CI (`ci.yml`) and automated Tag Release workflow (`release.yml`).
  - `CONTRIBUTING.md` and GitHub Issue templates.

### Fixed
- Redesigned `assets/banner.svg` with clean grid separation and right-aligned card descriptions (verified zero text overlap).

## [1.0.0] - 2026-12-05

### Added
- Initial public release of **SlashDeck (`agy-slash-deck`)** under the Apache-2.0 License.
- Border shortcut button (`auto` / `toolbar` / `edge` dock modes), `Alt + /` toggle, live command scanner, favorites (`★`), recent history, and one-click Lexical composer insertion & execution.
