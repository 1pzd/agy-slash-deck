<div align="center">

<img src="assets/banner.svg" alt="SlashDeck Banner" width="880" />

# SlashDeck (`agy-slash-deck`)

**Google Antigravity 邊框一鍵斜線控制台 · 即時全量指令掃描 · 5 國語言介面 · 收藏置頂與一鍵執行**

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
  <b>繁體中文</b> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a>
</p>

</div>

---

## 核心特色

- **邊框快捷按鍵 + `Alt + /`**：支援 `自動` / `頂欄` / `右側邊` 三種停靠模式，自動跟隨宿主深淺色與 `Claude Studio` 配色。
- **即時掃描全量 `/指令`**：彙整原生核心指令、內建技能、已安裝外掛技能、工作區 `.agents/` 與 `agy` CLI 常用指令。
- **5 國語言即時切換**：支援 `繁體中文`、`简体中文`、`English`、`日本語`、`한국어`。
- **收藏置頂 & 最近使用**：點擊 `★` 收藏高頻指令，自動記錄最近呼叫並儲存至 `PLUGIN_DATA/prefs.json`。
- **一鍵填入 / 立即執行**：自動寫入 Lexical 編輯器並選取原生斜線標籤，支援附帶參數即時送出。
- **零外部相依**：純 Node.js ESM（`>= 20`），內建 RFC6455 WebSocket 客戶端，絕不改動宿主原檔。

## 快速安裝

### 方式一：請 Antigravity AI 直接安裝

> **幫我安裝這個 Antigravity 外掛：`https://github.com/1pzd/agy-slash-deck`**

### 方式二：一行指令安裝

**Windows (PowerShell)：**
```powershell
irm https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.ps1 | iex
```

**macOS / Linux：**
```bash
curl -fsSL https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.sh | bash
```

### 方式三：下載 Release ZIP 壓縮包

前往 [**GitHub Releases**](https://github.com/1pzd/agy-slash-deck/releases/latest) 下載 **`agy-slash-deck-plugin.zip`**，解壓至 `~/.gemini/config/plugins/agy-slash-deck/` 並在 **Customizations → Plugins** 啟用即可。

## 快捷鍵

| 快捷鍵 | 功能 |
| :--- | :--- |
| `Alt + /` | 展開 / 收合 SlashDeck 浮層 |
| `↑` / `↓` | 上下切換指令 |
| `Enter` | 填入或立即執行目前選取指令 |
| `Esc` | 關閉面板 |

## 授權條款

採用 [Apache-2.0](LICENSE) 授權條款。
