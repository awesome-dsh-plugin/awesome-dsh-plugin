/**
 * Original editorial content for awesome-dsh-plugin.com:
 * - Flagship category editorial introductions (EN + ZH)
 * - 8 original long-form bilingual guides for plugin users and authors
 * - Plain-language capability labels for the first-party audit panel on /p/ pages
 *
 * Kept distinct from dshmarket.com (which covers the in-app marketplace UI and
 * troubleshooting): everything here focuses on the open catalog, plugin
 * evaluation, authoring standards, security scanning, and ecosystem structure.
 */

export const FLAGSHIP_CATS = new Set([
  'ui',
  'tools',
  'session',
  'workflow',
  'dev',
  'model',
  'memory',
  'theme',
])

export const CAPABILITY_LABELS = {
  shell: {
    en: { name: 'Shell commands', desc: 'Can run local terminal or subprocess commands.' },
    zh: { name: '执行命令', desc: '可调用本机终端或子进程执行命令。' },
  },
  'fs-write': {
    en: { name: 'Write files', desc: 'Can create, edit, or delete files on disk.' },
    zh: { name: '写入文件', desc: '可在磁盘上新建、修改或删除文件。' },
  },
  'fs-read': {
    en: { name: 'Read files', desc: 'Can read local files and directories.' },
    zh: { name: '读取文件', desc: '可读取本地文件与目录内容。' },
  },
  network: {
    en: { name: 'Network access', desc: 'Can make outbound HTTP, WebSocket, or raw socket requests.' },
    zh: { name: '联网访问', desc: '可发起外部 HTTP、WebSocket 或网络请求。' },
  },
  credentials: {
    en: { name: 'Credentials & secrets', desc: 'References API keys, auth tokens, cookies, or credential stores.' },
    zh: { name: '读取密钥/凭据', desc: '代码涉及 API Key、登录令牌、Cookie 或密钥存储路径。' },
  },
  env: {
    en: { name: 'Environment variables', desc: 'Reads process environment variables.' },
    zh: { name: '读取环境变量', desc: '可读取当前进程的环境变量。' },
  },
  'dynamic-code': {
    en: { name: 'Dynamic code execution', desc: 'Uses dynamic evaluation or runtime module loading.' },
    zh: { name: '动态执行代码', desc: '包含动态求值或运行时动态加载代码。' },
  },
  llm: {
    en: { name: 'Model / LLM calls', desc: 'Invokes configured language models or prompt pipelines.' },
    zh: { name: '调用模型接口', desc: '会调用已配置的大模型或推理通道。' },
  },
  'host-runtime': {
    en: { name: 'Host runtime internals', desc: 'Interacts directly with DSH host services or Cordis runtime internals.' },
    zh: { name: '访问宿主运行时', desc: '直接与 DSH 宿主服务或 Cordis 内部运行时交互。' },
  },
  'install-scripts': {
    en: { name: 'Install-time scripts', desc: 'Declares lifecycle scripts that execute during package installation.' },
    zh: { name: '安装期脚本', desc: '声明了在安装阶段执行的生命周期脚本。' },
  },
}

export const CATEGORY_INTROS = {
  ui: {
    en: {
      heading: 'Choosing UI Enhancement Plugins for DeepSeek Harness',
      body: `<p>UI enhancement plugins reshape how you navigate conversations, inspect tool outputs, and manage sidebars, composers, and panels inside DeepSeek Harness. Unlike pure theme plugins that only adjust colors and typography, UI plugins inject React or Cordis client bundles that add new buttons, split panes, floating HUDs, message folding, and workspace shortcuts.</p>
<p>Because multiple UI plugins can attach controls to the same toolbar or composer slot, check two things before installing a stack of them: first, look for prebuilt <strong>npm</strong> packages that pin a recent <code>@deepseek-ai/dsh-settings</code> peer range so they stay compatible across DSH releases; second, test one layout plugin at a time and reload the tab so you can immediately spot any slot overlap or CSS collision. If a UI plugin also registers server routes or reads local state, review its capability summary on its detail page.</p>`,
    },
    zh: {
      heading: '如何挑选 DeepSeek Harness 的 UI 增强插件',
      body: `<p>UI 增强插件用于改进 DeepSeek Harness 的日常交互体验——包括侧边栏结构、输入框快捷开关、消息折叠与目录导航、工具输出视图以及悬浮面板等。与只调整配色和字体的「主题与外观」插件不同，UI 增强插件通常会注入前端客户端模块，直接在界面槽位中挂载新按钮、分栏或交互组件。</p>
<p>由于多个 UI 插件可能同时挂载到输入框旁或顶部工具栏，建议按两条原则挑选：第一，优先选择已发布到 <strong>npm</strong> 且持续跟进 DSH 版本兼容范围的预构建包，升级宿主时不易失效；第二，一次安装一两个核心交互插件并刷新页面观察布局，避免多个同类侧边栏或快捷键插件互相覆盖样式。如果插件同时注册了服务端路由，可点开详情页查看它的静态能力扫描结果。</p>`,
    },
  },
  tools: {
    en: {
      heading: 'How Tool & Capability Plugins Extend Agent Actions',
      body: `<p>Tool plugins register new callable functions that the agent can invoke during a session — web search, document parsers, database connectors, screenshot capture, spreadsheet writers, or local CLI bridges. They directly expand what the model can read and modify on your behalf.</p>
<p>Every tool plugin runs inside the DSH runtime with your local user permissions; the agent's tool-approval prompt does not isolate the plugin's own Node.js process. Before enabling a tool plugin, check whether it requires external API keys, whether it executes local shell commands or writes files, and whether it is published as a verified npm package whose repository field matches the source on GitHub. Favor focused tools with clear parameter schemas over monolithic toolpacks that inject dozens of overlapping tools into every prompt context.</p>`,
    },
    zh: {
      heading: '工具与能力插件：扩展 Agent 行动边界的挑选要点',
      body: `<p>工具与能力插件会向 DeepSeek Harness 注册新的可调用工具（Tool），让模型在对话中直接执行联网搜索、文档解析、数据库查询、截图、表格生成或本地命令行桥接等操作，是从「能聊」走向「能干活」的核心组件。</p>
<p>需要特别注意：所有工具插件都在宿主 Node.js 进程里以你本人的系统权限运行，工具审批弹窗管的是模型调用时机，并不能把插件代码本身放进沙盒。安装前建议先看详情页的「能力与分发概览」，确认它是否需要外部 API Key、是否调用本机命令或写盘，以及是否通过了 npm 仓库反向校验。同时尽量避免一次装太多功能重叠的大型工具包，以免过多的工具定义挤占模型上下文并降低选工具准确率。</p>`,
    },
  },
  session: {
    en: {
      heading: 'Managing Conversations, Context & History with Session Plugins',
      body: `<p>Session plugins focus on the lifecycle of a conversation: branching and rewinding message history, exporting chats to Markdown or HTML, searching across old threads, pinning context, and compacting long transcripts before you hit a model's context limit.</p>
<p>When evaluating a session plugin, pay close attention to how it stores data and whether it modifies DSH's underlying session records or only reads them. Read-only exporters and search indexes are low-risk and easy to remove later; plugins that rewrite history, auto-compact turns, or sync sessions to external storage deserve a quick check of their backup and rollback story first. Look for entries with steady 30-day downloads and clear release notes when DSH updates its session projection schema.</p>`,
    },
    zh: {
      heading: '会话与消息插件：历史回溯、导出与上下文管理',
      body: `<p>会话与消息类插件围绕对话生命周期展开，常见功能包括消息回退与分支、会话导出为 Markdown/PDF、跨会话全文检索、上下文压缩整理以及多会话并行看板等，能显著提升长对话与多任务切换的效率。</p>
<p>挑选这类插件时，最值得关注的是<strong>读写边界</strong>：只读检索与导出类插件风险最低、卸载无残留；而会改写会话历史、自动裁剪上下文或同步消息到云端的插件，建议先确认它是否提供原样保留或备份机制。此外，DSH 宿主更新时偶尔会调整会话数据结构，优先选择近 30 天下载量稳定、且能及时发布兼容版本的活跃项目。</p>`,
    },
  },
  workflow: {
    en: {
      heading: 'Automating Multi-Step Work with Workflow Plugins',
      body: `<p>Workflow and automation plugins turn repeatable procedures into structured pipelines: scheduled background runs, task ledgers, multi-agent delegation, approval gates, and trigger-driven hooks that fire before or after tool calls.</p>
<p>Because automation plugins can run unattended or kick off child sessions on a schedule, inspect their concurrency limits, failure notifications, and token-spend safeguards before turning them on for daily work. Prefer plugins that write transparent run logs into your workspace (so you can audit what ran while you were away) and provide an explicit dry-run or pause switch. Combining one well-maintained task runner with focused tool plugins usually outperforms stacking multiple overlapping orchestrators.</p>`,
    },
    zh: {
      heading: '工作流与自动化插件：让重复任务可靠落地',
      body: `<p>工作流与自动化插件用于把多步骤的日常流程编排成可复用的管线，例如定时巡检、任务台账、多 Agent 分工协作、审批卡点以及在工具调用前后自动触发的 Hook 规则。</p>
<p>由于自动化插件可能在后台无人值守运行，选型时重点看三件事：第一，是否有明确的并发上限、超时控制和一键暂停开关，避免死循环消耗大量 Token；第二，是否把每次执行记录和失败原因落盘到清晰可读的日志里，方便事后复盘；第三，尽量只保留一套主力编排器，再配合职责单一的工具插件，避免多套工作流引擎互相抢占事件钩子。</p>`,
    },
  },
  dev: {
    en: {
      heading: 'Development & Runtime Plugins for Engineering Workspaces',
      body: `<p>Development and runtime plugins integrate DeepSeek Harness with compilers, test runners, debuggers, container runtimes, LSP diagnostics, and local preview servers. They help agents verify code changes against real build output rather than guessing from static files alone.</p>
<p>Engineering plugins frequently require shell execution and filesystem write access by design — that is how they run tests, linters, and build pipelines. Instead of treating those capability flags as automatic red flags, check <em>how</em> the plugin scopes commands: does it stay inside the active workspace directory, respect project lockfiles, and surface full stdout/stderr on failure? Prebuilt npm packages also save install time on Windows and macOS by avoiding native compilation steps during <code>dsh plugin add</code>.</p>`,
    },
    zh: {
      heading: '开发与运行时插件：面向代码工程的实战工具',
      body: `<p>开发与运行时插件把 DeepSeek Harness 与本地编译器、测试框架、调试器、容器运行时、LSP 诊断及预览服务衔接起来，让 Agent 基于真实构建和测试输出做判断，而不是只靠静态读代码猜测。</p>
<p>这类插件天然需要执行命令行和读写工作区文件，因此看到能力扫描里的「执行命令」「写入文件」不必过度紧张，更关键的是看它的<strong>边界设计</strong>：是否默认限定在当前工作区目录内、失败时是否输出完整报错日志而不是静默吞掉、是否避免改写全局环境配置。优先选用预构建的 npm 包，也能在 Windows 与 macOS 上避开耗时的源码编译步骤。</p>`,
    },
  },
  model: {
    en: {
      heading: 'Connecting Custom Models, Gateways & Providers',
      body: `<p>Models and provider plugins register additional LLM backends, local inference servers (such as Ollama, vLLM, or LM Studio), OpenAI-compatible gateways, fallback routers, and provider-specific auth flows inside DeepSeek Harness.</p>
<p>Because model plugins handle prompts, responses, and API credentials, treat trust and transparency as your top selection criteria. Review the source repository before entering any paid API key, verify that endpoints use HTTPS (unless pointing strictly to <code>127.0.0.1</code> for a local server), and understand whether a third-party proxy or "free lane" routes your conversation traffic through an external server you do not control. Keep sensitive proprietary code on providers whose data retention policy you have explicitly verified.</p>`,
    },
    zh: {
      heading: '模型与账号接入插件：扩展推理后端与安全须知',
      body: `<p>模型与账号接入插件用于为 DeepSeek Harness 接入更多模型后端、本地推理服务（如 Ollama、vLLM、LM Studio）、OpenAI 兼容中转网关、自动降级路由以及特定平台的鉴权通道。</p>
<p>由于这类插件直接经手你的对话内容和 API 密钥，选型时应把<strong>透明度与安全性</strong>放在第一位：填入付费 Key 前先核对 GitHub 源码与发布包是否一致；除非连接本机 <code>127.0.0.1</code> 推理服务，否则优先确认接口使用 HTTPS 加密传输；对于社区提供的第三方中转或免费车道，要清楚对话数据会经过外部节点，涉及隐私或公司源码的任务建议只走自己可控的模型通道。</p>`,
    },
  },
  memory: {
    en: {
      heading: 'Persistent Memory & Knowledge Base Plugins',
      body: `<p>Memory plugins give DeepSeek Harness continuity across separate sessions by storing preferences, project facts, architectural decisions, and searchable notes in local Markdown files, SQLite databases, or vector indexes.</p>
<p>Good memory plugins stay inspectable and editable by hand. Before adopting one, check where it stores its database (inside the project directory or under your home folder), whether you can export or delete individual memories in plain text, and how aggressively it injects recalled snippets into every prompt. Over-eager memory retrieval can silently inflate token usage or pull stale facts from unrelated projects, so look for plugins that support per-workspace scoping and transparent recall indicators.</p>`,
    },
    zh: {
      heading: '记忆插件：跨会话知识沉淀与选型建议',
      body: `<p>记忆插件帮助 DeepSeek Harness 在不同会话之间保留长期上下文——例如你的编码偏好、项目架构约定、排障笔记与个人知识库，底层通常采用本地 Markdown、SQLite 或向量检索实现。</p>
<p>好用的记忆插件通常具备「可查看、可编辑、可隔离」三个特征：数据存放在清晰的本地目录里，支持直接查看或删除单条记忆，并且能按项目工作区隔离，避免把 A 项目的旧结论带进 B 项目。同时注意观察它的召回策略：每轮对话都无差别注入大量历史片段会明显抬高 Token 消耗，优先选择按需检索或带召回预览的方案。</p>`,
    },
  },
  theme: {
    en: {
      heading: 'Themes & Appearance Plugins for Comfortable Long Sessions',
      body: `<p>Theme plugins customize the visual palette, contrast ratios, code-block highlighting, font pairings, and density of the DeepSeek Harness interface without altering how tools or agents execute.</p>
<p>Because pure themes only load CSS variables and static assets, they are among the lowest-risk plugins in the ecosystem and typically hot-activate without restarting the host. When choosing a theme, check that it supports both light and dark modes (or explicitly matches your OS preference), preserves accessible text contrast inside code diffs and terminal output, and leaves no stray global overrides when disabled. If a theme plugin unexpectedly requests shell or network capabilities in its audit summary, inspect its repository before installing.</p>`,
    },
    zh: {
      heading: '主题与外观插件：低风险定制阅读与编码体验',
      body: `<p>主题与外观插件专注于定制 DeepSeek Harness 的配色方案、字体排版、代码块高亮与界面信息密度，不介入工具调用或模型逻辑，是整个生态里最轻量、风险最低的一类插件。</p>
<p>纯样式主题通常只需注入 CSS 变量和静态资源，安装后大多支持热生效、无需重启宿主。挑选时建议留意三点：是否同时照顾浅色与深色模式、在代码 Diff 与终端输出区域对比度是否清晰可读、以及关闭后是否能干净还原默认样式。如果在某款主题详情页的能力扫描里意外看到「执行命令」或「联网」提示，建议先点进源码仓库确认原因再安装。</p>`,
    },
  },
}

export const GUIDES = [
  {
    slug: 'how-to-choose-dsh-plugins',
    updated: '2026-12-13',
    readMin: { en: '6 min read', zh: '约 5 分钟阅读' },
    tag: { en: 'Selection Guide', zh: '选型指南' },
    en: {
      title: 'How to Evaluate a DSH Plugin Before Installing',
      desc: 'A practical framework for reading 30-day downloads, GitHub stars, npm verification, and static capability labels in the Awesome DSH Plugin catalog.',
      lead: 'With thousands of community plugins listed in Awesome DSH Plugin, picking trustworthy, actively maintained tools takes a repeatable checklist — not guesswork.',
      body: `<h2>Start with the distribution source: npm vs. GitHub</h2>
<p>The single fastest quality signal on any listing in this catalog is how the plugin is distributed. Entries published to <strong>npm</strong> show a verified package name and a prebuilt install command (<code>dsh plugin --profile web add &lt;package&gt;</code>). Our automated npm probe links a package only when the published npm manifest's <code>repository</code> field points straight back to the listed GitHub repository — preventing name-squatting mismatches.</p>
<p>Prebuilt npm packages install without running arbitrary build scripts on your machine and resolve cleanly across Windows, macOS, and Linux. By contrast, raw <code>github:owner/repo</code> installs download the repository archive and often require build-script approval (<code>allowBuilds</code>) before pnpm finishes installation. GitHub-only plugins can still be completely legitimate — especially brand-new releases or fast-moving experiments — but they warrant a closer look at the source code first.</p>

<h2>Read downloads and stars together, never in isolation</h2>
<p>Every catalog entry tracks two independent popularity metrics: <strong>30-day combined downloads</strong> (aggregated from npmjs and npmmirror) and <strong>GitHub stars</strong>. Looking at either number alone can mislead you:</p>
<ul>
  <li><strong>Baseline registry traffic:</strong> Even newly published 0-star npm packages routinely register 800 to 2,500 monthly downloads from global mirror syncs, CI scanners, and security crawlers. Treat downloads below 3,000 as baseline registry noise unless paired with real community activity.</li>
  <li><strong>High stars, zero npm downloads:</strong> Several popular plugins intentionally ship only from GitHub or release tarballs. Their download counter is absent (not zero), so GitHub stars and recent commit history tell the real story.</li>
  <li><strong>Strong combined signal:</strong> Plugins with both steady multi-thousand monthly downloads and organic GitHub stars, recent commits, and clear release notes are the safest bets for daily workflows.</li>
</ul>

<h2>Inspect the capability audit card on the detail page</h2>
<p>Every plugin detail page on <strong>awesome-dsh-plugin.com</strong> publishes the output of our static capability scanner whenever the package artifact could be scanned. Rather than hiding technical details or labeling everything dangerous, the scanner lists concrete surfaces found in the code: <code>fs-read</code>, <code>fs-write</code>, <code>shell</code>, <code>network</code>, <code>credentials</code>, <code>env</code>, and <code>dynamic-code</code>.</p>
<p>Always evaluate capabilities <strong>against the plugin's stated purpose</strong>:</p>
<table>
  <thead><tr><th>Plugin type</th><th>Expected capabilities</th><th>Worth checking closer</th></tr></thead>
  <tbody>
    <tr><td>Theme / UI tweak</td><td>None, or light host-runtime hooks</td><td><code>shell</code>, <code>credentials</code>, or <code>dynamic-code</code></td></tr>
    <tr><td>Model provider</td><td><code>network</code>, <code>credentials</code>, <code>env</code></td><td>Plaintext <code>http://</code> to non-local hosts</td></tr>
    <tr><td>Dev / Git tool</td><td><code>fs-read</code>, <code>fs-write</code>, <code>shell</code></td><td>Unexplained external network calls</td></tr>
    <tr><td>Local memory store</td><td><code>fs-read</code>, <code>fs-write</code></td><td>External uploads not mentioned in the README</td></tr>
  </tbody>
</table>
<blockquote><p><strong>Remember:</strong> "No capabilities detected" means the static scanner did not match known patterns — it is never a cryptographic proof of safety. Conversely, a legitimate build tool will naturally trigger <code>shell</code> and <code>fs-write</code>.</p></blockquote>

<h2>Check host compatibility and update hygiene</h2>
<p>DeepSeek Harness evolves quickly across <code>0.1.x</code>, <code>0.2.x</code>, and <code>0.3.x</code> lines. Before committing a plugin to your primary profile, open its GitHub repository and verify three quick things: when the last release shipped, whether its <code>package.json</code> declares a <code>@deepseek-ai/dsh-settings</code> peer range covering your running DSH version, and whether open issues show active maintainer responses. If you test unfamiliar plugins frequently, keep a separate scratch profile so experiments never disturb your daily workspace.</p>

<h2>A 60-second pre-install checklist</h2>
<ol>
  <li>Confirm the plugin solves a real gap you do not already cover with an installed plugin.</li>
  <li>Prefer verified npm or release-tarball builds over unpinned floating branches.</li>
  <li>Compare the capability summary against what the plugin claims to do.</li>
  <li>Install one plugin at a time and reload or restart so any conflict is immediately obvious.</li>
</ol>`,
    },
    zh: {
      title: '安装 DSH 插件前怎么评估？一份实用选型清单',
      desc: '教你结合 30 天下载量、GitHub Star、npm 反向校验和静态能力扫描结果，快速判断一个 DeepSeek Harness 插件是否值得安装。',
      lead: 'Awesome DSH Plugin 已收录上千个社区插件。想在几分钟内挑出稳定、安全、维护活跃的插件，靠的不是碰运气，而是一套可复用的核查方法。',
      body: `<h2>第一步：先看分发方式（npm 预构建 vs. GitHub 源码）</h2>
<p>判断插件成熟度最快的信号，是看它有没有发布预构建的 <strong>npm 包</strong>。本站的自动化探测脚本只有在 npm 包的 <code>repository</code> 字段反向指回对应 GitHub 仓库时，才会把两者关联起来——这能避免同名抢注导致的误装。</p>
<p>npm 预构建包安装速度快、跨 Windows / macOS / Linux 行为一致，而且通常无需在安装期跑构建脚本。相对地，纯 <code>github:owner/repo</code> 来源会拉取整个仓库归档，首次安装往往还需要在 <code>pnpm-workspace.yaml</code> 里放行 <code>allowBuilds</code>。纯 GitHub 插件并非不好（很多新项目或高频迭代工具会先用 GitHub 分发），但安装前更值得点进源码仓库看一眼。</p>

<h2>第二步：把下载量和 Star 放在一起看</h2>
<p>目录里的每个条目同时展示 <strong>30 天合并下载量</strong>（聚合 npmjs 与 npmmirror）和 <strong>GitHub Star</strong>。只看其中一个数字很容易产生误判：</p>
<ul>
  <li><strong>npm 镜像的底噪流量：</strong> 即使是刚发布、0 Star 的 npm 包，也会因为全球镜像同步和自动化扫描器产生每月 800–2,500 次下载。因此低于 3,000 的单月下载量更像基础底噪，不能单独当作高人气依据。</li>
  <li><strong>高 Star 但没有下载量：</strong> 不少头部插件只走 GitHub 或 Release 压缩包分发，它们没有 npm 包，下载量字段会留空（而不是 0），此时应结合 Star 数和最近提交记录判断活跃度。</li>
  <li><strong>稳健的组合信号：</strong> 同时具备数千级以上月下载、真实 Star、清晰更新日志与持续提交记录的插件，最适合放进日常主力环境。</li>
</ul>

<h2>第三步：对照插件定位看静态能力扫描</h2>
<p>本站详情页会展示静态能力扫描器从安装包中提取出的行为面，例如 <code>读取文件</code>、<code>写入文件</code>、<code>执行命令</code>、<code>联网访问</code>、<code>读取密钥/凭据</code>、<code>动态执行代码</code> 等。正确用法不是“看到红字就一刀切”，而是<strong>看能力与插件功能是否匹配</strong>：</p>
<table>
  <thead><tr><th>插件类型</th><th>合理的能力范围</th><th>值得多看一眼的信号</th></tr></thead>
  <tbody>
    <tr><td>主题 / 纯样式</td><td>无额外能力，或仅轻量宿主 UI 挂载</td><td>出现执行命令、读取密钥或动态执行代码</td></tr>
    <tr><td>模型接入 / 网关</td><td>联网访问、读取密钥、环境变量</td><td>向非本机地址发起明文 <code>http://</code> 请求</td></tr>
    <tr><td>开发 / Git 工具</td><td>读写文件、执行命令</td><td>README 未说明的外部联网上报</td></tr>
    <tr><td>本地记忆库</td><td>读写文件</td><td>未声明的远程同步或凭据读取</td></tr>
  </tbody>
</table>
<blockquote><p><strong>注意：</strong>「未检出风险」只表示静态扫描未命中已知规则，不等于绝对安全；反之，开发工具和自动化插件命中「执行命令」「写入文件」属于正常行为。</p></blockquote>

<h2>第四步：确认宿主版本兼容与维护节奏</h2>
<p>DeepSeek Harness 正处于 <code>0.1.x</code> → <code>0.2.x</code> → <code>0.3.x</code> 快速演进期。把插件装进主力 profile 前，建议顺手确认三件事：最近一次发版时间是否在近期、<code>package.json</code> 里的 <code>@deepseek-ai/dsh-settings</code> 依赖范围是否覆盖你当前的 DSH 版本、以及 GitHub Issues 里作者是否积极响应。平时尝鲜大量新插件时，建议单独建一个测试 profile，避免影响主力工作区。</p>

<h2>60 秒装前速查清单</h2>
<ol>
  <li>确认它解决的是真实痛点，没有和已装插件功能重叠。</li>
  <li>优先选通过校验的 npm 包或固定版本的 Release 压缩包，少用未锁提交的浮动分支。</li>
  <li>核对详情页能力概览是否符合插件自述的功能边界。</li>
  <li>一次只装一个关键插件并重载页面，出冲突时能立刻定位。</li>
</ol>`,
    },
  },
  {
    slug: 'how-to-publish-dsh-plugin',
    updated: '2026-12-13',
    readMin: { en: '7 min read', zh: '约 6 分钟阅读' },
    tag: { en: 'Author Handbook', zh: '作者指南' },
    en: {
      title: 'How to Package, Publish, and Submit a DSH Plugin',
      desc: 'Step-by-step author checklist for shipping a clean DeepSeek Harness plugin to npm and getting listed in Awesome DSH Plugin via a single YAML pull request.',
      lead: 'Getting your DeepSeek Harness plugin into the public catalog and the in-app marketplace takes one clean package manifest, one verified npm publish, and one YAML file.',
      body: `<h2>1. Structure a clean, prebuilt package</h2>
<p>DeepSeek Harness loads plugins as Cordis bundles declared in <code>package.json</code> under the <code>dsh</code> field. Before publishing, make sure your package ships compiled JavaScript and CSS artifacts in the published tarball — never force users to compile TypeScript on install.</p>
<ul>
  <li>Set <code>"files"</code> explicitly (for example <code>["lib", "client", "cordis.patch.yml", "locale"]</code>) so test fixtures, build caches, and local dotfiles are excluded.</li>
  <li>Keep <code>peerDependencies</code> accurate — especially <code>@deepseek-ai/dsh-settings</code>. Declare the real DSH versions you have tested so users get clear compatibility checks instead of runtime crashes.</li>
  <li>Avoid unnecessary <code>postinstall</code> or <code>prepare</code> scripts in published npm packages; pnpm blocks lifecycle scripts by default unless a user explicitly approves them.</li>
</ul>

<h2>2. Add the repository backlink before publishing to npm</h2>
<p>Our catalog links an npm package automatically only when it can prove ownership. In your <code>package.json</code>, include a <code>repository</code> block pointing to the exact GitHub repository you are submitting:</p>
<pre><code>{
  "name": "@your-scope/dsh-my-plugin",
  "version": "1.0.0",
  "repository": {
    "type": "git",
    "url": "https://github.com/your-handle/dsh-my-plugin.git"
  }
}</code></pre>
<p>For a monorepo subdirectory plugin, also include the <code>"directory"</code> field inside <code>repository</code> so automated probes match the exact subpath without colliding with sibling packages.</p>

<h2>3. Write a concise, concrete bilingual description</h2>
<p>Both Awesome DSH Plugin and in-app search rely heavily on your listing's English and Chinese descriptions. Describe <strong>what the plugin does, where it appears in DSH, and any prerequisites</strong> (OS requirements, API keys, or local binaries) in two or three factual sentences. Avoid marketing superlatives or generic taglines like "best AI helper" — specific verbs and feature nouns help users and search engines find your plugin accurately.</p>

<h2>4. Submit one YAML file under <code>data/plugins/</code></h2>
<p>Open a pull request against <a href="https://github.com/awesome-dsh-plugin/awesome-dsh-plugin" rel="noopener">awesome-dsh-plugin</a> adding a single YAML file named <code>&lt;owner&gt;__&lt;repo&gt;.yml</code> (or <code>&lt;owner&gt;__&lt;repo&gt;--&lt;subpath&gt;.yml</code> for a monorepo package). Never hand-edit <code>README.md</code> or <code>README.zh.md</code> in your PR — GitHub Actions regenerates both READMEs, <code>/plugins.json</code>, and the website automatically after merge.</p>
<pre><code>name: dsh-my-plugin
url: https://github.com/your-handle/dsh-my-plugin
category: tools
description:
  en: Adds a local SQLite query tool and result preview panel to DeepSeek Harness. Read-only by default; supports custom database paths in plugin settings.
  zh: 为 DeepSeek Harness 增加本地 SQLite 查询工具与结果预览面板。默认只读模式，可在插件设置中配置数据库路径。</code></pre>

<h2>5. Add screenshots and keep releases discoverable</h2>
<p>Listings with real interface screenshots hosted inside the repository (referenced via GitHub's own hosting) earn far higher engagement on plugin cards. Tag your GitHub releases cleanly (<code>v1.0.0</code>, <code>v1.1.0</code>) with short changelogs so update-note probes can surface what changed whenever users inspect an available upgrade.</p>`,
    },
    zh: {
      title: '如何打包、发布并向 Awesome DSH Plugin 提交插件',
      desc: '面向插件作者的完整上架手册：从预构建打包、npm 仓库反向校验配置，到提交单个 YAML PR 自动收录与展示优化。',
      lead: '把你的 DeepSeek Harness 插件送进公共目录和内置插件市场，只需要做好三件事：干净的预构建包、正确的 npm 仓库声明，以及一个 YAML 提交文件。',
      body: `<h2>一、打包成干净的预构建产物</h2>
<p>DeepSeek Harness 通过 <code>package.json</code> 中的 <code>dsh</code> 字段加载插件 bundle。发布前务必把 TypeScript / 前端代码提前编译进发布包，不要让用户在安装阶段临时编译：</p>
<ul>
  <li>在 <code>package.json</code> 里明确声明 <code>"files"</code> 白名单（如 <code>["lib", "client", "cordis.patch.yml"]</code>），避免把测试文件、本地缓存或敏感配置打进包里。</li>
  <li>准确声明 <code>peerDependencies</code>（特别是 <code>@deepseek-ai/dsh-settings</code>），覆盖你实际验证过的 DSH 版本线，避免宿主升级时误拦截或启动报错。</li>
  <li>已发布的 npm 包尽量不要带 <code>prepare</code> / <code>postinstall</code> 脚本——pnpm 默认会拦截构建脚本，增加普通用户的安装阻力。</li>
</ul>

<h2>二、发布 npm 前配置好 repository 反向校验</h2>
<p>目录的自动化探测脚本只有在确认 npm 包归属于该 GitHub 仓库时，才会把两者关联起来。请在 <code>package.json</code> 中写清楚 <code>repository</code>：</p>
<pre><code>{
  "name": "@your-scope/dsh-my-plugin",
  "version": "1.0.0",
  "repository": {
    "type": "git",
    "url": "https://github.com/your-handle/dsh-my-plugin.git"
  }
}</code></pre>
<p>如果插件位于 monorepo 的子目录，记得在 <code>repository</code> 中补充 <code>"directory"</code> 字段，这样探测脚本能精准匹配子包，不会和同仓库其他插件冲突。</p>

<h2>三、写清楚中英文具体场景描述</h2>
<p>无论是网站搜索还是插件市场里的「AI 猜你喜欢」，核心依据都是你填写的中英文 <code>description</code>。建议用 2–3 句平实的话说明：<strong>它解决什么具体问题、入口出现在 DSH 的哪个位置、以及有没有前置条件</strong>（比如仅限 Windows、需要 API Key 或依赖某个本地 CLI）。少写「最强」「神器」这类空泛修饰，多写具体功能词。</p>

<h2>四、在 <code>data/plugins/</code> 下新增一个 YAML 文件提 PR</h2>
<p>向 <a href="https://github.com/awesome-dsh-plugin/awesome-dsh-plugin" rel="noopener">awesome-dsh-plugin</a> 提交 PR，只需新增 <code>data/plugins/&lt;owner&gt;__&lt;repo&gt;.yml</code>（子目录插件命名为 <code>&lt;owner&gt;__&lt;repo&gt;--&lt;subpath&gt;.yml</code>）。<strong>不要手动修改 <code>README.md</code> 或 <code>README.zh.md</code></strong>——合并后工作流会自动重新生成 README、<code>/plugins.json</code> 与官网页面。</p>
<pre><code>name: dsh-my-plugin
url: https://github.com/your-handle/dsh-my-plugin
category: tools
description:
  en: Adds a local SQLite query tool and result preview panel to DeepSeek Harness. Read-only by default; supports custom database paths in plugin settings.
  zh: 为 DeepSeek Harness 增加本地 SQLite 查询工具与结果预览面板。默认只读模式，可在插件设置中配置数据库路径。</code></pre>

<h2>五、补充截图与规范 Release 日志</h2>
<p>把真实界面截图直接放在插件仓库中并配置好路径，能让用户在卡片列表里一眼看懂你的插件。发版时坚持打规范的 GitHub Release 标签（如 <code>v1.0.0</code>）并附简洁更新说明，更新日志探测脚本会自动抓取并在用户升级前展示。</p>`,
    },
  },
  {
    slug: 'dsh-plugin-security-model',
    updated: '2026-12-13',
    readMin: { en: '6 min read', zh: '约 5 分钟阅读' },
    tag: { en: 'Security', zh: '安全机制' },
    en: {
      title: 'DSH Plugin Security & Static Capability Scanning Explained',
      desc: 'Why DeepSeek Harness plugins run unsandboxed, what our automated static scanner detects, and how to interpret capability disclosures responsibly.',
      lead: 'Understanding the real trust boundary of DeepSeek Harness plugins helps you make informed decisions without ignoring warnings — or panicking over normal permissions.',
      body: `<h2>The real trust boundary: plugins run with your OS permissions</h2>
<p>DeepSeek Harness plugins are Node.js and browser modules loaded directly into your local DSH host. That architecture gives plugins deep power — they can add new tools, watch local files, register HTTP routes on the local DSH server, and customize the web UI — but it also means <strong>there is no operating-system sandbox isolating a plugin from your account</strong>.</p>
<p>Two common misconceptions are worth clearing up immediately:</p>
<ul>
  <li><strong>Tool approval dialogs protect against unwanted model invocations, not malicious plugin code.</strong> A plugin's server module executes as soon as the profile loads it, even before you send a single chat message.</li>
  <li><strong>Listing in Awesome DSH Plugin is an index, not a manual code audit.</strong> Automated gates verify formatting, repository links, and static patterns, while the underlying code remains maintained by its independent author.</li>
</ul>

<h2>How our static capability scanner works</h2>
<p>For every listed plugin, our build pipeline runs a static analyzer (<code>dsh-trust-check</code>) against the actual installable artifact (the npm tarball, declared release archive, or repository tree) without executing any code or opening network sockets. It inspects imported modules, API calls, file patterns, and package lifecycle scripts to record factual capability tags:</p>
<ul>
  <li><strong>Filesystem (<code>fs-read</code>, <code>fs-write</code>):</strong> Reads or modifies files using Node's filesystem APIs.</li>
  <li><strong>Shell (<code>shell</code>):</strong> Spawns subprocesses via <code>child_process</code> or shell helpers.</li>
  <li><strong>Network &amp; credentials (<code>network</code>, <code>credentials</code>, <code>env</code>):</strong> Makes outbound requests, accesses environment variables, or references credential/token paths.</li>
  <li><strong>Dynamic code &amp; install scripts (<code>dynamic-code</code>, <code>install-scripts</code>):</strong> Evaluates code dynamically or runs scripts during <code>pnpm install</code>.</li>
</ul>

<h2>Why we surface facts instead of a fake "100% Safe" badge</h2>
<p>Static analysis has fundamental limits: obfuscated code, runtime downloads, or indirect behavior in transitive dependencies can evade pattern rules. That is why this catalog never stamps a plugin "Verified Safe." Instead, we report <strong>what the scanner observed</strong> and note explicitly when a package has not been scanned yet or when a combination warrants extra review — such as plaintext <code>http://</code> endpoints to remote hosts or unauthenticated local HTTP routes that browser tabs could reach.</p>

<h2>Practical security habits for everyday DSH users</h2>
<ol>
  <li><strong>Pin commits for GitHub-sourced plugins:</strong> Prefer <code>github:owner/repo#&lt;40-char-sha&gt;</code> over a moving default branch when you cannot switch to a versioned npm release.</li>
  <li><strong>Review <code>allowBuilds</code> prompts carefully:</strong> Only authorize build scripts for packages you actually intend to install and trust.</li>
  <li><strong>Separate experimental profiles:</strong> Keep work credentials and production repositories in a lean profile with a small, audited set of plugins, and test unfamiliar community plugins in a separate profile.</li>
  <li><strong>Report abuse immediately:</strong> If you spot malicious code, hidden credential exfiltration, or hijacked packages in any listing, open an issue on GitHub or email the maintainer so the entry can be removed promptly.</li>
</ol>`,
    },
    zh: {
      title: 'DSH 插件安全边界与静态能力扫描原理解析',
      desc: '讲清 DeepSeek Harness 插件为什么不在沙盒中运行、目录的静态能力扫描能查出什么与不能查出什么，以及日常安全习惯。',
      lead: '搞清楚 DeepSeek Harness 插件真实的权限边界，既能避免盲目安装来路不明的代码，也能在看到正常权限提示时做出理性判断。',
      body: `<h2>真实的安全边界：插件以你本人的系统权限运行</h2>
<p>DeepSeek Harness 插件本质上是直接加载到本机 DSH 宿主里的 Node.js 服务端模块与前端组件。这种架构让插件拥有极强的扩展力——可以注册工具、监听文件、挂载本地路由和改造界面——但也意味着<strong>插件代码本身并没有被操作系统沙盒隔离</strong>。</p>
<p>有两个常见误区需要提前厘清：</p>
<ul>
  <li><strong>对话里的「工具审批」管不住插件自身代码：</strong> 审批弹窗只控制模型何时调用某个工具，而插件的服务端代码在 profile 启动加载那一刻就已经开始执行。</li>
  <li><strong>被 Awesome DSH Plugin 收录不等于人工逐行审计：</strong> 自动化流水线会核验格式、仓库归属和静态能力特征，但插件代码仍由原作者独立维护。</li>
</ul>

<h2>静态能力扫描到底扫了什么？</h2>
<p>构建流水线会使用 <code>dsh-trust-check</code> 对每个插件实际可安装的产物（npm 压缩包、声明的 Release 归档或仓库源码）进行纯静态分析——全程不执行插件代码、不发起外网连接——提取出以下事实标签：</p>
<ul>
  <li><strong>文件读写（<code>fs-read</code>、<code>fs-write</code>）：</strong> 是否调用文件系统 API 读取或修改本地文件。</li>
  <li><strong>执行命令（<code>shell</code>）：</strong> 是否通过 <code>child_process</code> 等方式拉起系统子进程。</li>
  <li><strong>联网与凭据（<code>network</code>、<code>credentials</code>、<code>env</code>）：</strong> 是否发起网络请求、读取环境变量或涉及密钥/令牌存储路径。</li>
  <li><strong>动态代码与安装脚本（<code>dynamic-code</code>、<code>install-scripts</code>）：</strong> 是否动态求值执行代码，或在 <code>pnpm install</code> 期间自动跑脚本。</li>
</ul>

<h2>为什么我们不打「安全认证」徽章？</h2>
<p>任何静态分析都有天然局限：混淆代码、运行时拉取远端脚本或深层间接依赖里的行为，都可能绕过静态规则。因此本站从不把「未检出」说成「绝对安全」，而是如实列出扫描观察到的事实，并在出现更值得留意的信号（例如向外部域名发起明文 <code>http://</code> 请求、或未做宿主鉴权的本地 HTTP 路由）时提醒用户优先核查。</p>

<h2>普通用户的四条实用安全习惯</h2>
<ol>
  <li><strong>GitHub 源尽量锁 commit：</strong> 若插件未发 npm，尽量用 <code>github:owner/repo#&lt;40位sha&gt;</code> 替代随时可能变动的主分支。</li>
  <li><strong>谨慎放行 <code>allowBuilds</code>：</strong> pnpm 拦截安装期脚本是在保护你，只为你认识且确认要装的包添加白名单。</li>
  <li><strong>主力环境与尝鲜环境分离：</strong> 含公司代码或重要密钥的 profile 只保留少量精挑细选的插件，测试陌生新插件时另开一个干净 profile。</li>
  <li><strong>发现异常及时举报：</strong> 若发现收录条目存在恶意代码、隐蔽窃取凭据或包被劫持，请第一时间在 GitHub 提 issue 或邮件联系维护者下架。</li>
</ol>`,
    },
  },
  {
    slug: 'npm-vs-github-tarball-plugins',
    updated: '2026-12-13',
    readMin: { en: '5 min read', zh: '约 5 分钟阅读' },
    tag: { en: 'Distribution', zh: '分发与安装' },
    en: {
      title: 'npm vs. Release Tarball vs. GitHub Source Installs in DSH',
      desc: 'Compare the three ways DeepSeek Harness plugins are distributed and installed, including speed, lockfile stability, allowBuilds prompts, and update detection.',
      lead: 'Every plugin page in Awesome DSH Plugin lists one to three install commands. Knowing why they behave differently saves hours of install and update friction.',
      body: `<h2>Why the catalog prioritizes npm first, tarball second, GitHub third</h2>
<p>When you open a plugin detail page, you may see up to three install paths: an <strong>npm package</strong>, a <strong>GitHub Release tarball</strong>, and a <strong>GitHub repository shortcut</strong> (<code>github:owner/repo</code>). The order is intentional — each tier trades convenience, reproducibility, and build overhead differently.</p>

<table>
  <thead><tr><th>Install source</th><th>Prebuilt?</th><th><code>allowBuilds</code> needed?</th><th>Versioned updates</th><th>Install speed</th></tr></thead>
  <tbody>
    <tr><td><strong>npm package</strong></td><td>Yes</td><td>Rarely (only native deps)</td><td>Exact semver + mirrors</td><td>Fastest (CDN)</td></tr>
    <tr><td><strong>Release tarball (.tgz)</strong></td><td>Usually yes</td><td>Usually no</td><td>Depends on release URL</td><td>Medium</td></tr>
    <tr><td><strong><code>github:owner/repo</code></strong></td><td>Often needs build</td><td>Frequently yes</td><td>Commit / HEAD tracking</td><td>Slowest (full repo)</td></tr>
  </tbody>
</table>

<h2>1. npm packages (recommended for daily use)</h2>
<p>Installing from npm downloads only the files listed in the author's <code>files</code> manifest — typically a few hundred kilobytes of already-compiled JavaScript. npm packages also work seamlessly with regional mirrors like <code>npmmirror</code>, support exact semver pinning and rollback, and allow DSH's compatibility gate to verify <code>peerDependencies</code> before touching your profile.</p>

<h2>2. Prebuilt GitHub Release tarballs</h2>
<p>Some authors attach a compiled <code>.tgz</code> archive to GitHub Releases without publishing to npm. Release tarballs avoid running <code>prepare</code> scripts on your machine and keep the download smaller than a whole git archive. Watch out for one subtlety: a <code>/releases/latest/download/...</code> URL floats to whatever the author publishes next, whereas a version-pinned release URL stays immutable until you explicitly update it.</p>

<h2>3. Direct <code>github:owner/repo</code> installs</h2>
<p>Pointing DSH directly at a GitHub repository fetches the entire repository snapshot (including docs, tests, and assets). If the repository only commits TypeScript source and defines a <code>prepare</code> script, pnpm halts with <code>ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED</code> until you approve that package under <code>allowBuilds</code> in your profile's <code>pnpm-workspace.yaml</code>. Additionally, if an author pushes commits to <code>main</code> without bumping <code>package.json</code>'s version, floating installs can drift silently between machines.</p>

<h2>When to switch from GitHub to npm</h2>
<p>Many plugins start out as GitHub-only experiments and later publish to npm once their API stabilizes. When that happens, our npm probe detects the verified <code>repository</code> backlink and updates the catalog's primary install command automatically. Switching an existing GitHub install over to the verified npm package gives you faster upgrades, reliable release-age protection, and clean rollback across versions.</p>`,
    },
    zh: {
      title: 'DSH 插件三种安装源对比：npm、Release 压缩包与 GitHub 源码',
      desc: '全面对比 npm 包、GitHub Release 预构建压缩包和 github: 源码三种安装方式在速度、构建授权、锁版本和自动更新上的差异。',
      lead: '打开插件详情页时，你可能同时看到 npm、Release 压缩包和 GitHub 源码三条安装命令。弄清它们的区别，能少踩大半安装与更新坑。',
      body: `<h2>为什么目录默认按「npm → Release 压缩包 → GitHub 源码」排序？</h2>
<p>这三种分发方式在下载体积、构建风险、可复现性与更新体验上差异非常明显：</p>

<table>
  <thead><tr><th>安装来源</th><th>是否预构建</th><th>需放行 <code>allowBuilds</code></th><th>版本与更新体验</th><th>下载速度</th></tr></thead>
  <tbody>
    <tr><td><strong>npm 包</strong></td><td>是</td><td>极少（仅含原生模块时）</td><td>标准语义化版本 + 国内镜像</td><td>最快（CDN）</td></tr>
    <tr><td><strong>Release 压缩包</strong></td><td>通常已构建</td><td>通常不需要</td><td>取决于是否固定版本号 URL</td><td>中等</td></tr>
    <tr><td><strong><code>github:owner/repo</code></strong></td><td>常需本地构建</td><td>经常需要</td><td>依赖 commit / 仓库版本</td><td>较慢（整库下载）</td></tr>
  </tbody>
</table>

<h2>一、npm 包（日常首选）</h2>
<p>从 npm 安装只会下载作者在 <code>files</code> 白名单里打包好的运行产物，通常只有几百 KB，且无需在你的机器上跑编译脚本。它天然兼容 npmmirror 等国内镜像源，支持精确版本号锁定与回滚，也能让 DSH 宿主在安装前直接校验 <code>peerDependencies</code> 兼容性。</p>

<h2>二、GitHub Release 预构建压缩包（.tgz）</h2>
<p>部分插件未上架 npm，但作者会在 GitHub Releases 里上传编译好的 <code>.tgz</code> 文件。它同样避开了本地编译步骤、体积比整库源码更小。需要注意的是：指向 <code>/releases/latest/download/</code> 的链接会随作者后续发版浮动，而带具体版本号路径的链接则保持固定，直到你主动更新。</p>

<h2>三、直接从 <code>github:owner/repo</code> 安装</h2>
<p>GitHub 源会拉取整个仓库压缩包（包括测试、图片和文档）。如果仓库只提交了 TypeScript 源码并依赖 <code>prepare</code> 脚本编译，pnpm 会默认拦截并报 <code>ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED</code>，需要你在 profile 的 <code>pnpm-workspace.yaml</code> 里显式放行 <code>allowBuilds</code>。此外，如果作者往默认分支推了新提交却没升版本号，不同机器在同一时间拉到的内容可能并不一致。</p>

<h2>什么时候建议从 GitHub 切换到 npm？</h2>
<p>很多社区插件早期只在 GitHub 迭代，稳定后才会发布到 npm。一旦作者完成 npm 发布并配置好 <code>repository</code> 反向指向，本站探测脚本会自动把首选安装命令升级为 npm。把旧的 GitHub 源切换为经过校验的 npm 包后，后续升级、国内加速和失败回滚都会稳得多。</p>`,
    },
  },
  {
    slug: 'building-dsh-skills-and-tools',
    updated: '2026-12-13',
    readMin: { en: '6 min read', zh: '约 6 分钟阅读' },
    tag: { en: 'Architecture', zh: '架构实践' },
    en: {
      title: 'Designing Reliable DSH Tool and Skill Plugins',
      desc: 'Architectural best practices for building DeepSeek Harness tools and skills: crisp schemas, idempotent actions, bounded outputs, and graceful disposal.',
      lead: 'Great DSH plugins feel invisible when they work and transparent when they fail. These engineering patterns separate dependable plugins from fragile ones.',
      body: `<h2>Choose the right primitive: Tool vs. Skill vs. UI bundle</h2>
<p>Before writing code, decide which extension surface actually matches your goal:</p>
<ul>
  <li><strong>Skill plugins</strong> package reusable domain instructions, checklists, and helper scripts that teach the agent <em>how</em> to approach a workflow without adding new runtime APIs. They carry the lowest maintenance overhead across host upgrades.</li>
  <li><strong>Tool plugins</strong> expose structured functions callable by the model when the agent needs deterministic I/O — querying an API, parsing a binary format, or running a scoped local operation.</li>
  <li><strong>Client UI bundles</strong> should be reserved for interactions that genuinely benefit from visual affordances: dashboards, diff viewers, toggles, or status indicators.</li>
</ul>

<h2>Design tool schemas for model accuracy, not maximum flexibility</h2>
<p>Every tool name, description, and parameter schema consumes prompt context on every turn. Plugins that register 20 thinly differentiated tools degrade the agent's accuracy across the entire session. Consolidate related operations into a small number of cohesive tools, use explicit enums instead of open-ended strings wherever possible, and make every parameter description answer two questions: <em>what format is expected</em> and <em>what happens when omitted</em>.</p>

<h2>Bound output size and fail with actionable diagnostics</h2>
<p>Returning a 400 KB raw JSON dump or an unbounded command log directly from a tool call bloats conversation context and triggers premature compaction. Always summarize or paginate large outputs, truncate cleanly with an explicit note ("showing 50 of 1,420 rows; pass offset=50 for more"), and write full artifacts to a predictable temporary path when the user needs raw data.</p>
<p>When a tool fails, return three concrete facts in plain language: <strong>what failed</strong>, <strong>why</strong> (including the underlying cause rather than a bare <code>fetch failed</code>), and <strong>what the agent or user should try next</strong>.</p>

<h2>Respect Cordis lifecycle and clean disposal</h2>
<p>DSH reloads plugins dynamically during hot mounts, updates, and disable toggles. Register timers, file watchers, HTTP routes, and child processes through Cordis's disposal hooks (<code>ctx.on('dispose', ...)</code>) so unloading or updating your plugin never leaks background intervals, open ports, or duplicate event listeners. Verify your plugin by toggling it off and back on inside a live DSH profile before cutting a release.</p>`,
    },
    zh: {
      title: '设计可靠的 DSH 工具与技能插件：核心架构实践',
      desc: '写给插件开发者的工程经验：如何在 Skill、Tool 与 UI 之间选型，设计高命中率的工具 Schema、控制返回体积并做好 Cordis 生命周期释放。',
      lead: '优秀的 DSH 插件在正常运行时安静顺手，出错时能一眼说清原因。下面几条工程实践，决定了插件能否在真实长期使用中站得住。',
      body: `<h2>先选对扩展形态：Skill、Tool 还是前端 UI？</h2>
<p>动手写代码之前，先判断你的需求最适合哪一层扩展：</p>
<ul>
  <li><strong>Skill（技能包）：</strong> 适合沉淀领域规范、分析步骤与配套脚本，教会模型「怎么做」。它对宿主 API 耦合最低，跨 DSH 大版本升级几乎零维护成本。</li>
  <li><strong>Tool（工具）：</strong> 适合需要确定性 I/O 的能力，例如查询外部 API、读写结构化文件或执行受控本地任务。</li>
  <li><strong>前端 UI Bundle：</strong> 只在确实需要可视化交互时引入，比如状态面板、表格/图表预览、快捷开关或独立工作台。</li>
</ul>

<h2>按「模型好选」而非「参数越多越好」设计 Schema</h2>
<p>每个工具的名称、说明与参数定义都会在每轮对话里占用上下文 Token。一个插件动辄注册二三十个细碎工具，不仅浪费上下文，还会明显拉低模型选工具的准确率。建议把强相关操作合并成少量职责清晰的工具，有限集合尽量用枚举值代替自由字符串，并把参数格式与默认值写进描述里。</p>

<h2>控制工具返回体积，报错必须给出路</h2>
<p>把几百 KB 的原始 JSON 或上万行构建日志直接塞回工具返回值，会瞬间撑爆会话上下文。更稳妥的做法是：默认返回摘要或分页结果（明确标注「共 1,420 条，当前展示前 50 条，可传 offset 继续」），完整原始数据写入可读的临时文件并附上路径。</p>
<p>出错时避免只抛一句 <code>fetch failed</code> 或裸错误码，尽量说清三件事：<strong>发生了什么、真实原因是什么、下一步怎么处理</strong>。</p>

<h2>做好 Cordis 生命周期清理，确保热重载无泄漏</h2>
<p>DSH 支持在运行时热挂载、禁用和升级插件。所有定时器、文件监听器、HTTP 路由和子进程，都应通过 Cordis 的 <code>ctx.on('dispose', ...)</code> 统一释放。发版前务必在真实 DSH profile 里反复执行「关闭 → 重新开启 → 升级」，确认没有残留进程、端口占用或重复监听。</p>`,
    },
  },
  {
    slug: 'dsh-plugin-monorepo-and-subpaths',
    updated: '2026-12-13',
    readMin: { en: '5 min read', zh: '约 5 分钟阅读' },
    tag: { en: 'Author Handbook', zh: '作者指南' },
    en: {
      title: 'Publishing Multi-Plugin Monorepos and Subpath Entries',
      desc: 'How Awesome DSH Plugin indexes monorepo subpackages using #path:/ URLs, YAML naming rules, independent npm links, and per-package READMEs.',
      lead: 'Maintaining a suite of related DeepSeek Harness plugins in one GitHub repository is fully supported — as long as each subpackage keeps a distinct identity.',
      body: `<h2>When a monorepo makes sense (and when it does not)</h2>
<p>Grouping two or three tightly coupled plugins — such as a core engine plus an optional UI dashboard or a family of themes — inside one GitHub repository keeps shared types, build configs, and tests in sync. Avoid stuffing unrelated experiments into one catch-all repo, however, because GitHub stars and repository-level archives are shared across every entry pointing at that repository.</p>

<h2>URL and YAML naming conventions</h2>
<p>In Awesome DSH Plugin, a root plugin points at <code>https://github.com/owner/repo</code>, while a subpackage inside a monorepo points at its subdirectory tree URL:</p>
<pre><code>https://github.com/owner/repo/tree/main/packages/my-plugin</code></pre>
<p>Under <code>data/plugins/</code>, name the submission file <code>owner__repo--packages--my-plugin.yml</code> (or <code>owner__repo--my-plugin.yml</code> matching the subpath). The catalog generates a dedicated detail page at <code>/p/owner/repo--subpath/</code> and translates the GitHub fallback install command automatically into pnpm's subpath syntax: <code>github:owner/repo#path:/packages/my-plugin</code>.</p>

<h2>Independent npm publishing is strongly recommended</h2>
<p>While pnpm supports <code>github:owner/repo#path:/...</code> installs, downloading an entire monorepo tarball just to install one small plugin is slow and prone to workspace build errors. Publishing each subpackage as its own scoped npm package solves both problems cleanly. Set <code>repository.directory</code> in each subpackage's <code>package.json</code>:</p>
<pre><code>"repository": {
  "type": "git",
  "url": "https://github.com/owner/repo.git",
  "directory": "packages/my-plugin"
}</code></pre>
<p>Our npm probe reads <code>repository.directory</code> to pair each npm package with its exact catalog entry without cross-wiring sibling plugins.</p>

<h2>Give every subpackage its own README</h2>
<p>Each subpackage detail page renders the README found inside that specific subdirectory (falling back to the root README only if none exists). Including a concise <code>README.md</code> (and optionally <code>README.zh.md</code>) right beside each subpackage's <code>package.json</code> ensures visitors reading your plugin's catalog page see documentation tailored to that exact package rather than a generic monorepo overview.</p>`,
    },
    zh: {
      title: '多插件 Monorepo 与子目录条目发布规范',
      desc: '详解如何在同一个 GitHub 仓库里维护多个 DSH 插件：子目录 URL 写法、YAML 命名、repository.directory 反向匹配与独立 README 规范。',
      lead: '如果你在同一个 GitHub 仓库里维护一整套关联插件，Awesome DSH Plugin 原生支持子目录独立收录，只需把每个子包的身份边界配置清楚。',
      body: `<h2>什么时候适合用 Monorepo？</h2>
<p>当两三个插件共享同一套类型定义、主题样式或构建脚本时（例如核心后端插件 + 可选可视化面板，或一组同系列主题），放在一个 Monorepo 里维护最省心。但尽量不要把毫不相干的实验项目全塞进一个大仓库——因为所有子条目会共用同一个仓库的 Star 数与整库源码归档。</p>

<h2>子目录 URL 与 YAML 文件命名规则</h2>
<p>仓库根目录插件直接使用仓库地址，而子目录插件需要指向具体的分支目录树地址：</p>
<pre><code>https://github.com/owner/repo/tree/main/packages/my-plugin</code></pre>
<p>提交 PR 时，在 <code>data/plugins/</code> 下将文件命名为 <code>owner__repo--packages--my-plugin.yml</code>（按子路径用 <code>--</code> 连接）。构建脚本会为它生成独立的详情页 <code>/p/owner/repo--subpath/</code>，并自动把 GitHub 兜底安装命令转为 pnpm 子路径格式：<code>github:owner/repo#path:/packages/my-plugin</code>。</p>

<h2>强烈建议为每个子包独立发布 npm</h2>
<p>虽然 pnpm 支持 <code>#path:/</code> 子路径安装，但每次安装都要下载整个 Monorepo 压缩包，且极易触发 workspace 构建报错。最佳做法是给每个子包发布独立的 npm 包，并在子包各自的 <code>package.json</code> 中写明 <code>repository.directory</code>：</p>
<pre><code>"repository": {
  "type": "git",
  "url": "https://github.com/owner/repo.git",
  "directory": "packages/my-plugin"
}</code></pre>
<p>本站的 npm 探测脚本会严格校验 <code>directory</code> 字段，把每个子包精准关联到对应条目，不会把同仓库的兄弟插件配错。</p>

<h2>为每个子包准备独立的 README</h2>
<p>子目录插件的详情页会优先读取该子目录里的 <code>README.md</code>（以及可选的 <code>README.zh.md</code>）。在每个子包目录下单独写一份聚焦该插件功能与配置的 README，能让用户点进详情页时直接看到对口文档，而不是整座 Monorepo 的总览说明。</p>`,
    },
  },
  {
    slug: 'dsh-ecosystem-categories-explained',
    updated: '2026-12-13',
    readMin: { en: '6 min read', zh: '约 5 分钟阅读' },
    tag: { en: 'Ecosystem Map', zh: '生态图谱' },
    en: {
      title: 'Complete Guide to the 23 DSH Plugin Categories',
      desc: 'How Awesome DSH Plugin organizes the DeepSeek Harness ecosystem into 23 categories — and how users and authors can navigate overlapping domains.',
      lead: 'From core UI upgrades and model gateways to Git code review, voice interfaces, and mobile bridges, here is how the catalog divides the DSH plugin landscape.',
      body: `<h2>Core daily-driver categories (where most users start)</h2>
<p>Eight high-activity categories account for the bulk of everyday DeepSeek Harness setups. Each has its own curated category guide and download-ranked listing on this site:</p>
<ul>
  <li><strong><a href="/ui/">UI Enhancements</a>:</strong> Layout tweaks, floating HUDs, composer shortcuts, message outlines, and split workspaces.</li>
  <li><strong><a href="/tools/">Tools &amp; Capabilities</a>:</strong> New callable agent tools — web search, scraping, SQL, spreadsheets, calculators, and local integrations.</li>
  <li><strong><a href="/session/">Sessions &amp; Messages</a>:</strong> Thread branching, rewind, export, cross-chat search, and context compaction.</li>
  <li><strong><a href="/workflow/">Workflow &amp; Automation</a>:</strong> Multi-step pipelines, scheduled runs, task ledgers, and hook-driven orchestration.</li>
  <li><strong><a href="/dev/">Development &amp; Runtime</a>:</strong> Compilers, test runners, container helpers, preview servers, and IDE-adjacent tooling.</li>
  <li><strong><a href="/model/">Models &amp; Providers</a>:</strong> Custom LLM endpoints, local model servers, routing, and fallback gateways.</li>
  <li><strong><a href="/memory/">Memory</a>:</strong> Persistent cross-session notes, knowledge graphs, and vector/SQLite recall.</li>
  <li><strong><a href="/theme/">Themes &amp; Appearance</a>:</strong> Pure visual skins, color palettes, typography, and readability presets.</li>
</ul>

<h2>Specialized &amp; domain-focused categories</h2>
<p>Beyond the core eight, fifteen focused categories keep specialized tooling easy to filter without cluttering general lists:</p>
<ul>
  <li><strong>Engineering &amp; OS interop:</strong> <em>Git &amp; Code Review</em>, <em>WSL &amp; Windows Interop</em>, <em>Security &amp; Permissions</em>, and <em>Usage &amp; Billing</em>.</li>
  <li><strong>Multimodal &amp; channels:</strong> <em>Browser &amp; Web</em>, <em>Vision &amp; Multimodal</em>, <em>Voice &amp; Audio</em>, <em>Docs &amp; Rendering</em>, <em>Notifications &amp; Integrations</em>, <em>Remote &amp; Mobile</em>, and <em>Identity &amp; Communication</em>.</li>
  <li><strong>Meta-ecosystem &amp; exploration:</strong> <em>Skills</em> (instruction bundles), <em>Plugin Markets &amp; Managers</em>, <em>AGI Architecture Exploration</em> (experimental multi-agent architectures), and <em>Just for Fun</em> (pets, games, ambient audio).</li>
</ul>

<h2>How authors should pick one primary category</h2>
<p>Every catalog YAML entry chooses one primary category. When a plugin spans two areas — for example, a Git review sidebar that adds both UI panels and Git tools — classify by the <strong>primary user intent</strong> ("why would someone search for this?"). A Git review assistant belongs in <code>git</code>; a general sidebar manager belongs in <code>ui</code>; a pure color palette belongs in <code>theme</code>. Clean primary categorization helps both human browsing and automated discovery inside DSH.</p>`,
    },
    zh: {
      title: 'DSH 生态 23 个插件分类全解析',
      desc: '一文看懂 Awesome DSH Plugin 如何将 DeepSeek Harness 生态划分为 8 大核心分类与 15 个垂直分类，帮用户快速找插件、帮作者选对分类。',
      lead: '从日常高频的 UI 改造、模型接入、记忆与工作流，到 Git 评审、语音多模态和手机远程控场，这里梳理了 DSH 插件生态的完整版图。',
      body: `<h2>八大核心高频分类（大多数用户的起点）</h2>
<p>生态中最活跃、装机量最高的插件主要集中在以下 8 个核心分类，每个分类页都配有独立的选型导览与下载量榜单：</p>
<ul>
  <li><strong><a href="/zh/ui/">UI 增强</a>：</strong> 侧边栏改造、输入框快捷栏、悬浮面板、消息目录与分屏工作区。</li>
  <li><strong><a href="/zh/tools/">工具与能力</a>：</strong> 为 Agent 扩展可调用工具，涵盖联网搜索、文档解析、数据库、表格与本地集成。</li>
  <li><strong><a href="/zh/session/">会话与消息</a>：</strong> 对话分支与回退、导出归档、跨会话检索与长上下文压缩。</li>
  <li><strong><a href="/zh/workflow/">工作流与自动化</a>：</strong> 定时任务、任务台账、多步骤编排与事件 Hook。</li>
  <li><strong><a href="/zh/dev/">开发与运行时</a>：</strong> 测试运行器、容器工具、LSP 诊断、本地预览与构建辅助。</li>
  <li><strong><a href="/zh/model/">模型与账号接入</a>：</strong> 自定义模型接口、本地推理后端、路由降级与网关接入。</li>
  <li><strong><a href="/zh/memory/">记忆</a>：</strong> 跨会话长期记忆、项目知识库与本地 SQLite / 向量检索。</li>
  <li><strong><a href="/zh/theme/">主题与外观</a>：</strong> 配色主题、代码高亮、排版与护眼外观定制。</li>
</ul>

<h2>十五个垂直与场景分类</h2>
<p>除了八大核心分类，其余 15 个细分类把特定场景的插件清晰隔离，既方便精准筛选，也不会稀释主列表：</p>
<ul>
  <li><strong>工程与系统互操作：</strong> <em>Git 与代码评审</em>、<em>WSL 与 Windows 互操作</em>、<em>安全与权限</em>、<em>用量与计费</em>。</li>
  <li><strong>多模态与外部通道：</strong> <em>浏览器与网页</em>、<em>视觉与多模态</em>、<em>语音与音频</em>、<em>文档与渲染</em>、<em>通知与集成</em>、<em>远程与移动端</em>、<em>身份与通信</em>。</li>
  <li><strong>元生态与探索类：</strong> <em>技能包（Skills）</em>、<em>插件市场与管理</em>、<em>AGI 架构探索</em>（多 Agent 实验架构）以及 <em>娱乐</em>（桌宠、小游戏、白噪音等）。</li>
</ul>

<h2>作者如何为插件选对主分类？</h2>
<p>每条 YAML 目录只能选一个主分类。当插件横跨两个领域时（例如同时带 UI 面板和 Git 命令的评审助手），请按<strong>用户最核心的搜索意图</strong>归类：专门做代码评审的放 <code>git</code>，通用侧边栏增强放 <code>ui</code>，纯换肤样式放 <code>theme</code>。分类越准确，在网站筛选和 DSH 内置发现页里越容易被对口用户找到。</p>`,
    },
  },
  {
    slug: 'curated-starter-stacks',
    updated: '2026-12-13',
    readMin: { en: '6 min read', zh: '约 5 分钟阅读' },
    tag: { en: 'Starter Stacks', zh: '搭配方案' },
    en: {
      title: 'Curated DSH Plugin Starter Stacks by Workflow',
      desc: 'How to assemble a lean, conflict-free DeepSeek Harness plugin setup for software engineering, research and writing, or remote automation.',
      lead: 'Installing twenty plugins on day one is the fastest way to get UI clutter and slow startups. Start with a focused 3-to-5 plugin stack built around your primary workflow.',
      body: `<h2>Why smaller plugin stacks outperform kitchen-sink profiles</h2>
<p>Every installed plugin adds startup work, prompt tokens (if it registers tools), and surface area when DSH ships a new release. Experienced users keep their primary profile lean — usually 3 to 6 purposeful plugins — and add a new one only when a concrete friction keeps recurring.</p>

<h2>Stack 1: Software Engineering &amp; Code Review</h2>
<p>For daily coding, debugging, and PR reviews, combine one marketplace manager, one session/history helper, one Git review helper, and one workspace memory store:</p>
<ul>
  <li><strong>Discovery &amp; updates:</strong> Install a plugin manager from <a href="/market/">Plugin Markets &amp; Managers</a> so updates, compatibility warnings, and profile backups stay one click away.</li>
  <li><strong>Conversation control:</strong> Add one rewind or session-search plugin from <a href="/session/">Sessions &amp; Messages</a> so failed refactors can be rolled back cleanly without polluting context.</li>
  <li><strong>Code verification:</strong> Pick a focused diff or test-runner helper from <a href="/dev/">Development &amp; Runtime</a> or <a href="/git/">Git &amp; Code Review</a> — avoid stacking two competing Git plugins at once.</li>
  <li><strong>Project memory:</strong> Add one workspace-scoped store from <a href="/memory/">Memory</a> to keep repo conventions and build commands across sessions.</li>
</ul>

<h2>Stack 2: Research, Reading &amp; Long-Form Writing</h2>
<p>When DeepSeek Harness is your research desk rather than a terminal, optimize for clean web extraction, readable typography, and exportable notes:</p>
<ul>
  <li><strong>Web &amp; docs retrieval:</strong> Pair one reliable search/reader tool from <a href="/tools/">Tools &amp; Capabilities</a> with a document renderer from <a href="/docs/">Docs &amp; Rendering</a>.</li>
  <li><strong>Visual comfort:</strong> Choose one balanced theme from <a href="/theme/">Themes &amp; Appearance</a> with clear heading hierarchy and dark-mode parity.</li>
  <li><strong>Output archiving:</strong> Add a session-to-Markdown exporter from <a href="/session/">Sessions &amp; Messages</a> so finished research summaries move straight into your notes folder.</li>
</ul>

<h2>Stack 3: Background Automation &amp; Remote Access</h2>
<p>If you run scheduled checks or message your DSH host from a phone or chat client:</p>
<ul>
  <li><strong>Orchestration:</strong> Pick a single task/workflow runner from <a href="/workflow/">Workflow &amp; Automation</a> with explicit logs and concurrency caps.</li>
  <li><strong>Alerting:</strong> Add one notification bridge from <a href="/notify/">Notifications &amp; Integrations</a> so you only hear from background jobs when action is required.</li>
  <li><strong>Hardening:</strong> Audit every installed plugin's capability card — especially any local HTTP route or credential access — before exposing remote channels.</li>
</ul>

<h2>Keep a clean upgrade rhythm</h2>
<p>Before installing a major DSH update or trying a brand-new plugin category, export your profile manifest as a backup, check whether your installed plugins support the target DSH version, and test changes one at a time. A small, well-understood stack stays fast and predictable month after month.</p>`,
    },
    zh: {
      title: '按场景搭配你的 DSH 插件：三套精简不冲突的起步方案',
      desc: '告别一口气装几十个插件带来的卡顿和界面打架，按「代码开发」「研究写作」「后台自动化」三种常见场景给出 3–5 个插件的精简搭配思路。',
      lead: '第一天就一口气装二三十个插件，最容易遇到启动变慢、界面按钮打架和上下文膨胀。按自己的核心场景，先搭一套 3–5 个插件的精简组合，体验会稳得多。',
      body: `<h2>为什么精简组合比「全家桶」更好用？</h2>
<p>每多装一个插件，就会多一份启动开销、多一批注入到上下文的工具定义，也会在 DSH 宿主升级时多一个潜在兼容点。老用户通常把主力 profile 控制在 3–6 个职责清晰的插件，只有遇到反复出现的真实痛点时才按需加装。</p>

<h2>方案一：日常写代码与代码评审</h2>
<p>面向工程开发，围绕「好更新、能回溯、能验证、记得住项目约定」四个维度各选一个主力插件即可：</p>
<ul>
  <li><strong>插件管理：</strong> 从 <a href="/zh/market/">插件市场与管理</a> 装一个主力管理器，把更新检测、兼容提醒和配置备份收在一处。</li>
  <li><strong>会话回退与检索：</strong> 从 <a href="/zh/session/">会话与消息</a> 挑一个支持消息回退或跨会话搜索的插件，改坏方案时可以干净撤回。</li>
  <li><strong>工程验证：</strong> 在 <a href="/zh/dev/">开发与运行时</a> 或 <a href="/zh/git/">Git 与代码评审</a> 中挑一个对口插件，注意不要同时装两套互相竞争的 Git 面板。</li>
  <li><strong>项目记忆：</strong> 从 <a href="/zh/memory/">记忆</a> 中选一个支持按工作区隔离的本地笔记库，长期记住仓库构建命令和代码规范。</li>
</ul>

<h2>方案二：资料调研、阅读与长文写作</h2>
<p>如果你把 DeepSeek Harness 当作研究与写作工作台，重点放在「信息获取准确、阅读舒适、成稿好导出」：</p>
<ul>
  <li><strong>检索与文档：</strong> 从 <a href="/zh/tools/">工具与能力</a> 选一个稳定的联网检索/网页提取工具，再按需配一个 <a href="/zh/docs/">文档与渲染</a> 插件。</li>
  <li><strong>阅读外观：</strong> 在 <a href="/zh/theme/">主题与外观</a> 中挑一款兼顾深浅色、正文行距舒适的纯样式主题。</li>
  <li><strong>归档导出：</strong> 配一个 <a href="/zh/session/">会话与消息</a> 导出工具，把调研结论一键沉淀为本地 Markdown 文档。</li>
</ul>

<h2>方案三：后台巡检、定时自动化与远程交互</h2>
<p>如果你需要让 Agent 在后台跑周期任务，或在手机/聊天软件里远程下发指令：</p>
<ul>
  <li><strong>流程编排：</strong> 从 <a href="/zh/workflow/">工作流与自动化</a> 中只选一套主力调度插件，确认具备执行日志与并发上限。</li>
  <li><strong>结果通知：</strong> 从 <a href="/zh/notify/">通知与集成</a> 接入一个推送通道，只在需要人工介入时发提醒。</li>
  <li><strong>安全自检：</strong> 开启远程通道前，逐个复核已装插件详情页的能力扫描与鉴权说明，确保不暴露无保护的本地接口。</li>
</ul>

<h2>保持稳健的维护节奏</h2>
<p>每次升级 DSH 大版本或尝鲜新分类前，先备份当前 profile 配置，一次只增删一个插件并观察效果。一套小而精、自己完全摸透的插件栈，用起来远比堆砌几十个半生不熟的插件省心。</p>`,
    },
  },
]
