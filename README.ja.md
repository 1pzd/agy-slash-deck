<div align="center">

<img src="assets/banner.svg" alt="SlashDeck Banner" width="880" />

# SlashDeck (`agy-slash-deck`)

**Google Antigravity 向けワンクリック・ボーダー常駐スラッシュコマンドパレット**

<p>
  <a href="https://github.com/1pzd/agy-slash-deck/stargazers"><img src="https://img.shields.io/github/stars/1pzd/agy-slash-deck?style=flat-square&color=d97757" alt="GitHub Stars" /></a>
  <a href="https://github.com/1pzd/agy-slash-deck/releases"><img src="https://img.shields.io/github/v/release/1pzd/agy-slash-deck?style=flat-square&color=3b82f6" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Dependencies-Zero-2f855a?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-18181b?style=flat-square" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/i18n-5%20Languages-d97757?style=flat-square" alt="5 Languages" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-18181b?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <a href="README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <b>日本語</b> ·
  <a href="README.ko.md">한국어</a>
</p>

</div>

---

## 主な特徴

- **ボーダーボタン + `Alt + /`**：`自動` / `上部バー` / `右端` の3つの配置モードに対応。ライト/ダークテーマおよび `Claude Studio` 配色に自動適応します。
- **リアルタイム全量スキャン**：組み込みコマンド、組み込みスキル、導入済みプラグイン、ワークスペースの `.agents/`、`agy` CLI コマンドを一括収集します。
- **5言語UI対応**：`日本語`・`English`・`简体中文`・`繁體中文`・`한국어` をワンクリックで切り替え可能。
- **お気に入り & 履歴**：`★` でよく使うコマンドを上部にピン留めし、`PLUGIN_DATA/prefs.json` に自動保存します。
- **ワンクリック挿入 / 即時実行**：Lexical 入力欄へ `/command` を挿入し、ネイティブのスラッシュメニューチップを自動選択または即座に送信します。
- **依存ライブラリゼロ**：純粋な Node.js ESM (`>= 20`) + 内蔵 RFC6455 WebSocket 実装。ホストアプリ本体は一切変更しません。

## インストール方法

### 方法1：Antigravity のチャットからインストール

> **この Antigravity プラグインをインストールして：`https://github.com/1pzd/agy-slash-deck`**

### 方法2：ワンラインコマンドで導入

**macOS / Linux：**
```bash
curl -fsSL https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.sh | bash
```

**Windows (PowerShell)：**
```powershell
irm https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.ps1 | iex
```

### 方法3：Release ZIP パッケージから導入

[**GitHub Releases**](https://github.com/1pzd/agy-slash-deck/releases/latest) から **`agy-slash-deck-plugin.zip`** をダウンロードし、`~/.gemini/config/plugins/agy-slash-deck/` に展開して **Customizations → Plugins** で有効化してください。

## ショートカットキー

| キー | 動作 |
| :--- | :--- |
| `Alt + /` | SlashDeck パレットの表示 / 非表示 |
| `↑` / `↓` | コマンド選択を上下移動 |
| `Enter` | 選択中のコマンドを挿入または実行 |
| `Esc` | パレットを閉じる |

## ライセンス

[Apache-2.0](LICENSE) ライセンスのもとで公開されています。
