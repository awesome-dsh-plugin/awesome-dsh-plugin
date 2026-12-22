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
</ol>

<h2>Live catalog security &amp; distribution snapshot</h2>
<p>Rather than relying on anecdotes, below is the live, build-time breakdown of install sources and statically detected capability surfaces across the entire audited Awesome DSH Plugin catalog:</p>
{{LIVE_ECOSYSTEM_STATS_TABLE}}`,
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
</ol>

<h2>目录实时分发与静态能力快照</h2>
<p>以下数据在每次构建站点时直接从全量收录插件与静态能力扫描缓存实时统计生成，方便直观了解当前 DSH 插件生态的分发结构与常见权限面：</p>
{{LIVE_ECOSYSTEM_STATS_TABLE}}`,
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
<p>Many plugins start out as GitHub-only experiments and later publish to npm once their API stabilizes. When that happens, our npm probe detects the verified <code>repository</code> backlink and updates the catalog's primary install command automatically. Switching an existing GitHub install over to the verified npm package gives you faster upgrades, reliable release-age protection, and clean rollback across versions.</p>

<h2>Live ecosystem distribution share</h2>
{{LIVE_ECOSYSTEM_STATS_TABLE}}`,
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
<p>很多社区插件早期只在 GitHub 迭代，稳定后才会发布到 npm。一旦作者完成 npm 发布并配置好 <code>repository</code> 反向指向，本站探测脚本会自动把首选安装命令升级为 npm。把旧的 GitHub 源切换为经过校验的 npm 包后，后续升级、国内加速和失败回滚都会稳得多。</p>

<h2>当前目录三种安装源实测占比</h2>
{{LIVE_ECOSYSTEM_STATS_TABLE}}`,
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
<p>Every catalog YAML entry chooses one primary category. When a plugin spans two areas — for example, a Git review sidebar that adds both UI panels and Git tools — classify by the <strong>primary user intent</strong> ("why would someone search for this?"). A Git review assistant belongs in <code>git</code>; a general sidebar manager belongs in <code>ui</code>; a pure color palette belongs in <code>theme</code>. Clean primary categorization helps both human browsing and automated discovery inside DSH.</p>

<h2>Live 23-category audited breakdown</h2>
<p>Below is the live distribution of all 23 categories in Awesome DSH Plugin, including total listed plugins, verified npm coverage, and the current top-starred representative entry in each category:</p>
{{LIVE_CATEGORY_BENCHMARK_TABLE}}`,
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
<p>每条 YAML 目录只能选一个主分类。当插件横跨两个领域时（例如同时带 UI 面板和 Git 命令的评审助手），请按<strong>用户最核心的搜索意图</strong>归类：专门做代码评审的放 <code>git</code>，通用侧边栏增强放 <code>ui</code>，纯换肤样式放 <code>theme</code>。分类越准确，在网站筛选和 DSH 内置发现页里越容易被对口用户找到。</p>

<h2>23 个分类实时收录数据一览</h2>
<p>下表在每次站点构建时根据真实目录数据自动生成，展示每个分类的当前收录数、npm 预构建覆盖率与代表插件：</p>
{{LIVE_CATEGORY_BENCHMARK_TABLE}}`,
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
<p>Before installing a major DSH update or trying a brand-new plugin category, export your profile manifest as a backup, check whether your installed plugins support the target DSH version, and test changes one at a time. A small, well-understood stack stays fast and predictable month after month.</p>

<h2>Launch &amp; share a starter stack in one click</h2>
<p>Every button below opens the interactive directory preloaded with audited, npm-verified plugins from the corresponding workflow so you can inspect capabilities, tweak selections, copy one combined install command, or share your custom stack URL:</p>
{{LIVE_STARTER_STACK_CTAS}}`,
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
<p>每次升级 DSH 大版本或尝鲜新分类前，先备份当前 profile 配置，一次只增删一个插件并观察效果。一套小而精、自己完全摸透的插件栈，用起来远比堆砌几十个半生不熟的插件省心。</p>

<h2>一键打开并分享起步装机单</h2>
<p>点击下方任意场景入口，会在目录页中自动预填对应方向的高活跃 npm 实测插件组合——你可以自由增删插件、直接复制合并安装命令，或复制专属 URL 分享给同事与朋友：</p>
{{LIVE_STARTER_STACK_CTAS}}`,
    },
  },
  {
    slug: 'best-dsh-plugins-2026',
    updated: '2026-12-13',
    readMin: { en: '7 min read', zh: '约 6 分钟阅读' },
    tag: { en: '2026 Benchmark', zh: '2026 实测榜' },
    en: {
      title: 'Best DeepSeek Harness (DSH) Plugins in 2026: Audited by Downloads, Stars & Install Source',
      desc: 'An independent, data-backed 2026 benchmark of the top DeepSeek Harness (dsh) plugins across UI, tools, sessions, memory, workflow, dev, models, and themes — generated live from audited catalog telemetry.',
      lead: 'With more than 15,000 community entries in the DeepSeek Harness ecosystem, subjective "top 10" blog posts go stale in weeks. This 2026 reference ranks leading plugins across the 8 core workflows directly from audited install-source verification, 30-day npm downloads, and GitHub stars.',
      body: `<h2>Methodology: how this 2026 benchmark is built</h2>
<p>Every table on this page is generated automatically during site builds from the open Awesome DSH Plugin dataset — no paid placements, no brand self-submissions, and no manual favoritism. To qualify for the workflow benchmark table below, a plugin must:</p>
<ol>
  <li><strong>Be actively listed and reachable:</strong> Dead repositories and removed subpaths are periodically audited and removed via our public decay-review process.</li>
  <li><strong>Pass distribution verification:</strong> Entries with a verified npm package whose <code>repository</code> field matches GitHub are prioritized alongside high-star community projects.</li>
  <li><strong>Expose transparent audit metadata:</strong> Clicking any plugin opens its first-party audit panel showing install source, static capability surface, and latest scanned date.</li>
</ol>

<h2>Top audited DeepSeek Harness plugins across 8 core workflows (2026)</h2>
<p>Each row shows the highest-signal entries in its flagship category ranked by measured 30-day npm downloads and GitHub stars, together with its primary distribution channel:</p>
{{LIVE_TOP_PLUGINS_2026_TABLE}}

<h2>One-click shareable 2026 starter stacks</h2>
<p>Want to test or share a curated combination immediately? Open any starter stack below to generate a one-line CLI install command and a shareable URL (stored strictly in the query string, zero cookies or browser storage):</p>
{{LIVE_STARTER_STACK_CTAS}}

<h2>Ecosystem health &amp; distribution baseline (2026)</h2>
<p>Understanding how plugins are distributed across npm, prebuilt GitHub Release tarballs, and GitHub source helps explain why verified npm packages dominate everyday reliability:</p>
{{LIVE_ECOSYSTEM_STATS_TABLE}}

<h2>How to choose between two high-ranking plugins</h2>
<ul>
  <li><strong>Check DSH version compatibility first:</strong> On DSH <code>0.2.3+</code> and <code>0.3.0</code>, prefer plugins that either declare <code>engines.dsh</code> cleanly or implement host HTTP route admission (see our <a href="/guides/dsh-route-admission-and-023-migration/">DSH 0.2.3 &amp; 0.3.0 route admission guide</a>).</li>
  <li><strong>Compare capability footprints:</strong> If two UI or session plugins solve the same need, favor the one with a narrower static capability set and a verified npm package.</li>
  <li><strong>Avoid overlapping slots:</strong> Pair one plugin per workflow role rather than stacking three sidebar or memory plugins in the same profile.</li>
</ul>`,
    },
    zh: {
      title: '2026 年 DeepSeek Harness（DSH）高活跃插件实测榜：按下载量、Star 与安装源拆解',
      desc: '不靠主观种草——基于 Awesome DSH Plugin 15,500+ 条收录数据、近 30 天 npm 下载量、GitHub Star 与安装源校验实时生成的 2026 八大核心赛道高活跃插件参考榜。',
      lead: 'DeepSeek Harness 生态已突破 15,500 款社区插件，纯主观的「十大推荐」往往几周就会过时。本页直接基于目录构建时的实测下载量、GitHub Star 与分发方式校验，自动生成 2026 八大高频场景的客观参考榜。',
      body: `<h2>数据口径与评选原则</h2>
<p>本页全部排行榜均在构建站点时直接由公开目录数据自动生成——<strong>无商业赞助插队、无品牌自吹、无人工偏心</strong>。进入下表的主力条目统一依据以下客观维度排序与呈现：</p>
<ol>
  <li><strong>条目实时存活：</strong> 长期 404 或废弃失效的仓库会通过公开衰减巡检定期核验清理。</li>
  <li><strong>分发渠道透明：</strong> 优先标明是否具备通过 <code>repository</code> 反向核验的 npm 预构建包，以及 Release 压缩包或 GitHub 源码来源。</li>
  <li><strong>静态能力可查：</strong> 点击任意插件名称均可进入详情页查看目录核验卡、静态能力扫描标签与最近扫描日期。</li>
</ol>

<h2>2026 八大核心场景高活跃插件实测表</h2>
<p>以下按八大旗舰分类列出当前下载量与社区关注度领先的代表插件，方便按需对比选型：</p>
{{LIVE_TOP_PLUGINS_2026_TABLE}}

<h2>一键打开并分享 2026 装机组合</h2>
<p>想直接试装或把精简组合发给团队同事？点击下方按钮即可在目录页预加载对应的实测装机单，生成合并安装命令与纯网址参数分享链接：</p>
{{LIVE_STARTER_STACK_CTAS}}

<h2>2026 全生态分发方式与安全能力基线</h2>
<p>结合全库统计，可以直观看到为什么日常主力环境优先选择通过校验的 npm 预构建包：</p>
{{LIVE_ECOSYSTEM_STATS_TABLE}}

<h2>同类高分插件二选一建议</h2>
<ul>
  <li><strong>先看 DSH 0.2.3 / 0.3.0 兼容与路由准入：</strong> 若插件注册了本地 HTTP 路由，优先选择已接入宿主 <code>connection.requestRejection</code> / <code>admit</code> 或声明 <code>engines.dsh &gt;=0.2.3</code> 的版本（详见 <a href="/zh/guides/dsh-route-admission-and-023-migration/">DSH 0.2.3 / 0.3.0 路由准入迁移指南</a>）。</li>
  <li><strong>对比静态权限面：</strong> 功能相近时，优先选权限面更收敛、且带已校验 npm 包的条目。</li>
  <li><strong>同类不堆叠：</strong> 每个高频角色保留 1 款主力插件即可，避免多个侧边栏或记忆插件互相冲突。</li>
</ul>`,
    },
  },
  {
    slug: 'dsh-route-admission-and-023-migration',
    updated: '2026-12-13',
    readMin: { en: '6 min read', zh: '约 6 分钟阅读' },
    tag: { en: 'Security & Migration', zh: '安全与版本迁移' },
    en: {
      title: 'DSH 0.2.3 & 0.3.0 HTTP Route Admission Guide: Securing Plugin Web Routes',
      desc: 'Why legacy webServer.register() routes are reachable from any open browser tab on DSH <=0.2.2, how to migrate with connection.requestRejection, connection.admit, or engines.dsh >=0.2.3 + auth: "required", and how catalog disclosure rules work.',
      lead: 'If your DeepSeek Harness plugin exposes custom HTTP endpoints via ctx.webServer.register(), DSH 0.2.3 and 0.3.0 introduce host-level route admission. Here is the exact technical matrix for migrating safely and clearing HTTP route risk notices.',
      body: `<h2>Why unprotected plugin HTTP routes are a real browser risk</h2>
<p>DeepSeek Harness hosts its local web server on loopback (typically <code>127.0.0.1</code>). When a plugin registers a custom HTTP endpoint with <code>ctx.webServer.register(...)</code> without verifying DSH host connection admission, <strong>any website open in the user's browser</strong> can issue cross-origin or simple requests to that localhost endpoint — potentially reading plugin state or triggering side effects.</p>
<p>A subtle version trap catches many plugin authors: adding <code>auth: "required"</code> to a route object <strong>only enforces admission on DSH 0.2.3+</strong>. Older DSH <code>0.2.2</code> runtimes ignore the <code>WebRoute.auth</code> field entirely. If your <code>package.json</code> still permits <code>&lt;0.2.3</code> (or omits <code>engines.dsh</code>), users on DSH 0.2.2 remain unprotected unless your handler calls the host connection gate directly.</p>

<h2>Four compliant admission patterns compared</h2>
<div class="data-table-wrap">
<table>
  <thead>
    <tr><th>Pattern</th><th>Protects DSH &le;0.2.2?</th><th>Protects DSH 0.2.3 / 0.3.0?</th><th>Catalog disclosure needed?</th><th>Best for</th></tr>
  </thead>
  <tbody>
    <tr><td><code>connection.requestRejection(req)</code></td><td>Yes (fail-closed when missing)</td><td>Yes</td><td>No</td><td>Plugins supporting both 0.2.2 and 0.2.3+/0.3.0</td></tr>
    <tr><td><code>connection.admit(req)</code></td><td>Yes (fail-closed when missing)</td><td>Yes</td><td>No</td><td>Handlers that also inspect the admitted peer</td></tr>
    <tr><td><code>ctx.connection.fetch.register(...)</code></td><td>Yes</td><td>Yes</td><td>No</td><td>Plugin RPC/fetch endpoints used only by DSH client UI</td></tr>
    <tr><td><code>auth: "required"</code> + <code>engines.dsh: "&gt;=0.2.3"</code></td><td>N/A (0.2.2 blocked by engine range)</td><td>Yes</td><td>No</td><td>New plugins targeting DSH 0.2.3+ / 0.3.0+ only</td></tr>
    <tr><td>Custom <code>Host</code>/<code>Origin</code> check only (no DSH admission)</td><td>Partial (bypassable)</td><td>No host auth</td><td><strong>Yes</strong></td><td>Not sufficient to waive disclosure</td></tr>
  </tbody>
</table>
</div>

<h2>Recommended fail-closed pattern (works across 0.2.x &amp; 0.3.x)</h2>
<pre><code>// Inside your webServer.register() handler:
const conn = ctx.connection
if (!conn || typeof conn.requestRejection !== 'function') {
  res.writeHead(403)
  res.end('Forbidden')
  return
}
const rejection = conn.requestRejection(req)
if (rejection) {
  res.writeHead(rejection)
  res.end('Forbidden')
  return
}</code></pre>
<p>Notice two details: first, always <strong>fail closed</strong> if <code>connection</code> is missing or lacks <code>requestRejection</code>; second, if your plugin publishes to <strong>npm</strong>, make sure you publish the updated version to <code>latest</code> before opening a catalog PR to remove the HTTP route disclosure — catalog reviews always audit the actual install source (<code>npm &gt; tarball &gt; GitHub</code>).</p>

<h2>Checklist for removing the catalog HTTP route disclosure</h2>
<ol>
  <li>Implement one of the four compliant patterns above in every registered HTTP route (including aliased <code>server.register</code> calls).</li>
  <li>If relying on native <code>auth: "required"</code> without calling <code>requestRejection</code>, narrow <code>engines.dsh</code> (or <code>dsh.engines.dsh</code>) to <code>&gt;=0.2.3</code> (e.g. <code>&gt;=0.2.3</code> or <code>&gt;=0.3.0-rc.1</code>).</li>
  <li>Publish the patched artifact to your primary install channel (npm <code>latest</code> or versioned Release tarball).</li>
  <li>Open a PR updating your <code>data/plugins/&lt;owner&gt;__&lt;repo&gt;.yml</code> to remove the disclosure sentence — maintainers verify the published artifact directly before merging.</li>
</ol>`,
    },
    zh: {
      title: 'DSH 0.2.3 / 0.3.0 路由准入与安全迁移指南：插件 HTTP 路由鉴权实务',
      desc: '详解为什么 DSH <=0.2.2 下未鉴权的 webServer.register() 路由可被浏览器任意网页调用，对比 4 种合规迁移写法（requestRejection / admit / fetch.register / engines.dsh >=0.2.3），以及如何通过目录复核移除风险提示。',
      lead: '如果你的 DeepSeek Harness 插件通过 ctx.webServer.register() 注册了本地 HTTP 接口，DSH 0.2.3 与 0.3.0 已引入原生宿主路由准入机制。本文对照目录审核口径，给出一次改到位的迁移方案与避坑清单。',
      body: `<h2>为什么未做宿主准入的本地 HTTP 路由存在风险？</h2>
<p>DeepSeek Harness 的本地 Web 服务监听在本机回环地址（通常为 <code>127.0.0.1</code>）。如果插件通过 <code>ctx.webServer.register(...)</code> 注册了自定义接口，却没有接入 DSH 宿主准入校验，<strong>用户在浏览器里打开的任意第三方网页</strong>都可能直接向该本机地址发起请求，进而读取插件数据或触发写操作。</p>
<p>很多作者容易踩一个版本陷阱：只在路由配置里加上 <code>auth: "required"</code>，<strong>但 <code>package.json</code> 里的 <code>engines.dsh</code> 仍允许 <code>&lt;0.2.3</code>（或未声明）</strong>。由于 DSH <code>0.2.2</code> 会直接忽略 <code>WebRoute.auth</code> 字段，旧版宿主用户依然处于无鉴权暴露状态，因此目录审核仍会要求保留风险披露。</p>

<h2>四种合规路由准入方案对比</h2>
<div class="data-table-wrap">
<table>
  <thead>
    <tr><th>实现方式</th><th>保护 DSH &le;0.2.2？</th><th>保护 DSH 0.2.3 / 0.3.0？</th><th>是否需要目录风险披露？</th><th>适用场景</th></tr>
  </thead>
  <tbody>
    <tr><td><code>connection.requestRejection(req)</code></td><td>是（缺失时默认拒绝）</td><td>是</td><td>否</td><td>需同时兼容 0.2.2 与 0.2.3+/0.3.0 的插件</td></tr>
    <tr><td><code>connection.admit(req)</code></td><td>是（缺失时默认拒绝）</td><td>是</td><td>否</td><td>校验同时还需读取当前连接 Peer 信息</td></tr>
    <tr><td><code>ctx.connection.fetch.register(...)</code></td><td>是</td><td>是</td><td>否</td><td>仅给插件自身前端 UI 调用的内部接口</td></tr>
    <tr><td><code>auth: "required"</code> + <code>engines.dsh: "&gt;=0.2.3"</code></td><td>不适用（已阻断 0.2.2 安装）</td><td>是</td><td>否</td><td>仅面向 DSH 0.2.3+ / 0.3.0+ 的新插件</td></tr>
    <tr><td>仅手写 <code>Host</code>/<code>Origin</code> 或自建 token</td><td>部分可绕过</td><td>未接宿主鉴权</td><td><strong>是</strong></td><td>不足以豁免目录风险提示</td></tr>
  </tbody>
</table>
</div>

<h2>推荐的默认拒绝（Fail-Closed）写法</h2>
<pre><code>// 在 webServer.register() 路由入口统一拦截：
const conn = ctx.connection
if (!conn || typeof conn.requestRejection !== 'function') {
  res.writeHead(403)
  res.end('Forbidden')
  return
}
const rejection = conn.requestRejection(req)
if (rejection) {
  res.writeHead(rejection)
  res.end('Forbidden')
  return
}</code></pre>
<p>注意两个实操关键点：第一，当 <code>connection</code> 不可用时必须<strong>默认拒绝（403）</strong>而不是放行；第二，如果你的插件已发布到 <strong>npm</strong>，请务必先将修复版本发到 npm <code>latest</code> 再提 PR 移除披露——目录审核一律以用户真实安装源（<code>npm &gt; tarball &gt; GitHub</code>）里的可执行代码为准。</p>

<h2>申请移除目录 HTTP 路由风险提示的四步自查</h2>
<ol>
  <li>确认每一条 HTTP 路由（含通过别名变量调用的 <code>server.register</code>）均已落入上述四种合规方案之一。</li>
  <li>若采用原生 <code>auth: "required"</code> 且不调用 <code>requestRejection</code>，请将 <code>engines.dsh</code>（或 <code>dsh.engines.dsh</code>）收窄至 <code>&gt;=0.2.3</code>（例如 <code>&gt;=0.3.0-rc.1</code>）。</li>
  <li>将修复后的版本同步发布到实际安装源（npm <code>latest</code> 或新的 Release 压缩包）。</li>
  <li>提交 PR 修改 <code>data/plugins/&lt;owner&gt;__&lt;repo&gt;.yml</code> 删除末尾披露句，维护者复核实际安装源无误后即可合入。</li>
</ol>`,
    },
  },
]

export const GUIDE_FAQS = {
  'how-to-choose-dsh-plugins': {
    en: [
      { q: 'How do I tell if a DeepSeek Harness plugin is actively maintained?', a: 'Check three signals on its detail page: whether it links to a verified npm package with recent versions, whether 30-day npm downloads and GitHub stars show organic adoption, and when its repository was last updated on GitHub.' },
      { q: 'Does a capability tag like "shell" or "network" mean a plugin is unsafe?', a: 'No. Developer tools, test runners, and web-search plugins legitimately need shell or network access. The static capability card simply tells you which code surfaces to inspect first before trusting the author.' },
      { q: 'How many plugins should I install in my main DSH profile?', a: 'Most experienced users keep their primary profile lean at 3 to 6 purposeful plugins so startup stays fast, UI slots do not collide, and prompt tool schemas do not bloat token usage.' },
    ],
    zh: [
      { q: '怎么判断一个 DeepSeek Harness 插件是否还在活跃维护？', a: '可以在插件详情页同时看三个信号：是否关联了带版本号的已校验 npm 包、近 30 天 npm 下载量与 GitHub Star 是否稳定，以及 GitHub 仓库最近的提交与发版时间。' },
      { q: '详情页显示「执行命令」或「联网访问」是不是说明插件不安全？', a: '不是。构建测试工具或联网搜索插件本身就需要命令执行或网络能力。静态能力标签的作用是帮你一眼看出重点审查面，而不是给插件定罪。' },
      { q: '主力 DSH profile 装多少个插件比较合适？', a: '建议控制在 3–6 个职责清晰的主力插件，既能避免侧边栏/输入框槽位打架，也能防止过多工具定义挤占模型上下文。' },
    ],
  },
  'how-to-publish-dsh-plugin': {
    en: [
      { q: 'What is the minimum requirement to get listed in Awesome DSH Plugin?', a: 'A public GitHub repository at least 1 day old containing a valid package.json with a dsh.bundle field, plus a single YAML file under data/plugins/<owner>__<repo>.yml submitted via pull request.' },
      { q: 'Why did my npm package not link automatically to my catalog entry?', a: 'The automated npm probe only links packages whose package.json repository field points back to the exact GitHub repository URL (and directory, for monorepos). Add the matching repository field and publish a patch release.' },
      { q: 'Should I edit README.md or README.zh.md in my submission PR?', a: 'No. Only add or edit your YAML file under data/plugins/. Both READMEs and the website regenerate automatically on main after merge.' },
    ],
    zh: [
      { q: '向 Awesome DSH Plugin 投稿的最低门槛是什么？', a: '公开 GitHub 仓库创建满 1 天、package.json 声明有效的 dsh.bundle 字段，并通过 PR 在 data/plugins/<owner>__<repo>.yml 新增单条目 YAML 文件即可。' },
      { q: '为什么我已经发了 npm 包，目录页显示的还是 GitHub 安装命令？', a: '目录的 npm 探测脚本只会自动关联 package.json 中 repository 字段精确反向指向该 GitHub 仓库（子包需同时填写 directory）的包。补齐 repository 并发布新 patch 版本即可自动关联。' },
      { q: '提交 PR 时需要我自己修改 README.md 和 README.zh.md 吗？', a: '不需要。PR 中只保留 data/plugins/ 下的 YAML 改动即可，中英文 README 与网站会在合入 main 后自动生成。' },
    ],
  },
  'dsh-plugin-security-model': {
    en: [
      { q: 'Are DeepSeek Harness plugins sandboxed from my local filesystem?', a: 'No. DSH plugins run as Node.js modules inside the host runtime with your local OS user permissions. Tool-approval prompts govern when the LLM invokes a tool, not what the plugin process itself can access.' },
      { q: 'What does "No capabilities detected" on a plugin audit card mean?', a: 'It means static AST/regex analysis found no filesystem, shell, network, or credential patterns in the scanned package. Because obfuscated code or transitive dependencies can evade static checks, it is never a formal security guarantee.' },
      { q: 'How should I test an unfamiliar community plugin safely?', a: 'Test it in a separate DSH profile without work secrets, pin a specific npm version or 40-character GitHub commit SHA, and review its static capability card and HTTP route disclosures first.' },
    ],
    zh: [
      { q: 'DeepSeek Harness 插件是在沙盒里运行的吗？', a: '不是。DSH 插件以 Node.js 模块形式运行在宿主进程中，拥有与你当前系统用户相同的权限；对话里的工具审批弹窗管的是模型调用时机，并不能把插件进程隔离在沙盒内。' },
      { q: '审计卡显示「未扫描到能力模式」是否代表绝对安全？', a: '不代表。静态扫描只分析可识别的源码特征，无法覆盖混淆代码或深层间接依赖，因此「未扫描到」仅作参考，不构成安全背书。' },
      { q: '测试陌生社区插件最稳妥的做法是什么？', a: '单独开一个不含生产密钥和重要项目的测试 profile，优先选择固定版本号的 npm 包或锁定 40 位 commit SHA 的 GitHub 地址，并先阅读详情页能力扫描与路由披露。' },
    ],
  },
  'npm-vs-github-tarball-plugins': {
    en: [
      { q: 'Which DSH install source is fastest and most reliable?', a: 'Verified npm packages are the fastest and most reliable option because they ship prebuilt JavaScript over npm/npmmirror CDNs, rarely trigger pnpm allowBuilds prompts, and support exact semver pinning and rollback.' },
      { q: 'Why does installing from github:owner/repo stop with ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED?', a: 'pnpm blocks lifecycle prepare/build scripts for Git dependencies by default. DSH prints the exact package key to add under allowBuilds in your profile pnpm-workspace.yaml if you trust the repository and want to build it locally.' },
      { q: 'What is the risk of a /releases/latest/download/ tarball URL with a version number in the filename?', a: 'As soon as the author publishes a newer GitHub Release, /releases/latest/download/ resolves to the new release tag where the old versioned filename returns 404. Use either a version-pinned release tag URL or a stable unversioned asset name.' },
    ],
    zh: [
      { q: '三种安装方式里哪种最快、最不容易报错？', a: '已校验的 npm 预构建包最稳也最快：只下载构建好的精简文件、支持国内镜像加速、几乎不触发 allowBuilds 拦截，且支持精确版本锁定与回滚。' },
      { q: '用 github:owner/repo 安装时为什么会报 ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED？', a: '因为 pnpm 默认拦截 Git 依赖的 prepare/编译期脚本。如果你信任该仓库，按 DSH 提示把对应包名加入该 profile 的 pnpm-workspace.yaml 的 allowBuilds 后重试即可。' },
      { q: 'tarball 写成 /releases/latest/download/xxx-1.0.0.tgz 有什么坑？', a: '一旦作者发了新版 Release，latest 会指向新版本标签，带旧版本号的文件名就会立刻 404。应改为固定 tag 路径，或使用不带版本号的稳定资产文件名。' },
    ],
  },
  'building-dsh-skills-and-tools': {
    en: [
      { q: 'When should I build a DSH Skill instead of a Tool plugin?', a: 'Build a Skill when the value is reusable domain instructions, review checklists, or prompt workflows that rely on DSH built-in tools. Build a Tool plugin when the model needs deterministic code execution, external API calls, or structured local I/O.' },
      { q: 'How many tools should one DSH plugin register?', a: 'Keep tool surfaces focused and minimal with crisp parameter schemas and explicit error messages. Registering dozens of overlapping tools inflates every prompt and lowers tool-selection accuracy.' },
      { q: 'Does a pure Skill entry still need dsh.bundle in package.json?', a: 'Yes. Every entry listed in Awesome DSH Plugin — including category: skill — must declare a valid dsh.bundle manifest so DSH can install and mount it cleanly.' },
    ],
    zh: [
      { q: '什么时候该做 Skill，什么时候该做 Tool 插件？', a: '如果核心价值是可复用的工作流指令、评审清单或领域提示词，且依赖 DSH 自带工具就能完成，优先做 Skill；如果需要确定性脚本计算、外部 API 调用或结构化本地读写，再封装成 Tool 插件。' },
      { q: '一个插件注册多少个 Tool 比较合适？', a: '尽量职责聚焦、参数定义清晰、报错明确。一次注册几十个功能重叠的工具会挤占模型上下文并显著拉低选工具准确率。' },
      { q: '纯 Skill 条目提交到目录时还需要 dsh.bundle 吗？', a: '需要。包括 skill 分类在内的所有收录条目都必须在 package.json 中声明有效的 dsh.bundle，确保用户可以直接通过 dsh plugin add 正常安装挂载。' },
    ],
  },
  'dsh-plugin-monorepo-and-subpaths': {
    en: [
      { q: 'How are subpath plugins named in data/plugins/ YAML files?', a: 'A subpath URL like https://github.com/owner/repo/tree/main/packages/foo maps to filename data/plugins/owner__repo--packages-foo.yml, with slashes in the subpath converted to hyphens.' },
      { q: 'How do I link an npm package to a monorepo subpath entry?', a: 'Set repository.url to the GitHub repository URL and repository.directory to the exact relative subpath (for example packages/foo) in that subpackage package.json.' },
      { q: 'What happens if I move a plugin directory inside my monorepo later?', a: 'Open a PR renaming the YAML file and updating url/name to the new subpath. Maintainers will pin your original added date in data/added-dates.json so your listing history stays intact.' },
    ],
    zh: [
      { q: 'Monorepo 子目录插件在 data/plugins/ 里怎么命名？', a: '形如 https://github.com/owner/repo/tree/main/packages/foo 的子目录条目对应文件名 data/plugins/owner__repo--packages-foo.yml（子路径里的斜杠替换为连字符）。' },
      { q: 'Monorepo 子包发布到 npm 后怎样让目录自动识别关联？', a: '在子包的 package.json 中同时填写 repository.url（指向仓库地址）与 repository.directory（填写精确相对子路径，如 packages/foo），探测脚本就会自动反向匹配。' },
      { q: '以后在仓库里重构移动了插件子目录怎么办？', a: '提一个重命名 YAML 并更新 url/name 的 PR 即可，维护者会在 data/added-dates.json 帮你钉回原收录日期，不会丢失历史记录。' },
    ],
  },
  'dsh-ecosystem-categories-explained': {
    en: [
      { q: 'How many categories does Awesome DSH Plugin maintain?', a: 'The catalog maintains 23 primary categories: 8 high-volume flagship categories (UI, Tools, Session, Workflow, Dev, Model, Memory, Theme) plus 15 specialized domain categories.' },
      { q: 'Can one plugin belong to multiple categories?', a: 'Each YAML entry has one primary category to keep navigation clean. Choose the category that matches the primary user intent rather than secondary features.' },
      { q: 'Why do only 8 flagship category pages appear in the search engine sitemap?', a: 'Focusing search indexing on the 8 editorial flagship categories and high-signal plugin pages prevents thin-page dilution while keeping all 23 categories live and browsable inside the directory.' },
    ],
    zh: [
      { q: 'Awesome DSH Plugin 一共维护了多少个插件分类？', a: '共 23 个主分类，其中包含 8 个高频旗舰分类（UI、工具、会话、工作流、开发、模型、记忆、主题）以及 15 个垂直场景分类。' },
      { q: '一个插件可以同时挂多个分类吗？', a: '每条 YAML 只对应一个主分类，请按用户搜索该插件时最核心的使用意图归类，避免分类页互相稀释。' },
      { q: '为什么 23 个分类里只有 8 个旗舰分类进入搜索引擎 sitemap？', a: '将索引权重集中在配有一手选型导览的 8 大旗舰分类和高活跃插件页，可以避免大量薄页稀释整站权重；其余 15 个垂直分类在站内和目录筛选中依然完全可用。' },
    ],
  },
  'curated-starter-stacks': {
    en: [
      { q: 'How do shareable DSH Stack links work?', a: 'When you click "+ Stack" on plugins in the directory, their slugs are encoded purely into the URL query string (?stack=...). Copying the link lets anyone open the exact same curated set and copy a combined one-line install command — with zero login, cookies, or browser storage.' },
      { q: 'Can I install multiple plugins from a starter stack in one command?', a: 'Yes. The Stack bar automatically chains each selected plugin using its verified primary install command (npm first, then tarball, then GitHub) so you can paste and run it directly.' },
      { q: 'How do I avoid UI conflicts when combining starter plugins?', a: 'Stick to one plugin per role (one sidebar enhancer, one theme, one workflow runner) and test additions one at a time in your profile.' },
    ],
    zh: [
      { q: '可分享 DSH 装机单链接是怎么实现的？', a: '在目录页点击卡片上的「+ 装机单」后，所选插件会纯前端编码进网址参数（?stack=...），不写任何 Cookie 或本地存储。别人打开链接即可看到同一套插件组合并一键复制合并安装命令。' },
      { q: '装机单支持一条命令连续安装多个插件吗？', a: '支持。装机单栏会自动按每个插件经过校验的首选安装源（npm 优先，其次 Release 压缩包，最后 GitHub）拼接成一行可直接复制执行的安装命令。' },
      { q: '搭配起步组合时怎么避免界面或功能冲突？', a: '每个职责只留一个主力插件（例如一套主题、一套侧边栏增强、一套工作流编排），每次新增后刷新界面确认无槽位遮挡即可。' },
    ],
  },
  'best-dsh-plugins-2026': {
    en: [
      { q: 'How often is the 2026 DeepSeek Harness plugin benchmark updated?', a: 'It regenerates automatically on every catalog build using live npm 30-day download counts, GitHub stars, and active decay-verified entries.' },
      { q: 'Are any plugins in this 2026 list sponsored or paid placements?', a: 'No. Awesome DSH Plugin is strictly neutral: rankings are computed deterministically from public telemetry and verification checks.' },
      { q: 'Why do some popular GitHub plugins show no 30-day download count?', a: '30-day download counts are measured from npm and npmmirror for packages with a verified repository backlink. Plugins distributed only via GitHub source or Release tarballs are ranked by GitHub stars instead.' },
    ],
    zh: [
      { q: '这份 2026 DSH 插件实测榜多久更新一次？', a: '每次站点构建都会直接从最新目录、npm 近 30 天下载量与 GitHub Star 探测数据自动重算生成，永不过时。' },
      { q: '榜单里有没有赞助推广或付费排位？', a: '完全没有。本站保持绝对中立，所有排序均按公开下载量、Star 数与分发校验结果确定性生成。' },
      { q: '为什么有些高 Star 插件没有显示 30 天下载量？', a: '30 天下载量统计来源于通过 repository 反向校验的 npm / npmmirror 包；仅通过 GitHub 源码或 Release 压缩包分发的插件无 npm 下载口径，因此按 GitHub Star 衡量。' },
    ],
  },
  'dsh-route-admission-and-023-migration': {
    en: [
      { q: 'Why is auth: "required" alone not enough if engines.dsh includes 0.2.2?', a: 'DSH 0.2.2 ignores the WebRoute.auth property when serving plugin routes. Either call connection.requestRejection(req) / connection.admit(req) in your handler, or narrow engines.dsh to >=0.2.3 so 0.2.2 hosts cannot install it.' },
      { q: 'Does checking Host and Origin headers manually replace DSH host admission?', a: 'No. Hand-rolled Origin/Host checks do not validate the DSH host session token or peer admission fence, so the catalog still requires an HTTP route risk disclosure.' },
      { q: 'My GitHub main branch is fixed, why was my PR to remove the disclosure still held?', a: 'If your plugin is linked to an npm package, DSH installs from npm latest rather than GitHub main. Publish the fixed version to npm latest first so users actually receive the patched code.' },
    ],
    zh: [
      { q: '我已经写了 auth: "required"，为什么 engines.dsh 包含 0.2.2 时还不能去掉风险披露？', a: '因为 DSH 0.2.2 会直接忽略 WebRoute.auth 配置。要么在路由入口显式调用 connection.requestRejection(req) / admit(req)，要么把 engines.dsh 收窄到 >=0.2.3 阻断 0.2.2 安装。' },
      { q: '我自己校验了 Host / Origin 请求头，能替代 DSH 宿主准入吗？', a: '不能。手写 Host/Origin 检查并未校验 DSH 宿主会话令牌与连接准入栅栏，因此目录审核仍会要求保留路由风险披露。' },
      { q: '我已经在 GitHub main 修好了，为什么申请去掉披露的 PR 还是被挂起？', a: '如果条目已关联 npm 包，用户实际安装的是 npm latest 而非 GitHub main。请先把修复版发布到 npm latest，审核确认压缩包内代码已更新即可合入。' },
    ],
  },
}
