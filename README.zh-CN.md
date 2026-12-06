<div align="center">

<img src="assets/banner.svg" alt="SlashDeck Banner" width="880" />

# SlashDeck (`agy-slash-deck`)

**Google Antigravity 边框一键斜杠控制台 · 实时全量命令扫描 · 5 国语言界面 · 收藏置顶与一键调用**

<p>
  <a href="https://github.com/1pzd/agy-slash-deck/stargazers"><img src="https://img.shields.io/github/stars/1pzd/agy-slash-deck?style=flat-square&color=d97757" alt="GitHub Stars" /></a>
  <a href="https://github.com/1pzd/agy-slash-deck/releases"><img src="https://img.shields.io/github/v/release/1pzd/agy-slash-deck?style=flat-square&color=3b82f6" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Dependencies-Zero-2f855a?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-18181b?style=flat-square" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/i18n-5%20%E5%9B%BD%E8%AF%AD%E8%A8%80-d97757?style=flat-square" alt="5 Languages" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-18181b?style=flat-square" alt="Apache-2.0 License" /></a>
</p>

<p>
  <a href="README.md">English</a> ·
  <b>简体中文</b> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a>
</p>

[在线交互预览](https://1pzd.github.io/agy-slash-deck/) · [核心特性](#核心特性) · [便捷安装](#便捷安装) · [快捷键](#快捷键说明) · [11 合 1 插件全家桶](https://github.com/1pzd/agy-plugins-pack) · [社区讨论](https://github.com/1pzd/agy-slash-deck/discussions) · [参与贡献](CONTRIBUTING.md)

<br />

<a href="https://1pzd.github.io/agy-slash-deck/">
  <img src="assets/demo.gif" alt="SlashDeck 交互演示动图 — 悬停顶栏 / 按钮、一键展开 87 条命令图鉴、滚轮浏览、收藏与一键调用" width="840" />
</a>

<sub>悬停顶栏 <code>/</code> 图标（或按 <code>Alt + /</code>）→ 一键展开 87 条实时扫描命令 → 滚轮浏览、点亮 ★ 收藏、一键填入或立即运行。</sub>

</div>

---

> [!TIP]
> **想一次性装齐所有 Antigravity 热门插件？** 查看 **[`agy-plugins-pack`](https://github.com/1pzd/agy-plugins-pack)** —— 集合了 **SlashDeck + Claude Studio + Usage Monitor + agy-fast + Tokless + 官方 Web/科研套件**（11 款插件一条命令全量安装，完整保留原作者署名）。

## 为什么做 SlashDeck？

在 Antigravity 对话框里只输入 `/` 时，往往只能看到密密麻麻的英文命令名，既缺乏完整中文说明和示例，也不方便集中检索插件与项目自定义技能。**SlashDeck** 在你的窗口边框空闲处加了一枚极简 **`/` 按键**（并同步支持右侧辅助栏面板）：

- **按一下（或按 `Alt + /`）** 瞬间展开当前环境中所有可用的 `/` 命令图鉴。
- **实时全量扫描** —— 原生内置命令、内置技能、全部已启用插件技能、工作区 `.agents/` 技能与工作流、`agy` CLI 常用命令一网打尽。
- **收藏置顶、最近使用与一键调用** —— 点击即填入当前 Lexical 输入框（自动点选原生斜杠标签），或配合可选参数立即发送执行。
- **5 国语言无缝切换** —— 界面与核心词库支持 `简体中文`、`繁體中文`、`English`、`日本語`、`한국어`。

---

## 核心特性

| 功能模块 | 详细说明 |
| :--- | :--- |
| **边框按键 + `Alt + /`** | 支持 3 种停靠策略（`自动` / `顶栏` / `右侧边`），自动适配宿主明暗主题与 `Claude Studio` 配色。 |
| **实时命令扫描引擎** | 自动扫描原生核心、内置技能、`~/.gemini/config/plugins/*/skills/`、全局工作流、项目 `.agents/` 与 `agy` CLI。 |
| **智能去重与过滤** | 自动跳过 `disable-slash-command: true` 内部辅助技能，合并多插件同名技能，只读同步插件启停状态。 |
| **填入输入框 & ▶ 立即调用** | 自动将 `/命令` 写入 Lexical 编辑器并尝试选中原生菜单标签；支持顶部预设附带参数，一键直接发送。 |
| **收藏夹 & 最近记录** | 点亮 `★` 收藏高频命令自动置顶，最近调用记录持久化保存至 `PLUGIN_DATA/prefs.json`。 |
| **双入口无缝协同** | 既可在主窗口边框一键弹出浮层，也可从 `⋮ → 插件 → SlashDeck` 固定到右侧辅助栏，状态实时互通。 |
| **零依赖 & 零侵入** | 纯 Node.js ESM（`>= 20`），内置 RFC6455 WebSocket 通信；不改宿主原文件、不改 `config.json`。 |

---

## 便捷安装

### 方式一：直接发给 Antigravity AI 一句话安装（最省心）

直接在 Antigravity 对话框里发送以下指令即可：

> **帮我安装这个 Antigravity 插件：`https://github.com/1pzd/agy-slash-deck`**

### 方式二：一行命令行在线安装（无需先 git clone）

**Windows (PowerShell)：**
```powershell
irm https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.ps1 | iex
```

**macOS / Linux：**
```bash
curl -fsSL https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.sh | bash
```

### 方式三：下载 Release ZIP 打包直装

1. 前往 [**GitHub Releases**](https://github.com/1pzd/agy-slash-deck/releases/latest) 下载打包好的 **`agy-slash-deck-plugin.zip`**。
2. 解压到你的 Antigravity 插件目录，确保目录结构包含：
   - Windows：`%USERPROFILE%\.gemini\config\plugins\agy-slash-deck\plugin.json`
   - macOS / Linux：`~/.gemini/config/plugins/agy-slash-deck/plugin.json`
3. 在 Antigravity **Customizations → Plugins** 中确认开启 **SlashDeck** 即可生效。

### 方式四：Git 克隆 + 本地安装脚本

```bash
git clone https://github.com/1pzd/agy-slash-deck.git
cd agy-slash-deck
node scripts/install.mjs
```

> **关于边框快捷按键**：浮动按键通过 Antigravity 启动参数 `--remote-debugging-port=0` 自动挂载（若你已安装 `Claude Studio` 或 `Usage Monitor` 通常已默认开启）；即使未开调试端口，原生右侧栏（`⋮ → 插件 → SlashDeck`）仍可完整使用。

---

## 快捷键说明

| 快捷键 | 功能 |
| :--- | :--- |
| `Alt + /` | 展开 / 收起 SlashDeck 命令控制台 |
| `↑` / `↓` | 上下切换高亮命令 |
| `Enter` | 填入或立即调用当前高亮命令 |
| `Esc` | 关闭控制台浮层 |

---

## 开发与打包

```bash
# 语法检查与本地命令目录扫描自检
npm run check

# 运行自动化单元测试
npm test

# 一键打包 Release ZIP 与 SHA256SUMS.txt 至 dist/
npm run pack:zip

# 安装或原地热覆盖到本机 Antigravity 插件目录
npm run install:local
```

---

## 支持本项目

如果 **SlashDeck** 让你的 Antigravity 日常开发效率翻倍，欢迎点击右上角给项目点一颗 **Star ⭐** 支持一下！

## 开源协议

基于 [Apache-2.0](LICENSE) 协议开源。
