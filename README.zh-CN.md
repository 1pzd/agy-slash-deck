<div align="center">

<img src="assets/banner.svg" alt="SlashDeck Banner" width="840" />

# SlashDeck (`agy-slash-deck`)

**为 Google Antigravity 打造的边框一键斜杠控制台 · 实时全量命令扫描 · 中英双语详解 · 搜索与一键调用**

<p>
  <img src="https://img.shields.io/badge/Antigravity-2.33%2B%20%7C%202.36.x-18181b?style=flat-square" alt="Antigravity" />
  <img src="https://img.shields.io/badge/Dependencies-Zero-2f855a?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-3b82f6?style=flat-square" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/i18n-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87%20%7C%20EN-d97757?style=flat-square" alt="Bilingual" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-d97757?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <a href="README.md">English</a> · <b>简体中文</b>
</p>

</div>

---

## 简介

**SlashDeck**（`agy-slash-deck`）在 Antigravity 窗口边框空闲位置添加一个精巧的 **`/` 按键**（同时注册为原生右侧辅助栏插件）。只需轻轻一点或按下 `Alt + /`，即可瞬间展开你当前环境中**所有可用的 `/` 命令图鉴**，提供详尽中文解释、即时搜索、收藏置顶、最近使用记录，以及一键填入/立即调用。

- **零第三方依赖**：纯 Node.js ESM（`>= 20`），内置 RFC6455 WebSocket 实现，稳定兼容桌面端 Electron 与独立 Node 环境。
- **零侵入设计**：不修改任何 Antigravity 安装目录文件，不篡改 `~/.gemini/config/config.json`；关闭插件或退出宿主时自动干净卸载所有注入节点。

## 核心特性

- **边框快捷按键 + `Alt + /` 快捷键**
  - 支持在顶部面板切换 3 种停靠策略：`自动`（有对话顶栏时嵌入工具栏空闲位，无顶栏时悬浮右侧边缘）、`顶栏`、`右侧边`。
  - 采用 Shadow DOM 完全隔离样式，自动跟随宿主深浅色与第三方调色盘（如 `Claude Studio` 暖灰 / 黑曜石主题）。
- **实时扫描你当前拥有的全部 `/` 命令**
  - 自动汇总原生内置核心命令（`/plan`、`/grill-me`、`/compact`、`/btw`、`/boost`、`/goal`、`/swarm`、`/browser`、`/learn` 等）。
  - 动态扫描内置技能、`~/.gemini/config/plugins/*/skills/` 已安装插件技能、全局自定义工作流、项目 `.agents/` 技能以及 `agy` CLI 常用命令。
  - 自动过滤 `disable-slash-command: true` 内部辅助技能，自动去重多插件同名技能，并只读同步插件启停状态。
- **中英双语一键切换（`中文` / `EN`）**
  - 为常用内置命令及主流插件技能提供精炼中文标题、场景详述与示例；对于未来新安装的插件，自动解析 `SKILL.md` 的 frontmatter 并立即展示。
- **收藏置顶、最近使用与一键调用**
  - 支持点击 `★` 收藏高频命令并自动置顶，自动记录最近使用（持久化保存至 `PLUGIN_DATA/prefs.json`）。
  - **填入输入框**：写入当前 Lexical 编辑器并自动点选原生斜杠菜单转为正式命令标签（若无菜单匹配则保留 `/命令 ` 并聚焦光标等你补全）。
  - **▶ 立即调用**：填入命令（及顶部可选附带参数）后自动点击发送执行。
  - **复制 / 复制 CLI**：一键复制完整命令到剪贴板。
- **原生 Aux Pane 双入口协同**
  - 可在右上角 `⋮ → 插件 → SlashDeck` 打开右侧固定面板，所有收藏与偏好改动与主窗口浮层实时双向同步。

## 安装方法

### 方式一：本地克隆后运行一键安装脚本（推荐）

```bash
git clone https://github.com/1pzd/agy-slash-deck.git
cd agy-slash-deck
node scripts/install.mjs
```

脚本会自动将插件安装至 `~/.gemini/config/plugins/agy-slash-deck`（若检测到早期预览版 `slash-commands` 也会顺带清理）。

### 方式二：直接克隆到 Antigravity 插件目录

```powershell
# Windows (PowerShell)
git clone https://github.com/1pzd/agy-slash-deck.git "$env:USERPROFILE\.gemini\config\plugins\agy-slash-deck"
```

```bash
# macOS / Linux
git clone https://github.com/1pzd/agy-slash-deck.git "$HOME/.gemini/config/plugins/agy-slash-deck"
```

> **关于边框按键**：边框快捷浮层需要 Antigravity 以 `--remote-debugging-port=0` 启动（如已安装 `Claude Studio` 或 `Usage Monitor` 通常已默认开启）；即使未开启调试端口，原生右侧栏（`⋮ → 插件 → SlashDeck`）仍可正常浏览与复制命令。

## 快捷键说明

| 快捷键 | 功能 |
| :--- | :--- |
| `Alt + /` | 展开 / 收起 SlashDeck 命令浮层 |
| `↑` / `↓` | 上下切换高亮命令 |
| `Enter` | 填入或立即调用当前高亮命令 |
| `Esc` | 关闭命令浮层 |

## 开发与测试

```bash
npm run check
npm test
```

## 开源协议

[Apache-2.0](LICENSE)
