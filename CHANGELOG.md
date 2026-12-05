# Changelog

All notable changes to **SlashDeck (`agy-slash-deck`)** will be documented in this file.

## [1.0.0] - 2026-12-05

### Added
- Initial public release of **SlashDeck (`agy-slash-deck`)**.
- Border shortcut button (`auto` / `toolbar` / `edge` dock modes) and `Alt + /` global toggle with Shadow DOM style isolation.
- Live command discovery across built-in commands, built-in skills, installed plugins, global workflows, workspace `.agents/`, and `agy` CLI commands.
- Full Chinese & English bilingual descriptions (`中文` / `EN` instant toggle), live search, category tabs, favorites (`★`), and recent command history persisted in `PLUGIN_DATA/prefs.json`.
- One-click Lexical composer insertion (with native slash menu chip auto-selection) and immediate execution.
- Native Antigravity Aux Pane UI sidecar (`SIDECAR_UI_ENTRYPOINT_AUX_PANE`) sharing real-time state with the window overlay.
- Built-in zero-dependency RFC6455 WebSocket CDP client and automated `node:test` test suite.
