/**
 * @fileoverview SlashDeck (agy-slash-deck) 命令实时发现引擎与中英双语详解词库。
 *
 * 动态扫描本机 Antigravity 内置技能、全局插件与技能、用户/工作区工作流，
 * 并合并原生内置斜杠命令与 CLI 常用命令，输出带完整中英双语说明的目录。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_HOME = os.homedir();

/** 原生 Antigravity 对话内置核心 `/` 命令 */
const BUILTIN_DESKTOP_COMMANDS = [
  {
    name: 'plan',
    category: 'builtin',
    surface: 'desktop',
    title: '先规划再动手',
    titleEn: 'Plan Before Coding',
    summary: '复杂任务前先让 AI 输出分步实施计划供你审阅，确认后再改代码。',
    summaryEn: 'Generate a step-by-step implementation plan artifact for review before editing files.',
    detail: '开启规划步骤，先调查相关文件、梳理架构决策与修改范围并生成计划清单（Artifact），避免直接动手改乱代码。',
    detailEn: 'Research files, align architectural decisions, and pause for your feedback on the plan before making changes.',
    example: '/plan 给用户登录模块加上双因素认证',
    keywords: ['计划', '规划', '方案', '设计', '步骤', '架构', 'plan'],
    needsArgs: true,
    hot: true,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'grill-me',
    category: 'builtin',
    surface: 'desktop',
    title: '需求深度拷问',
    titleEn: 'Interactive Spec Grill',
    summary: '让 AI 像技术主管一样反问你关键决策和边界条件，彻底对齐需求。',
    summaryEn: 'Let the agent interview you with targeted questions to resolve design ambiguity upfront.',
    detail: '通过多轮交互式提问把模糊需求中的细节、异常处理、数据结构和取舍全部梳理清楚，非常适合编码前对齐方案。',
    detailEn: 'Clarifies edge cases, trade-offs, and constraints through structured follow-up questions before implementation.',
    example: '/grill-me 我想重构当前项目的订单状态机',
    keywords: ['反问', '拷问', '对齐', '采访', '需求', '细节', 'interview'],
    needsArgs: true,
    hot: true,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'compact',
    category: 'builtin',
    surface: 'desktop',
    title: '手动压缩上下文',
    titleEn: 'Compact Context',
    summary: '将当前对话历史与工具日志浓缩为摘要节点，释放上下文并保护缓存。',
    summaryEn: 'Summarize conversation history into a checkpoint to free context window tokens.',
    detail: '长对话后手动收拢冗长的工具输出和过程试错，保留核心决策、代码状态与待办事项，降低 Token 消耗并防止自动压缩卡顿。',
    detailEn: 'Reduces token bloat and latency in long sessions while preserving architecture decisions and open TODOs.',
    example: '/compact 保留 API 接口定义与未完成 TODO，精简日志',
    keywords: ['压缩', '上下文', '省流', 'token', '清理', '摘要', 'checkpoint'],
    needsArgs: false,
    hot: true,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'btw',
    category: 'builtin',
    surface: 'desktop',
    title: '旁支提问（不打断主线）',
    titleEn: 'Side Question (By The Way)',
    summary: '顺手问一个轻量侧边问题，不中断当前任务流也不污染主上下文。',
    summaryEn: 'Ask a quick side question without interrupting the active task or polluting main context.',
    detail: 'Antigravity v2.36.0+ 新增的 Side Question 能力，适合在主线任务推进过程中临时确认概念、语法或小疑问。',
    detailEn: 'Ephemeral side query introduced in Antigravity v2.36.0+ for quick checks mid-workflow.',
    example: '/btw Windows PowerShell 里怎么看端口占用？',
    keywords: ['顺便', '旁支', '侧边', '提问', '插话', 'side question'],
    needsArgs: true,
    hot: true,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'boost',
    category: 'builtin',
    surface: 'desktop',
    title: '深度思考与多视角攻坚',
    titleEn: 'Deep Thinking & Verification',
    summary: '用于高难度编码或研究任务，开启更深推理、战略规划与严格验证。',
    summaryEn: 'Activate deeper reasoning, multi-perspective planning, and rigorous verification.',
    detail: '从架构、边界安全、性能与测试等多视角深度分析问题并做严谨验证，适合疑难排错和复杂系统设计。',
    detailEn: 'Ideal for tricky debugging, high-stakes refactors, and deep research requiring multi-angle validation.',
    example: '/boost 排查这个并发竞态条件并给出零锁方案',
    keywords: ['深度', '思考', '推理', '复杂', '攻坚', '严密', '验证'],
    needsArgs: true,
    hot: true,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'goal',
    category: 'builtin',
    surface: 'desktop',
    title: '长程自律目标模式',
    titleEn: 'Autonomous Goal Mode',
    summary: '适合大型或耗时任务（如夜间挂机），不彻底达成目标绝不停下。',
    summaryEn: 'Run long-horizon tasks thoroughly with self-verification until the goal is fully achieved.',
    detail: 'Agent 会把请求视为终极目标，持续执行实现、自测、修错的闭环，适合独立模块从零开发或批量修复。',
    detailEn: 'Designed for overnight or multi-iteration autonomous builds that keep verifying until tests pass.',
    example: '/goal 完成全套单元测试并保证全部通过',
    keywords: ['目标', '通宵', '挂机', '自动', '闭环', '坚持', 'overnight'],
    needsArgs: true,
    hot: true,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'teamwork',
    category: 'builtin',
    surface: 'desktop',
    title: '多智能体团队协同',
    titleEn: 'Multi-Agent Teamwork',
    summary: '引导启动多智能体团队，适合需要分工协作的大型项目。',
    summaryEn: 'Coordinate multiple autonomous agents on large projects split across modules.',
    detail: '当单一智能体处理体量过大时，建议并启动多角色团队协作流程来拆解并并行推进任务。',
    detailEn: 'Recommends or initiates team-based multi-agent delegation for substantial engineering tasks.',
    example: '/teamwork 重构前端组件库并同步补充文档与测试',
    keywords: ['团队', '协作', '多人', '分工', '大项目'],
    needsArgs: true,
    hot: false,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'swarm',
    category: 'builtin',
    surface: 'desktop',
    title: '蜂群多智能体并行开发（Preview）',
    titleEn: 'Swarm Parallel Orchestration',
    summary: '拉起统筹者 + 并行工人 + 验证者小队，在共享消息板上并行写代码。',
    summaryEn: 'Spawn a coordinator, parallel workers, and verifiers collaborating on a live message board.',
    detail: '把可拆分的任务分配给多个独立工作区中的 Worker 智能体并配设 Verifier 交叉审查。注意：并发度高，消耗配额较快。',
    detailEn: 'Runs isolated workers in parallel workspaces with adversarial verification; quota-intensive preview feature.',
    example: '/swarm 同时迁移 4 个独立模块到 TypeScript',
    keywords: ['蜂群', '并行', '多智能体', '并发', 'swarm', 'worker'],
    needsArgs: true,
    hot: true,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'browser',
    category: 'builtin',
    surface: 'desktop',
    title: '浏览器自动化操作',
    titleEn: 'Browser Subagent',
    summary: '调用内置浏览器智能体访问网页、点击操作或检查本地前端页面。',
    summaryEn: 'Launch the browser subagent to navigate, test UI flows, and inspect live web apps.',
    detail: '适合打开 localhost 预览服务、自动化填表测试、排查页面渲染问题与截图核验 UI 交互。',
    detailEn: 'Handles interactive web navigation, form submission, visual UI verification, and localhost previews.',
    example: '/browser 打开 http://localhost:5173 检查登录页布局',
    keywords: ['浏览器', '网页', '预览', '前端', '点击', '截图', 'ui'],
    needsArgs: true,
    hot: true,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'schedule',
    category: 'builtin',
    surface: 'desktop',
    title: '当前会话定时提醒 / Cron',
    titleEn: 'Session Timer & Cron',
    summary: '在会话内创建一次性倒计时器或周期性 Cron 提醒调度。',
    summaryEn: 'Schedule a one-shot timer or recurring cron prompt within the current session.',
    detail: '适合轮询任务或固定时间提醒，计时到期或触发时会自动以高优先级唤醒当前会话。',
    detailEn: 'Wakes the current agent session via high-priority prompt notifications when triggered.',
    example: '/schedule 10分钟后提醒我检查构建结果',
    keywords: ['定时', '倒计时', '闹钟', 'cron', '周期', '提醒'],
    needsArgs: true,
    hot: false,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'learn',
    category: 'builtin',
    surface: 'desktop',
    title: '经验沉淀为规则/技能',
    titleEn: 'Persist Lesson as Rule/Skill',
    summary: '把本次纠正的习惯或跑通的复杂配置持久化保存，以后自动遵守。',
    summaryEn: 'Save corrections or hard-won setup workflows as reusable rules or skills for future sessions.',
    detail: '总结刚刚解决的问题或你的偏好纠偏，自动写入项目规则或自定义技能文件中，避免下次重复交代。',
    detailEn: 'Captures session fixes and preferences into persistent customization files.',
    example: '/learn 记住本项目提交前必须跑 npm run lint',
    keywords: ['学习', '记住', '沉淀', '规则', '习惯', '纠偏'],
    needsArgs: false,
    hot: true,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
  {
    name: 'help',
    category: 'builtin',
    surface: 'desktop',
    title: '查看帮助信息',
    titleEn: 'Show Help',
    summary: '展示当前可用命令与快捷操作帮助说明。',
    summaryEn: 'Display available slash commands and keyboard shortcuts.',
    detail: '快速了解斜杠命令列表、常用快捷键以及基本交互说明。',
    detailEn: 'Quick reference for built-in commands and usage hints.',
    example: '/help',
    keywords: ['帮助', '说明', '文档', 'help'],
    needsArgs: false,
    hot: false,
    sourceLabel: '原生内置',
    sourceLabelEn: 'Built-in',
  },
];

/** Antigravity CLI (`agy`) 终端端常用控制命令 */
const CLI_COMMANDS = [
  {
    name: 'clear',
    category: 'cli',
    surface: 'cli',
    title: '清空历史开启新对话',
    titleEn: 'Clear Session (CLI)',
    summary: '清除当前 CLI 会话历史与上下文，直接开始全新会话（别名 /new）。',
    summaryEn: 'Clear active CLI conversation history and start a fresh session (alias /new).',
    detail: '仅在终端版 `agy` 中使用，相当于桌面端点击“新建对话”，适合切换话题时避免旧上下文干扰。',
    detailEn: 'Terminal CLI command equivalent to starting a brand-new conversation.',
    example: '/clear',
    keywords: ['清空', '重置', '新对话', 'new', 'clear', 'cli'],
    needsArgs: false,
    sourceLabel: 'agy CLI',
    sourceLabelEn: 'agy CLI',
  },
  {
    name: 'resume',
    category: 'cli',
    surface: 'cli',
    title: '恢复历史会话',
    titleEn: 'Resume Session (CLI)',
    summary: '在终端弹出交互列表，检索并继续当前项目目录的历史对话。',
    summaryEn: 'Open an interactive picker in CLI to resume a previous conversation in this directory.',
    detail: '仅在终端版 `agy` 中使用，支持搜索过往会话记录并接着上一次进度继续。',
    detailEn: 'Scoped to the current workspace directory; aliases include /switch and /conversation.',
    example: '/resume',
    keywords: ['恢复', '历史', '继续', 'switch', 'cli'],
    needsArgs: false,
    sourceLabel: 'agy CLI',
    sourceLabelEn: 'agy CLI',
  },
  {
    name: 'fork',
    category: 'cli',
    surface: 'cli',
    title: '分叉当前会话',
    titleEn: 'Fork Session (CLI)',
    summary: '基于当前上下文克隆一个独立分支会话，用来安全试错其他方案。',
    summaryEn: 'Branch the active conversation into an independent session for safe experimentation.',
    detail: '仅在终端版 `agy` 中使用，分支后的对话互不影响，方便做 A/B 技术方案对比。',
    detailEn: 'Alias /branch; preserves prior context without mutating the original thread.',
    example: '/fork',
    keywords: ['分叉', '分支', '克隆', '试错', 'branch', 'cli'],
    needsArgs: false,
    sourceLabel: 'agy CLI',
    sourceLabelEn: 'agy CLI',
  },
  {
    name: 'config',
    category: 'cli',
    surface: 'cli',
    title: '打开配置面板',
    titleEn: 'Open CLI Settings',
    summary: '在终端中打开全屏设置面板，调整模型、沙盒、外观和行为参数。',
    summaryEn: 'Open the full-screen settings overlay in agy CLI (alias /settings).',
    detail: '仅在终端版 `agy` 中使用（别名 /settings），修改会写入 `~/.gemini/antigravity-cli/settings.json`。',
    detailEn: 'Persists changes into ~/.gemini/antigravity-cli/settings.json.',
    example: '/config',
    keywords: ['配置', '设置', 'settings', 'cli'],
    needsArgs: false,
    sourceLabel: 'agy CLI',
    sourceLabelEn: 'agy CLI',
  },
  {
    name: 'permissions',
    category: 'cli',
    surface: 'cli',
    title: '管理安全与执行权限',
    titleEn: 'Manage Permissions (CLI)',
    summary: '查看和配置终端命令自动放行策略、沙盒模式及文件读写白名单。',
    summaryEn: 'Inspect and configure tool execution policies, sandbox mode, and allow/deny rules.',
    detail: '在 CLI 中快速管理命令审批规则与工作区外路径访问边界。',
    detailEn: 'Manage file path, URL, and terminal auto-execution guardrails.',
    example: '/permissions',
    keywords: ['权限', '安全', '沙盒', '白名单', 'approval', 'cli'],
    needsArgs: false,
    sourceLabel: 'agy CLI',
    sourceLabelEn: 'agy CLI',
  },
  {
    name: 'mcp',
    category: 'cli',
    surface: 'cli',
    title: '管理 MCP 服务器连接',
    titleEn: 'Manage MCP Servers (CLI)',
    summary: '查看已挂载的 MCP 服务状态、工具清单或排查连接问题。',
    summaryEn: 'Inspect connected Model Context Protocol servers and exposed tools.',
    detail: '在 CLI 中直观检查各个 MCP Server 的启用状态与工具暴露情况。',
    detailEn: 'Shows active MCP server health, tools, and configuration status.',
    example: '/mcp',
    keywords: ['mcp', '服务器', '工具', '连接', 'cli'],
    needsArgs: false,
    sourceLabel: 'agy CLI',
    sourceLabelEn: 'agy CLI',
  },
  {
    name: 'agents',
    category: 'cli',
    surface: 'cli',
    title: '查看子智能体状态面板',
    titleEn: 'Subagents Panel (CLI)',
    summary: '监控后台正在运行的子智能体与异步任务状态。',
    summaryEn: 'Open the subagent panel in CLI to monitor and manage parallel background tasks.',
    detail: '在终端版 `agy` 中查看并管理并行子智能体，可用快捷键快速审批。',
    detailEn: 'Monitor live subagent output and approve pending tool calls.',
    example: '/agents',
    keywords: ['智能体', '子任务', '后台', '监控', 'subagent', 'cli'],
    needsArgs: false,
    sourceLabel: 'agy CLI',
    sourceLabelEn: 'agy CLI',
  },
  {
    name: 'skills',
    category: 'cli',
    surface: 'cli',
    title: '列出当前已加载技能',
    titleEn: 'List Loaded Skills (CLI)',
    summary: '在终端查看所有内置、全局及当前工作区加载的 Skills 清单。',
    summaryEn: 'Display all discovered built-in, global, plugin, and workspace skills.',
    detail: '用于快速核对哪些 `SKILL.md` 在当前会话中被发现并处于可用状态。',
    detailEn: 'Verify skill discovery across customization roots.',
    example: '/skills',
    keywords: ['技能', '列表', 'skills', 'cli'],
    needsArgs: false,
    sourceLabel: 'agy CLI',
    sourceLabelEn: 'agy CLI',
  },
];

/** 内置技能与常见插件技能中文详解字典 */
const SKILL_ZH_GUIDE = {
  plugin: {
    category: 'workflow',
    title: '插件生命周期管理与打包向导',
    summary: '启用、禁用、安装、卸载插件，或把一组技能/规则打包成一个独立插件。',
    detail: '提供插件全套操作指引：搜索 Marketplace 插件、生成安装卡片、打开插件设置页，或按规范目录结构创建新插件。',
    example: '/plugin 帮我创建一个自动检查代码规范的插件',
    keywords: ['插件', '安装', '卸载', '启停', '打包'],
    needsArgs: true,
    hot: true,
  },
  automation: {
    category: 'workflow',
    title: '后台定时自动化创建向导',
    summary: '通过交互式选择卡片，创建到点自动拉起新对话的后台 Cron 任务。',
    detail: '依次确认频率（每小时/每天/每周/自定义）、具体时间与执行指令，并自动写入 `sidecar.json` 后台定时执行。',
    example: '/automation 每天早上9点汇总我的待办事项',
    keywords: ['自动化', '定时', '后台', 'cron', '每天'],
    needsArgs: false,
    hot: true,
  },
  'antigravity-guide': {
    category: 'builtin',
    title: 'Antigravity 官方使用指南',
    summary: '查询 Antigravity 桌面版、IDE、CLI、SDK、快捷键与配置说明。',
    detail: '内置官方站点地图与离线速查文档，需要了解最新特性或高级配置时会自动检索官方最新 Markdown 文档。',
    example: '/antigravity-guide 怎么配置工作区级权限？',
    keywords: ['指南', '文档', '教程', '快捷键', '配置', '官方'],
    needsArgs: true,
  },
  'agy-customizations': {
    category: 'workflow',
    title: '自定义系统完全参考',
    summary: '讲解 Rules、Skills、Plugins、Hooks、MCP 的发现路径、优先级与写法。',
    detail: '帮你理清 `.agents/`、GEMINI.md、AGENTS.md、`~/.gemini/config/` 的覆盖顺序并指导编写规范。',
    example: '/agy-customizations 怎么给当前项目加一条强制代码规则？',
    keywords: ['自定义', '规则', 'hooks', '优先级', '配置'],
    needsArgs: true,
  },
  generative_ui: {
    category: 'workflow',
    title: '交互式 HTML 富媒体微件',
    summary: '在对话内或独立产物中渲染交互式图表、流程图、数据可视化与教学界面。',
    detail: '超出纯文本和 Markdown 表达能力时，使用它构建可点击操作的可视化 HTML 小组件。',
    example: '/generative_ui 画一个可交互的缓存命中率分析图',
    keywords: ['图表', '可视化', '交互', '界面', 'widget', 'html'],
    needsArgs: true,
  },
  'mcp-app-development': {
    category: 'workflow',
    title: 'MCP App 开发与调试指南',
    summary: '构建能在对话、侧栏或全屏展示交互式界面的 MCP Server 工具。',
    detail: '涵盖 `ui://` 资源声明、CSP 安全边界、`@modelcontextprotocol/ext-apps` SDK 及热调试清单。',
    example: '/mcp-app-development 给我的 MCP 工具加个侧栏任务看板 UI',
    keywords: ['mcp', 'app', '开发', '侧栏', 'ui'],
    needsArgs: true,
  },
  'migrate-agent-settings': {
    category: 'workflow',
    title: '从其他 AI 工具迁移配置',
    summary: '把 Claude Code、Codex、Cursor、Gemini CLI 的规则/MCP/技能迁移成 Antigravity 插件。',
    detail: '自动扫描旧工具的配置文件并整合成一个结构规范、可一键启停的 Antigravity 插件包。',
    example: '/migrate-agent-settings 迁移我本机的 Claude Code 配置',
    keywords: ['迁移', '导入', 'cursor', 'claude code', 'codex'],
    needsArgs: false,
  },
  'migrate-workflows': {
    category: 'workflow',
    title: '旧版工作流迁移为现代技能',
    summary: '扫描旧版 workflows 文件，转换为规范的 `SKILL.md` 并安全归档旧文件。',
    detail: '适用于升级历史工作流配置到新版 Skills 体系。',
    example: '/migrate-workflows',
    keywords: ['迁移', '工作流', '旧版', '升级'],
    needsArgs: false,
  },
  'permissioned-github': {
    category: 'workflow',
    title: '带权限确认的 GitHub 操作',
    summary: '在安全权限边界内执行 GitHub 仓库、Issue、PR 等协作操作。',
    detail: '确保对外部仓库的读写操作遵循显式授权与可审计流程。',
    example: '/permissioned-github 查看当前仓库未关闭的 PR',
    keywords: ['github', 'pr', 'issue', '仓库'],
    needsArgs: true,
  },
  'run-workflow': {
    category: 'workflow',
    title: '多智能体 Python 工作流编排',
    summary: '使用 `run_workflow` 编写 Python 脚本并行扇出大量文件/模块分析并汇总。',
    detail: '提供 `agent`、`parallel`、`pipeline`、`phase` 原语，适合批量审计、跨文件重构与流水线聚合。',
    example: '/run-workflow 并行检查 src 下所有模块的错误处理',
    keywords: ['工作流', '编排', 'python', '并行', '批量'],
    needsArgs: true,
  },
  'studio-setup': {
    category: 'plugin',
    title: 'Claude Studio 30 秒新手引导',
    summary: '通过原生交互卡片一次性设置主题配色、滑块风格、`/compact` 预设等偏好。',
    detail: '安全原子写入 `config.json` 并立即热生效，零弹窗打扰。',
    example: '/studio-setup',
    keywords: ['主题', '配色', '设置', '向导', 'claude studio', '初始化'],
    needsArgs: false,
    hot: true,
  },
  'studio-doctor': {
    category: 'plugin',
    title: 'Claude Studio 一键诊断与调参',
    summary: '排查主题/汉化失效、调试端口丢失、侧栏异常，或用自然语言切换配色/预设。',
    detail: '自动检测 CDP 注入状态、配置文件完整性与旧版守护残余，并提供自动修复。',
    example: '/studio-doctor 帮我把主题换成 obsidian-dark',
    keywords: ['诊断', '修复', '汉化', '主题', '端口', 'studio'],
    needsArgs: false,
    hot: true,
  },
  'studio-notify': {
    category: 'plugin',
    title: '任务完成手机推送配置向导',
    summary: '配置长任务完成或报错时的手机微信（Server酱）、Bark、飞书、钉钉、Telegram 等推送。',
    detail: '支持 0-Token 本地推送与凭据安全隔离存储（`notify.json`），支持立即发送测试消息。',
    example: '/studio-notify 帮我配置 Bark iOS 推送',
    keywords: ['推送', '通知', '手机', '微信', 'bark', '飞书', '钉钉', 'telegram'],
    needsArgs: false,
  },
  'studio-translation-protect': {
    category: 'plugin',
    title: 'Claude Studio 翻译保护名单管理',
    summary: '防止某插件界面或指定 DOM 区域被翻译引擎误翻，精准加入忽略名单。',
    detail: '交互式定位界面元素选择器并安全写入 `i18nIgnoreSelectors`。',
    example: '/studio-translation-protect 不要翻译右侧监控面板的数字标签',
    keywords: ['翻译', '保护', '误翻', '忽略', 'i18n'],
    needsArgs: true,
  },
  'code-skeleton': {
    category: 'plugin',
    title: '代码骨架提取与按符号精准切片',
    summary: '先抽类/函数签名与精确行号骨架再按需读代码，可省 85%~97% 探索 Token。',
    detail: '支持 JS/TS、Python、Go、Rust、Java、C/C++ 等多语言，也支持 `--symbol` 跨文件防行号漂移切片。',
    example: '/code-skeleton 提取 src/core 的代码骨架',
    keywords: ['骨架', '省流', 'token', '切片', '行号', '符号', 'tokless'],
    needsArgs: true,
    hot: true,
  },
  'token-audit': {
    category: 'plugin',
    title: '会话 Token 账单与缓存体检',
    summary: '0 模型 Token 开销审计 Input/Output/Cache Read 账单，排查缓存断层与 Top 5 烧额度步骤。',
    detail: '可对比前后两次会话、检查历史压缩节点（CHECKPOINT）并分析项目常驻规则与 MCP 底座税。',
    example: '/token-audit 审计最近一次会话的 Token 消耗',
    keywords: ['账单', '审计', 'token', '缓存', 'cache', '额度', 'tokless'],
    needsArgs: false,
    hot: true,
  },
  'modern-web-guidance': {
    category: 'plugin',
    title: '现代 Web 前端最佳实践检索',
    summary: '在写 HTML/CSS/前端 JS 前优先检索最新 Web API 与布局规范，避免过时写法。',
    detail: '覆盖 View Transitions、容器查询、`:has()`、Anchor Positioning、安全与性能优化（CWV）等。',
    example: '/modern-web-guidance 原生弹窗 popover 和 dialog 怎么配合锚点定位？',
    keywords: ['前端', 'css', 'html', 'web', '布局', '浏览器', '性能优化'],
    needsArgs: true,
  },
  'chrome-extensions': {
    category: 'plugin',
    title: 'Chrome 扩展（MV3）开发与上架指南',
    summary: '按 Manifest V3 最佳实践编写、调试 Chrome 浏览器插件并准备商店审核材料。',
    detail: '涵盖 Service Worker、Content Script、Side Panel、权限说明与隐私政策撰写。',
    example: '/chrome-extensions 创建一个带 Side Panel 的 MV3 扩展模板',
    keywords: ['chrome', '扩展', '插件', 'mv3', 'manifest', '浏览器插件'],
    needsArgs: true,
  },
  'science-overview': {
    category: 'science',
    title: 'Antigravity 科研插件能力总览',
    summary: '查看已安装的生物信息、化学信息、结构生物学与科学文献插件完整能力介绍。',
    detail: '介绍科研套件的亮点功能、各领域技能入口以及典型科研分析工作流。',
    example: '/science-overview',
    keywords: ['科研', '科学', '总览', '插件', 'science'],
    needsArgs: false,
  },
  credentials: {
    category: 'science',
    title: 'API 密钥与科研凭据安全配置',
    summary: '安全检查并引导配置科研技能所需的 API Key 与环境变量，避免泄露凭据。',
    detail: '验证本地环境密钥是否存在，并在缺失时提供安全配置指引。',
    example: '/credentials 检查当前科研 API 密钥状态',
    keywords: ['密钥', '凭据', 'api key', '配置'],
    needsArgs: false,
  },
  uv: {
    category: 'science',
    title: 'uv Python 包管理器环境检查',
    summary: '检查本机是否安装 `uv` 并确保其在 PATH 中可用（科研脚本前置依赖）。',
    detail: '当化学、生信等 Python 分析脚本需要 `uv` 运行时自动完成检测或安装引导。',
    example: '/uv 检查 uv 是否已正确配置',
    keywords: ['uv', 'python', '环境', '依赖'],
    needsArgs: false,
  },
  'workflow-skill-creator': {
    category: 'science',
    title: '将科研交互流程封装为复用技能',
    summary: '把刚跑通的多步科研或数据处理流程提炼打包成可重复调用的 Agent Skill。',
    detail: '适合完成一次复杂检索/建模实验后，将步骤固化下来供后续批量复现。',
    example: '/workflow-skill-creator 把刚才的靶点筛选流程打包成技能',
    keywords: ['封装', '技能', '复用', '科研流程'],
    needsArgs: true,
  },
  'chembl-database': { category: 'science', title: 'ChEMBL 药物靶点与活性数据库查询', summary: '查询化合物生物活性（IC50/Ki）、药物靶点、上市药物及作用机制。', detail: '支持按化合物、靶点或结构检索 ChEMBL 中的定量药理数据。', example: '/chembl-database 查询 EGFR 靶点的高活性抑制剂', keywords: ['chembl', '药物', '靶点', 'ic50', '化学', '活性'], needsArgs: true },
  'pubchem-database': { category: 'science', title: 'PubChem 化合物与理化性质检索', summary: '按名称、CID 或 SMILES 检索化学分子结构、理化属性及相似/子结构。', detail: '快速获取分子式、分子量、同义词、SMILES/InChI 及生物活性摘要。', example: '/pubchem-database 查询阿司匹林的 SMILES 和 CID', keywords: ['pubchem', '分子', 'smiles', '化学', '化合物'], needsArgs: true },
  'rdkit-general': { category: 'science', title: 'RDKit 2D 分子绘图与 ChemDraw 导出', summary: '生成 ACS 出版级 2D 化学结构图（PNG/SVG）、交互式化合物网格与 `.cdxml` 文档。', detail: '支持 IUPAC 与立体化学命名校验，以及分子数组对比可视化。', example: '/rdkit-general 把这组 SMILES 渲染成出版级结构对比图', keywords: ['rdkit', '绘图', '化学结构', 'svg', 'chemdraw'], needsArgs: true },
  'cheminformatics-core': { category: 'science', title: '化学信息学描述符与类药性评估', summary: '计算 MW、cLogP、TPSA、CNS MPO、SA 合成难度评分及 PAINS/Brenk 结构警示。', detail: '支持 pH 7.4 电离态、同系物整理、活性悬崖分析与组合库枚举。', example: '/cheminformatics-core 评估这批先导化合物的成药性与 PAINS 警示', keywords: ['类药性', '成药性', 'clogp', 'pains', '描述符', '化学'], needsArgs: true },
  'cheminformatics-reactions': { category: 'science', title: '有机反应设计与逆合成路线规划', summary: '检索实验先例、设计多步合成路线、验证原子守恒与立体化学/手性中心。', detail: '支持反应 SMARTS 建模、前手性判断（pro-R/pro-S）及 2D 弯箭头机理渲染。', example: '/cheminformatics-reactions 为目标分子设计逆合成路线', keywords: ['反应', '逆合成', '合成路线', '有机化学', '立体化学'], needsArgs: true },
  'cheminformatics-physics': { category: 'science', title: '3D 分子构象、分子对接与动力学模拟', summary: '支持 ETKDGv3 构象生成、二面角扫描、AutoDock Vina/smina 对接与 OpenMM MD。', detail: '处理 pH 依赖质子化、构象应变能计算与大环/PROTAC 3D 几何建模。', example: '/cheminformatics-physics 生成低能 3D 构象并做二面角扫描', keywords: ['对接', '构象', '3d', '分子动力学', 'vina', 'openmm'], needsArgs: true },
  'cheminformatics-ml': { category: 'science', title: 'SAR / QSAR 与 ADMET 机器学习建模', summary: '针对化学序列训练并交叉验证定量构效关系（QSAR）与 ADMET 预测模型。', detail: '支持骨架切分、匹配分子对分析（MMPA）、相似性归因图与候选打分。', example: '/cheminformatics-ml 基于这份活性 CSV 训练 QSAR 回归模型', keywords: ['qsar', 'sar', 'admet', '机器学习', '建模'], needsArgs: true },
  'cheminformatics-doc2mol': { category: 'science', title: '专利/文献化学结构提取（Doc2Mol）', summary: '从专利、文献和 Markush 表格解析 IUPAC 名称、提取并校验标准化学结构。', detail: '结合 OPSIN、PubChem 与 Google Patents 导出结构化 SDF/CSV 数据集。', example: '/cheminformatics-doc2mol 从这项专利里提取实施例分子结构', keywords: ['专利', '文献', 'iupac', '结构提取', 'sdf'], needsArgs: true },
  'cheminformatics-cofolding': { category: 'science', title: '蛋白-配体共折叠与 3D 相互作用指纹', summary: '准备 AlphaFold 3 JSON 与 Boltz-2 输入，计算 PLIF 相互作用指纹与药效团重叠。', detail: '支持蛋白-小分子、蛋白-核酸及共价抑制剂复合物共折叠分析。', example: '/cheminformatics-cofolding 为这个蛋白与配体生成 Boltz-2 YAML 配置', keywords: ['共折叠', 'alphafold3', 'boltz', '复合物', 'plif'], needsArgs: true },
  'alphagenome-single-variant-analysis': { category: 'science', title: 'AlphaGenome 单变异功能效应分析', summary: '预测遗传变异对基因表达、染色质可及性、组蛋白修饰及剪切的影响。', detail: '支持 `chr:pos:ref>alt` 格式的非编码变异调控效应与组织本体（UBERON/CL）解析。', example: '/alphagenome-single-variant-analysis chr7:117559590:A>G', keywords: ['alphagenome', '变异', '表达', '剪接', '基因调控'], needsArgs: true },
  'alphagenome-variant-impact-score': { category: 'science', title: 'AlphaGenome 变异影响（AVI）评分', summary: '对 VCF 或表格变异集批量打分、做饱和诱变窗口扫描并提取 GENCODE 坐标。', detail: '量化变异在调控区域的功能冲击程度。', example: '/alphagenome-variant-impact-score 对这批候选 SNP 计算 AVI 评分', keywords: ['avi', 'vcf', '诱变', '打分', '基因组'], needsArgs: true },
  'alphagenome-atlas-website-links': { category: 'science', title: 'AlphaGenome Atlas 可视化深链生成', summary: '生成单变异探索链接、基因组位点视图及参考/突变预测对比页面 URL。', detail: '便于直接在 AlphaGenome Atlas 网站查看图形化轨迹。', example: '/alphagenome-atlas-website-links 生成该位点的 Atlas 查看链接', keywords: ['atlas', '深链', 'url', '位点可视化'], needsArgs: true },
  'clinvar-database': { category: 'science', title: 'ClinVar 临床变异致病性查询', summary: '检索人类基因变异的临床意义分类（致病性、良性、VUS）与证据来源。', detail: '快速核对位点的临床注释状态与基准对照变异。', example: '/clinvar-database 查询 BRCA1 致病性变异', keywords: ['clinvar', '致病性', '临床', '基因变异'], needsArgs: true },
  'dbsnp-database': { category: 'science', title: 'dbSNP 短变异与 rsID 映射检索', summary: '在 rsID、GRCh38 VCF 坐标与 HGVS 命名之间互相转换并查等位基因频率。', detail: '获取变异类型、关联基因及临床注释信息。', example: '/dbsnp-database 查询 rs429358 的坐标与人群频率', keywords: ['dbsnp', 'rsid', 'snp', 'hgvs', 'grch38'], needsArgs: true },
  'embl-ebi-ols': { category: 'science', title: 'EMBL-EBI 生物医学本体检索（OLS）', summary: '搜索 GO、DOID、HP 等 250+ 生物医学本体术语、定义及父子层级关系。', detail: '用于表型、疾病或功能术语的标准 ID 映射与本体树浏览。', example: '/embl-ebi-ols 查询表型术语 cardiomyopathy 的 HP ID', keywords: ['本体', 'ontology', 'go', 'hp', 'doid', 'ebi'], needsArgs: true },
  'encode-ccres-database': { category: 'science', title: 'ENCODE 顺式调控元件（cCREs）查询', summary: '通过 SCREEN GraphQL 与 ENCODE API 检索人类细胞系调控元件与 ChIP-seq 数据。', detail: '查找启动子、增强子候选区域与原始实验峰值文件。', example: '/encode-ccres-database 查询肝细胞系增强子区域注释', keywords: ['encode', '调控元件', '增强子', 'chip-seq'], needsArgs: true },
  'ensembl-database': { category: 'science', title: 'Ensembl 基因/转录本 ID 映射与 VEP 预测', summary: '转换基因/转录本/蛋白 ID，获取序列、外显子结构并做 VEP 变异后果预测。', detail: '生信流程核心 ID 翻译与基因组序列查询入口。', example: '/ensembl-database 把 TP53 转为 Ensembl 基因与主转录本 ID', keywords: ['ensembl', 'vep', '转录本', '外显子', '序列'], needsArgs: true },
  'gnomad-database': { category: 'science', title: 'gnomAD 人群等位基因频率与基因约束查询', summary: '查询变异人群稀有度、基因失活耐受度指标（pLI、LOEUF）及结构变异。', detail: '判断候选遗传变异在自然人群中的罕见程度与基因保守性约束。', example: '/gnomad-database 查询 SCN5A 的 pLI 和 LOEUF 分数', keywords: ['gnomad', '频率', 'pli', 'loeuf', '稀有度'], needsArgs: true },
  'gtex-database': { category: 'science', title: 'GTEx 组织 RNA 表达与 eQTL 查询', summary: '检索 54 种健康人体组织中的基因表达水平与变异 eQTL 调控关系。', detail: '验证目标基因在不同组织中的特异性表达以及遗传变异对表达的影响。', example: '/gtex-database 查看 APOE 在各脑区组织中的表达量', keywords: ['gtex', 'rna', '表达量', 'eqtl', '组织'], needsArgs: true },
  'jaspar-database': { category: 'science', title: 'JASPAR 转录因子结合基序（TFBS）查询', summary: '获取特定转录因子的 PFM/PWM 结合矩阵，支持 MEME、TRANSFAC 等多种格式。', detail: '将基因符号解析为 JASPAR Matrix ID 并导出基序模型。', example: '/jaspar-database 获取 CTCF 的最新 PWM 基序矩阵', keywords: ['jaspar', '转录因子', '基序', 'pwm', 'motif'], needsArgs: true },
  'opentargets-database': { category: 'science', title: 'Open Targets 靶点-疾病关联检索', summary: '查询基因靶点与疾病的遗传学/组学证据、成药性（Tractability）与已知药物。', detail: '用于药物靶点发现、适应症拓展与安全性评估。', example: '/opentargets-database 检索与帕金森病强关联的可成药靶点', keywords: ['opentargets', '靶点', '疾病', '成药性', '药物发现'], needsArgs: true },
  'quickgo-database': { category: 'science', title: 'QuickGO 基因本体功能注释查询', summary: '映射基因到生物过程、分子功能与细胞组分，探索 GO 与 ECO 证据层级。', detail: '适合批量查通路关联基因或验证 GO 注释依据。', example: '/quickgo-database 查询自噬相关 GO term 下的注释基因', keywords: ['quickgo', 'go', '基因本体', '通路注释'], needsArgs: true },
  'ucsc-conservation-and-tfbs': { category: 'science', title: 'UCSC 进化保守性与转录因子结合位点', summary: '提取 phyloP / phastCons 保守性评分与 ENCODE/JASPAR/ReMap TFBS 数据。', detail: '评估某基因组区域或变异在进化上是否高度保守以及潜在结合因子。', example: '/ucsc-conservation-and-tfbs 查询这段启动子区的 phyloP 评分', keywords: ['ucsc', '保守性', 'phylop', 'phastcons', 'tfbs'], needsArgs: true },
  'unibind-database': { category: 'science', title: 'UniBind 实验验证 TF 结合数据集', summary: '按物种、细胞系或转录因子名称列出并下载实验验证的 TF-DNA 结合 BED/FASTA 数据。', detail: '适合本地分析批量转录因子直接结合位点数据集。', example: '/unibind-database 列出人类 HepG2 细胞系的 UniBind 数据集', keywords: ['unibind', 'bed', 'fasta', '转录因子', '数据集'], needsArgs: true },
  'alphafold-database-fetch-and-analyze': { category: 'science', title: 'AlphaFold DB 预测结构获取与置信度分析', summary: '按 UniProt ID 拉取 AlphaFold 预测结构，分析 pLDDT 置信度、结构域边界与无序区。', detail: '注意需提供明确的 UniProt Accession ID（如 P04637）。', example: '/alphafold-database-fetch-and-analyze 分析 P04637 的 pLDDT 分布', keywords: ['alphafold', 'plddt', 'uniprot', '蛋白结构', '无序区'], needsArgs: true },
  'biomolecular-structure-viewer': { category: 'science', title: '交互式 3D 生物分子结构浏览器（Mol*）', summary: '在侧栏直接交互渲染 `.cif` / `.pdb` 3D 蛋白与核酸结构，高亮并标注残基。', detail: '支持 3D 视角控制、代表样式切换与残基注释管理，是科学可视化的首选交互面板。', example: '/biomolecular-structure-viewer 加载并展示当前 PDB 结构', keywords: ['3d', 'mol*', '可视化', '蛋白结构', 'pdb', 'cif', '残基'], needsArgs: true },
  'foldseek-structural-search': { category: 'science', title: 'Foldseek 3D 结构同源检索', summary: '上传本地 `.pdb` / `.cif` 3D 坐标文件，在 PDB/AlphaFold/CATH 库中搜相似结构蛋白。', detail: '适用于基于三维结构相似性而非序列相似性来推断蛋白功能。', example: '/foldseek-structural-search 用这个 pdb 文件搜索结构同源蛋白', keywords: ['foldseek', '结构搜索', '同源', 'pdb', '3d'], needsArgs: true },
  'human-protein-atlas-database': { category: 'science', title: 'Human Protein Atlas 蛋白表达与定位', summary: '查询人类蛋白在各器官组织及亚细胞器中的半定量表达与空间定位数据。', detail: '辅助分析基因的组织富集特征与细胞内定位（如核仁、线粒体、质膜）。', example: '/human-protein-atlas-database 查询 ERBB2 的组织表达与亚细胞定位', keywords: ['hpa', '蛋白表达', '亚细胞定位', '免疫组化'], needsArgs: true },
  'interpro-database': { category: 'science', title: 'InterPro 蛋白结构域与家族注释', summary: '整合 Pfam、CDD 等 14 个数据库，识别蛋白结构域、保守位点与物种分布。', detail: '支持结构域架构（IDA）搜索与基于 InterPro-N 的深度学习扩展注释。', example: '/interpro-database 分析这个蛋白序列包含哪些 Pfam 结构域', keywords: ['interpro', 'pfam', '结构域', '蛋白家族'], needsArgs: true },
  'ncbi-sequence-fetch': { category: 'science', title: 'NCBI 蛋白与核酸序列拉取', summary: '通过登录号、基因名+物种、Locus Tag、PubMed ID 或专利号从 NCBI 获取序列。', detail: '支持直接登录号查询与 CDS 翻译蛋白提取。', example: '/ncbi-sequence-fetch 获取人类 TP53 的 RefSeq 蛋白序列', keywords: ['ncbi', '序列', 'fasta', 'refseq', '基因'], needsArgs: true },
  'pdb-database': { category: 'science', title: 'RCSB PDB 实验测定 3D 结构检索', summary: '按序列、结构、配体或实验元数据检索并下载晶体/冷冻电镜解析的 PDB 结构。', detail: '获取分辨率、结合配体信息及 mmCIF/PDB 坐标文件。', example: '/pdb-database 搜索与奥希替尼共晶的 EGFR 结构', keywords: ['pdb', '晶体', '冷冻电镜', '配体', '3d结构'], needsArgs: true },
  'protein-sequence-msa': { category: 'science', title: 'Clustal Omega 蛋白多序列比对（MSA）', summary: '对多条蛋白序列做多序列比对（最多 4000 条），评估保守结构域与关键残基。', detail: '生成序列一致性矩阵与比对结果，用于同源蛋白保守位点分析。', example: '/protein-sequence-msa 比对这 5 个物种的激酶序列', keywords: ['msa', '多序列比对', 'clustal', '保守位点'], needsArgs: true },
  'protein-sequence-similarity-search': { category: 'science', title: 'MMseqs2 / BLAST 蛋白同源序列搜索', summary: '输入蛋白序列或 FASTA 快速检索数据库中的同源匹配序列并推断功能。', detail: '默认使用高速 MMseqs2，并在需要时自动回退至全面 BLAST 检索。', example: '/protein-sequence-similarity-search 搜索这条未知蛋白序列的同源匹配', keywords: ['blast', 'mmseqs2', '同源序列', 'fasta', '蛋白功能'], needsArgs: true },
  pymol: { category: 'science', title: 'PyMOL 分子渲染、叠合与距离测量', summary: '用 PyMOL 做蛋白结构叠合（Alignment）、量测键长/接触面、按 pLDDT 着色及出图。', detail: '适合高亮活性位点残基、分析蛋白-配体相互作用并输出高分辨率图片。', example: '/pymol 叠合这两个蛋白结构并计算 RMSD', keywords: ['pymol', '叠合', 'rmsd', '渲染', '结合位点'], needsArgs: true },
  'reactome-database': { category: 'science', title: 'Reactome 信号通路富集与反应分析', summary: '做基因列表通路富集分析、检索反应参与者（输入/输出）、导出通路图与层级浏览。', detail: '支持大批量标识符映射与通路拓扑查看。', example: '/reactome-database 对这组差异基因做通路富集分析', keywords: ['reactome', '通路', '富集', '信号转导'], needsArgs: true },
  'string-database': { category: 'science', title: 'STRING 蛋白相互作用网络（PPI）', summary: '检索蛋白-蛋白相互作用伙伴、证据置信度评分及 PPI 网络功能富集。', detail: '用于挖掘核心蛋白互作网络与下游协同蛋白。', example: '/string-database 查询 MTOR 的高置信度互作蛋白网络', keywords: ['string', 'ppi', '蛋白互作', '网络'], needsArgs: true },
  'uniprot-database': { category: 'science', title: 'UniProt 蛋白元数据与功能注释', summary: '检索 UniProtKB/UniParc/UniRef 中的蛋白功能描述、物种分类、序列与引用文献。', detail: '蛋白名称与各类数据库 ID 映射的首选权威入口。', example: '/uniprot-database 查询人类 ACE2 的 UniProt 登录号与功能区域', keywords: ['uniprot', '蛋白', '功能注释', 'id映射'], needsArgs: true },
  'pubmed-database': { category: 'science', title: 'PubMed 生物医学文献与摘要检索', summary: '检索 PubMed 文献及临床试验报道，拉取摘要/全文并关联基因、蛋白与 PubChem 化合物。', detail: '集成 NCBI E-utilities 与 PMC BioC API，支持引文匹配与批量检索。', example: '/pubmed-database 检索近两年关于 KRAS G12C 耐药机制的综述', keywords: ['pubmed', '文献', '论文', '摘要', '医学'], needsArgs: true },
  'literature-search-arxiv': { category: 'science', title: 'arXiv 预印本论文检索与全文获取', summary: '按关键词或 arXiv ID 搜索论文元数据、摘要并下载 PDF / HTML 全文。', detail: '适合追踪计算机、AI、物理、数学与定量生物领域最新预印本。', example: '/literature-search-arxiv 搜索 2026 年关于 multi-agent orchestration 的论文', keywords: ['arxiv', '预印本', '论文', 'pdf'], needsArgs: true },
  'literature-search-biorxiv': { category: 'science', title: 'bioRxiv / medRxiv 生命科学预印本', summary: '按日期范围与学科分类浏览、关键词筛选并下载生信与医学最新预印本。', detail: '支持通过 DOI 精确提取论文信息（按日期筛选建议控制在 1-4 周以内）。', example: '/literature-search-biorxiv 检索近期关于单细胞空间转录组的新预印本', keywords: ['biorxiv', 'medrxiv', '预印本', '生物', '医学'], needsArgs: true },
  'literature-search-europepmc': { category: 'science', title: 'Europe PMC 开放获取文献与全文下载', summary: '检索 Europe PMC 文献并按 PMCID 下载开放获取 XML/纯文本全文及引用列表。', detail: '适合批量抽取开放论文的实验方法与正文章节。', example: '/literature-search-europepmc 下载 PMC1234567 的全文内容', keywords: ['europepmc', '开放获取', '全文', 'pmcid'], needsArgs: true },
  'literature-search-openalex': { category: 'science', title: 'OpenAlex 全学科学术文献与计量分析', summary: '检索论文、学者、机构、期刊与基金信息，查引用数、h-index 并下载 OA PDF。', detail: '覆盖全学科的开放学术图谱，支持 DOI 批量解析与文献计量聚合。', example: '/literature-search-openalex 查找某位学者近 5 年高被引论文', keywords: ['openalex', '引用', 'h-index', 'doi', '文献计量'], needsArgs: true },
  'clinical-trials-database': { category: 'science', title: 'ClinicalTrials.gov 临床试验查询', summary: '按疾病、药物、地区、招募状态或分期搜索临床试验，查入排标准与申办方管线。', detail: '通过 APIv2 精准查询 NCT 编号详情或统计特定领域的临床在研试验分布。', example: '/clinical-trials-database 搜索处于 III 期招募中的 GLP-1 临床试验', keywords: ['临床试验', 'nct', '入排标准', '招募'], needsArgs: true },
  'openfda-database': { category: 'science', title: 'openFDA 药品/器械安全与监管数据', summary: '查询 FDA 不良反应、召回、药品说明书、审批、短缺及 510(k) 医疗器械数据。', detail: '覆盖 28 个 openFDA 监管数据端点。', example: '/openfda-database 查询某药品的近期不良事件报告与标签警告', keywords: ['fda', 'openfda', '不良反应', '召回', '药品标签'], needsArgs: true },
  predictingthepast: { category: 'science', title: '古文献修复、断代与溯源（Aeneas / Ithaca）', summary: '对拉丁语或古希腊语铭文残片进行文本修复、时间断代、地理溯源与相似文献检索。', detail: '调用 Aeneas 与 Ithaca 古文字 AI 模型进行铭文补全与语境嵌入分析。', example: '/predictingthepast 修复并断代这段古希腊铭文残片', keywords: ['古文字', '铭文', '断代', 'aeneas', 'ithaca'], needsArgs: true },
};

const CATEGORY_META = [
  { id: 'all', label: '全部', labelEn: 'All' },
  { id: 'builtin', label: '原生核心', labelEn: 'Core' },
  { id: 'workflow', label: '流程与扩展', labelEn: 'Workflows' },
  { id: 'plugin', label: '效率插件', labelEn: 'Plugins' },
  { id: 'science', label: '科研工具', labelEn: 'Science' },
  { id: 'workspace', label: '自定义/工作区', labelEn: 'Workspace' },
  { id: 'cli', label: 'CLI 终端', labelEn: 'CLI' },
];

const PLUGIN_DISPLAY_ALIASES = {
  'agy-claude-studio': 'Claude Studio',
  'agy-tokless': 'Tokless 省流',
  'agy-fast': 'agy-fast',
  'agy-slash-deck': 'SlashDeck',
  'modern-web-guidance-plugin': 'Modern Web',
  'science-overview': '科研总览',
  chemistry: '化学科研',
  genomics: '基因组学',
  'structural-biology': '结构生物学',
  'scientific-literature': '科学文献',
  'usage-monitor': 'Usage Monitor',
};

function readJsonSafe(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function parseSkillFrontmatter(markdownText) {
  const text = String(markdownText || '');
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const result = {
    name: '',
    description: '',
    disableSlashCommand: false,
    disableModelInvocation: false,
    argumentHint: '',
    bodyHeading: '',
  };

  const body = match ? text.slice(match[0].length) : text;
  const headingMatch = body.match(/^\s*#\s+(.+?)\s*$/m);
  if (headingMatch) result.bodyHeading = headingMatch[1].trim();
  if (!match) return result;

  const lines = match[1].split(/\r?\n/);
  let currentKey = '';
  let blockMode = '';
  let blockLines = [];

  const flushBlock = () => {
    if (!currentKey || !blockLines.length) return;
    const joined =
      blockMode === '>' || blockMode === '>-'
        ? blockLines.map((l) => l.trim()).filter(Boolean).join(' ')
        : blockLines.join('\n').trim();
    if (currentKey === 'description') result.description = joined;
    if (currentKey === 'name') result.name = joined;
    currentKey = '';
    blockMode = '';
    blockLines = [];
  };

  for (const line of lines) {
    if (blockMode) {
      if (/^[ \t]+\S/.test(line) || line.trim() === '') {
        blockLines.push(line.replace(/^[ \t]+/, ''));
        continue;
      }
      flushBlock();
    }

    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const rawVal = kv[2].trim();

    if (rawVal === '|-' || rawVal === '|' || rawVal === '>-' || rawVal === '>') {
      currentKey = key;
      blockMode = rawVal;
      blockLines = [];
      continue;
    }

    const unquoted = rawVal.replace(/^['"]|['"]$/g, '').trim();
    if (key === 'name') result.name = unquoted;
    else if (key === 'description') result.description = unquoted;
    else if (key === 'argument-hint') result.argumentHint = unquoted;
    else if (key === 'disable-slash-command') result.disableSlashCommand = unquoted === 'true';
    else if (key === 'disable-model-invocation') result.disableModelInvocation = unquoted === 'true';
  }
  flushBlock();

  return result;
}

function listDirectoriesSafe(dirPath) {
  try {
    if (!dirPath || !fs.existsSync(dirPath)) return [];
    return fs.readdirSync(dirPath, { withFileTypes: true }).filter((d) => d.isDirectory());
  } catch {
    return [];
  }
}

function listMarkdownFilesSafe(dirPath) {
  try {
    if (!dirPath || !fs.existsSync(dirPath)) return [];
    return fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((d) => d.isFile() && /\.md$/i.test(d.name));
  } catch {
    return [];
  }
}

function buildSkillCommandEntry({
  skillName,
  meta,
  sourceType,
  sourceLabel,
  sourceLabelEn,
  pluginDir = '',
  filePath,
  disabled = false,
}) {
  const guide = SKILL_ZH_GUIDE[skillName] || SKILL_ZH_GUIDE[skillName.replace(/_/g, '-')] || null;
  const fallbackDesc = meta.description || meta.bodyHeading || 'Custom agent skill workflow';
  const defaultCategory =
    sourceType === 'builtin-skill'
      ? 'workflow'
      : sourceType === 'workspace' || sourceType === 'user-skill'
      ? 'workspace'
      : pluginDir && ['chemistry', 'genomics', 'structural-biology', 'scientific-literature', 'science-overview'].includes(pluginDir)
      ? 'science'
      : 'plugin';

  const example = guide?.example || (meta.argumentHint ? `/${skillName} ${meta.argumentHint}` : `/${skillName}`);
  const title = guide?.title || meta.bodyHeading || skillName;
  const titleEn = meta.bodyHeading || skillName;
  const summary = guide?.summary || fallbackDesc;
  const summaryEn = fallbackDesc;
  const detail = guide?.detail || (guide?.summary ? fallbackDesc : `来源：${sourceLabel}（${filePath}）`);
  const detailEn = `Source: ${sourceLabelEn || sourceLabel} (${filePath})`;

  return {
    name: skillName,
    category: guide?.category || defaultCategory,
    surface: 'desktop',
    title,
    titleEn,
    summary,
    summaryEn,
    detail,
    detailEn,
    example,
    keywords: Array.from(
      new Set([
        skillName,
        skillName.replace(/[-_]/g, ' '),
        sourceLabel,
        sourceLabelEn,
        pluginDir,
        ...(guide?.keywords || []),
      ].filter(Boolean))
    ),
    needsArgs: guide?.needsArgs ?? Boolean(meta.argumentHint),
    hot: Boolean(guide?.hot),
    disabled,
    disableModelInvocation: Boolean(meta.disableModelInvocation),
    sourceType,
    sourceLabel,
    sourceLabelEn: sourceLabelEn || sourceLabel,
    sourceLabels: [sourceLabel],
    pluginDirs: pluginDir ? [pluginDir] : [],
    filePath,
  };
}

function collectSkillsFromDir(skillsRoot, options) {
  const out = [];
  for (const dir of listDirectoriesSafe(skillsRoot)) {
    const skillMd = path.join(skillsRoot, dir.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    let raw = '';
    try {
      raw = fs.readFileSync(skillMd, 'utf8');
    } catch {
      continue;
    }
    const meta = parseSkillFrontmatter(raw);
    if (meta.disableSlashCommand) continue;
    const skillName = (meta.name || dir.name).trim();
    if (!skillName) continue;
    out.push(
      buildSkillCommandEntry({
        skillName,
        meta,
        ...options,
        filePath: skillMd,
      })
    );
  }
  return out;
}

function collectWorkflowsFromDir(workflowsRoot, options) {
  const out = [];
  for (const file of listMarkdownFilesSafe(workflowsRoot)) {
    const wfPath = path.join(workflowsRoot, file.name);
    let raw = '';
    try {
      raw = fs.readFileSync(wfPath, 'utf8');
    } catch {
      continue;
    }
    const meta = parseSkillFrontmatter(raw);
    const baseName = file.name.replace(/\.md$/i, '').trim();
    const cmdName = (meta.name || baseName).trim();
    if (!cmdName) continue;
    out.push(
      buildSkillCommandEntry({
        skillName: cmdName,
        meta: {
          ...meta,
          description: meta.description || meta.bodyHeading || 'Workflow shortcut',
        },
        ...options,
        filePath: wfPath,
      })
    );
  }
  return out;
}

export function resolvePluginEnabledState(pluginDir, pluginJson, hostConfig) {
  const cfgEntry = hostConfig?.plugins?.[pluginDir];
  if (cfgEntry && typeof cfgEntry.enabled === 'boolean') {
    return cfgEntry.enabled;
  }
  if (typeof pluginJson?.disabled === 'boolean') {
    return !pluginJson.disabled;
  }
  return true;
}

function resolveKnownWorkspaces(extraWorkspaces = []) {
  const candidates = new Set();
  for (const w of extraWorkspaces || []) {
    const clean = String(w || '').trim();
    if (clean && fs.existsSync(clean)) candidates.add(path.resolve(clean));
  }
  const envWs = String(process.env.ANTIGRAVITY_WORKSPACE_PATHS || '').trim();
  if (envWs) {
    for (const part of envWs.split(path.delimiter)) {
      const clean = part.trim();
      if (clean && fs.existsSync(clean)) candidates.add(path.resolve(clean));
    }
  }
  return Array.from(candidates);
}

/**
 * 扫描并生成当前用户全部可用的斜杠命令目录。
 */
export function buildCommandCatalog({ homeDir = DEFAULT_HOME, workspaces = [] } = {}) {
  const geminiDir = path.join(homeDir, '.gemini');
  const configDir = path.join(geminiDir, 'config');
  const hostConfig = readJsonSafe(path.join(configDir, 'config.json')) || {};

  const commandMap = new Map();

  const upsertCommand = (item) => {
    const key = `${item.surface}:${item.name.toLowerCase()}`;
    const prev = commandMap.get(key);
    if (!prev) {
      commandMap.set(key, {
        ...item,
        sourceLabels: item.sourceLabels || [item.sourceLabel],
        pluginDirs: item.pluginDirs || [],
      });
      return;
    }
    const mergedLabels = Array.from(new Set([...(prev.sourceLabels || []), ...(item.sourceLabels || [item.sourceLabel])]));
    const mergedPlugins = Array.from(new Set([...(prev.pluginDirs || []), ...(item.pluginDirs || [])]));
    const mergedKeywords = Array.from(new Set([...(prev.keywords || []), ...(item.keywords || [])]));
    const disabled = prev.disabled && item.disabled;
    commandMap.set(key, {
      ...prev,
      disabled,
      sourceLabels: mergedLabels,
      sourceLabel: mergedLabels.length > 1 ? `${mergedLabels[0]} 等${mergedLabels.length}处` : mergedLabels[0],
      sourceLabelEn: mergedLabels.length > 1 ? `${prev.sourceLabelEn || mergedLabels[0]} (+${mergedLabels.length - 1})` : (prev.sourceLabelEn || mergedLabels[0]),
      pluginDirs: mergedPlugins,
      keywords: mergedKeywords,
    });
  };

  // 1. 原生内置桌面命令
  for (const cmd of BUILTIN_DESKTOP_COMMANDS) {
    upsertCommand({ ...cmd, sourceType: 'builtin', disabled: false });
  }

  // 2. 内置技能（~/.gemini/antigravity/builtin/skills）
  const builtinSkillsDir = path.join(geminiDir, 'antigravity', 'builtin', 'skills');
  for (const item of collectSkillsFromDir(builtinSkillsDir, {
    sourceType: 'builtin-skill',
    sourceLabel: '内置技能',
    sourceLabelEn: 'Built-in Skill',
  })) {
    upsertCommand(item);
  }

  // 3. 全局用户技能与工作流
  for (const item of collectSkillsFromDir(path.join(configDir, 'skills'), {
    sourceType: 'user-skill',
    sourceLabel: '全局技能',
    sourceLabelEn: 'Global Skill',
  })) {
    upsertCommand(item);
  }
  for (const wfDir of [
    path.join(configDir, 'workflows'),
    path.join(geminiDir, 'antigravity', 'global_workflows'),
  ]) {
    for (const item of collectWorkflowsFromDir(wfDir, {
      sourceType: 'user-skill',
      sourceLabel: '全局工作流',
      sourceLabelEn: 'Global Workflow',
    })) {
      upsertCommand(item);
    }
  }

  // 4. 已安装全局插件技能（~/.gemini/config/plugins/*/skills）
  const pluginsRoot = path.join(configDir, 'plugins');
  const pluginSummaries = [];
  for (const dir of listDirectoriesSafe(pluginsRoot)) {
    const pluginPath = path.join(pluginsRoot, dir.name);
    const manifest = readJsonSafe(path.join(pluginPath, 'plugin.json'));
    if (!manifest) continue;
    const enabled = resolvePluginEnabledState(dir.name, manifest, hostConfig);
    const label = PLUGIN_DISPLAY_ALIASES[dir.name] || manifest.displayName || manifest.name || dir.name;
    const labelEn = manifest.displayName || manifest.name || dir.name;
    const skills = collectSkillsFromDir(path.join(pluginPath, 'skills'), {
      sourceType: 'plugin-skill',
      sourceLabel: label,
      sourceLabelEn: labelEn,
      pluginDir: dir.name,
      disabled: !enabled,
    });
    for (const item of skills) upsertCommand(item);
    pluginSummaries.push({
      dir: dir.name,
      name: label,
      nameEn: labelEn,
      enabled,
      skillCount: skills.length,
    });
  }

  // 5. 当前活跃工作区中的项目级技能/工作流
  const activeWorkspaces = resolveKnownWorkspaces(workspaces);
  for (const wsDir of activeWorkspaces) {
    const wsName = path.basename(wsDir) || wsDir;
    for (const rel of ['.agents/skills', '.agent/skills', '_agents/skills', '_agent/skills']) {
      for (const item of collectSkillsFromDir(path.join(wsDir, rel), {
        sourceType: 'workspace',
        sourceLabel: `项目: ${wsName}`,
        sourceLabelEn: `Project: ${wsName}`,
      })) {
        upsertCommand(item);
      }
    }
    for (const rel of ['.agents/workflows', '.agent/workflows']) {
      for (const item of collectWorkflowsFromDir(path.join(wsDir, rel), {
        sourceType: 'workspace',
        sourceLabel: `项目: ${wsName}`,
        sourceLabelEn: `Project: ${wsName}`,
      })) {
        upsertCommand(item);
      }
    }
  }

  // 6. CLI 终端常用命令
  for (const cmd of CLI_COMMANDS) {
    upsertCommand({ ...cmd, sourceType: 'cli', disabled: false });
  }

  const categoryOrder = { builtin: 0, workflow: 1, plugin: 2, workspace: 3, science: 4, cli: 5 };
  const commands = Array.from(commandMap.values()).sort((a, b) => {
    if (Boolean(a.disabled) !== Boolean(b.disabled)) return a.disabled ? 1 : -1;
    if (Boolean(a.hot) !== Boolean(b.hot)) return a.hot ? -1 : 1;
    const ca = categoryOrder[a.category] ?? 99;
    const cb = categoryOrder[b.category] ?? 99;
    if (ca !== cb) return ca - cb;
    return a.name.localeCompare(b.name);
  });

  const enabledCommands = commands.filter((c) => !c.disabled);
  const categoryCounts = { all: enabledCommands.length };
  for (const c of enabledCommands) {
    categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
  }

  return {
    generatedAt: new Date().toISOString(),
    categories: CATEGORY_META.map((cat) => ({
      ...cat,
      count: categoryCounts[cat.id] || 0,
    })),
    commands,
    plugins: pluginSummaries,
    workspaces: activeWorkspaces,
    stats: {
      total: commands.length,
      enabled: enabledCommands.length,
      desktop: enabledCommands.filter((c) => c.surface === 'desktop').length,
      cli: enabledCommands.filter((c) => c.surface === 'cli').length,
      hot: enabledCommands.filter((c) => c.hot).length,
    },
  };
}
