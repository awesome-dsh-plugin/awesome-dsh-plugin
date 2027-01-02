# Contributing / 贡献指南

Thanks for helping grow the list! / 感谢参与！

## Adding a plugin / 收录插件

> **The READMEs are generated — don't edit them by hand.** The list lives in `data/plugins/`, one YAML file per plugin. / **两个 README 由脚本生成，请勿手工编辑。** 列表数据在 `data/plugins/`，一个插件一个 YAML 文件。

Open a PR that adds **one file**, named after your repo — `data/plugins/<owner>__<repo>.yml`:

```yaml
url: https://github.com/owner/repo
name: owner/repo
category: ui
description:
  en: One-line description ending with a period.
  zh: 一句话描述，以句号结尾。
```

What each field is / 每个字段是什么：

- `url` — the repository's own address, exactly as GitHub shows it. Monorepos point at the subdirectory: `https://github.com/owner/repo/tree/main/packages/my-plugin`. / 仓库地址，与 GitHub 上显示的一致。monorepo 指到子目录。
- `name` — the link text. Use `owner/repo`; for a monorepo subpackage use `owner/repo#subname`, where `subname` is the last segment of the subdirectory path. / 列表里显示的链接文字。写 `owner/repo`；monorepo 子包写 `owner/repo#subname`，`subname` 取子目录路径的最后一段。
- `category` — one of the values listed below. / 下方列出的取值之一。
- `description.en` — required, one line, ends with a period, states what the plugin does. / 必填，单行，以句号结尾，说明它做什么。
- `description.zh` — optional; a maintainer will add it if you leave it out. / 可选，不写维护者会补。

Two optional fields, when they apply / 两个可选字段（适用时）：

- `icon: https://raw.githubusercontent.com/owner/repo/main/assets/icon-180.png` — a GitHub-hosted raster image used as the storefront tile (png/jpg/jpeg/webp; vectors are not accepted). Without it the card falls back to the owner's avatar. / GitHub 图床上的位图，用作市场卡片图标（png/jpg/jpeg/webp，不收矢量图）。不写则回退到作者头像。
- `tarball: https://github.com/owner/repo/releases/download/v1.0.0/my-plugin-1.0.0.tgz` — a prebuilt package attached to a GitHub Release, for plugins that cannot be installed from source. / 预构建包，指向 GitHub Release 附件，给无法从源码安装的插件用。

Do not put comments in the file: whatever is in the YAML is data, and a copied example comment ends up in your entry. / 不要在文件里写注释：YAML 里的东西就是数据，连示例注释一起复制，它就成了你条目的一部分。

### What is enforced, and what a maintainer reads / 哪些是自动检查的，哪些是人看的

Worth knowing before you polish the wrong thing / 先说清楚，免得你在没人检查的地方较劲：

**Checked automatically (a red X, no reviewer involved) / 自动检查（直接红叉，不经过人）：**

- `filename` — must equal the slug the `url` produces (`owner__repo.yml`, or `owner__repo--packages-my-plugin.yml` for a subdirectory). / 必须与 `url` 推出的 slug 一致。
- `url` — must be a `https://github.com/owner/repo` link. / 必须是这种形状的链接。
- `category` — must be one of the values listed below. / 必须是下方列出的取值之一。
- `description.en` — must be present, non-empty, and a single line. / 必须存在、非空、单行。
- `icon` / `tarball` — when present, must be hosted on GitHub and be the right kind of file (raster image, `.tgz`). / 出现时必须托管在 GitHub 且文件类型正确。

**Read by a maintainer, not by CI / 由维护者阅读，不由 CI 判定：**

- the **shape of `name`**. We ask new submissions for `owner/repo` (`owner/repo#subname` for monorepos) because the name is the link text, and a reader should be able to tell where it goes. CI only rejects a `name` that names a *different* repository. Entries written before this convention existed keep their display names — please don't reformat someone else's entry. / **`name` 的写法**。我们请新投稿写成 `owner/repo`（monorepo 用 `owner/repo#subname`），因为它是链接文字，读者应当能看出它指向哪里。CI 只拒「`name` 指向另一个仓库」这一种。这条约定之前写下的条目保留它们原来的显示名——不要去改别人的条目。
- the **`#sub` label** when the `url` points at a subdirectory, and the reverse case. Both are conventions, reviewed by a human, and a near miss is fixed rather than bounced. / `url` 指到子目录时的 `#sub` 标签，以及反过来那种情况。两者都是约定，由人来看；不够准的会被直接改，不会被打回。
- whether the description is **accurate** and the category **fits**. / 描述是否属实、分类是否贴切。

**Only `description.en` is required.** If you can't write the Chinese, leave `zh` out and a maintainer will add it — a missing translation is our work, not a reason to bounce your plugin. / **只有 `description.en` 是必填的。** 写不了中文就不写 `zh`，维护者会补上——缺翻译是我们的活，不该成为你的插件被打回的理由。

**That one file is the whole submission.** The two READMEs are generated from `data/plugins/*.yml` and are regenerated on `main` after your PR merges — you do not have to run anything, and you should not edit them by hand. This is also why your PR will not conflict with anyone else's: entry files never collide, generated README lines always did. / **一个文件就是全部投稿。** 两个 README 由 `data/plugins/*.yml` 生成，你的 PR 合并后会在 `main` 上自动重新生成——你不需要跑任何命令，也不要手工编辑它们。这同时也是你的 PR 不会和别人冲突的原因：条目文件永不相撞，而生成出来的 README 行总是相撞。

Want to preview what your line will look like? Regenerating locally is fine, and committing the result is still accepted — it just has to match / 想预览你那一行长什么样？本地重新生成没问题，把结果一起提交也照样接受，只是必须与数据源一致：

```sh
npm ci && node scripts/generate-readme.mjs
```

That command is also the closest thing to a local pre-check: it runs the same entry validation CI runs and exits non-zero, printing what is wrong, so a filename or `url` mistake shows up on your machine instead of in a red X. / 这条命令同时是最接近本地自查的东西：它跑的就是 CI 跑的那套条目校验，出错会以非零退出并打印原因——文件名或 `url` 写错，在你自己的机器上就看得见，不必等一个红叉。

⚠️ **A description containing `: ` must be quoted** — otherwise YAML reads it as a nested key. / **描述中含 `: `（冒号加空格）时必须加引号**，否则 YAML 会把它当成嵌套键：

```yaml
description:
  en: 'Vision toolkit: OCR, grounding and pixel diff.'   # ✅ quoted / 加引号
  zh: '识图工具包：OCR、定位与像素比对。'                    # 中文全角冒号无此问题，加引号也无妨
```

```yaml
  en: Vision toolkit: OCR, grounding and pixel diff.     # ❌ breaks the parser / 解析失败
```

**Why one file per plugin / 为什么一个插件一个文件：** everyone used to append to the same spot in the same README section, so merging one PR broke the next. Separate files never collide. / 以前所有人都往同一分类的同一位置追加，合并一个 PR 就会撞掉下一个。独立文件永不冲突。

Valid `category` values / 可用的 `category` 取值：
`agi` `ui` `usage` `theme` `model` `identity` `session` `memory` `tools` `wsl` `browser` `vision` `voice` `docs` `skill` `workflow` `git` `notify` `dev` `security` `remote` `market` `fun`

This set is not fixed — see the note on categories under [how submissions are reviewed](#how-submissions-are-reviewed--收录如何评审). / 这组取值不是固定的，说明见[收录如何评审](#how-submissions-are-reviewed--收录如何评审)中关于分类的那条。

Monorepo subpackages / monorepo 子包: point `url` at the subdirectory and use `owner/repo#subname` as the `name`, e.g. `url: https://github.com/owner/repo/tree/main/packages/my-plugin`. The filename becomes `owner__repo--packages-my-plugin.yml`.

Requirements / 要求：

- The repo declares a `dsh.bundle` manifest in `package.json` (this is what makes it installable via `dsh plugin add`). Monorepos qualify if the root or a subpackage declares it. / 仓库的 `package.json` 需声明 `dsh.bundle` manifest（monorepo 根包或子包声明亦可）。

  ⚠️ Most rejected submissions declare only `dsh.client` — that alone is **not** installable. A complete example / 最常见的被拒原因是只声明了 `dsh.client`——那样无法安装。完整示例：

  ```jsonc
  {
    "dsh": {
      "bundle": { "patch": "./cordis.patch.yml" },   // ← required / 必须
      "client": { "platform": "web" }                // only if you ship browser UI / 仅带前端 UI 时需要
    }
  }
  ```

  with a `cordis.patch.yml` next to it / 并在仓库根放一个 `cordis.patch.yml`：

  ```yaml
  - insert:
      - id: your-plugin-id
        name: your-package-name
  ```
### Installing what you just published / 装你刚发的那一版

Two things surprise almost every author on their first release, both measured on DSH 0.2.2-rc.5 (it bundles pnpm 11.28.5) on 2026-12-03, on a profile built with `--from-default-profile web`. / 第一次发版时几乎人人都会撞上这两件事，都在 DSH 0.2.2-rc.5 上量过。

- **`dsh plugin add <pkg>` does not install a version published in the last 24 hours.** pnpm silently resolves to the newest release that is at least 24h old — measured: `dsh-mobile-plugin` resolved to `0.5.153` (published 25.00h earlier) and skipped `0.5.154` (22.14h); `dsh-agent-compare` resolved to `3.4.1` (84.5h) and skipped `3.6.1` (23.23h). To try your own release right away, name the version: `dsh plugin add <pkg>@1.2.3`. / **不会装 24 小时内发布的版本**——pnpm 会静默落到发布满 24 小时的最新版（实测：落到 25.00h 那一版，跳过 22.14h 的）。要马上试自己刚发的版本，写明确版本号。

- **A dependency that needs a build script blocks every install in that profile, not just yours.** `node-pty` and friends make `dsh plugin add` exit 1 with `ERR_PNPM_IGNORED_BUILDS`, and every later `dsh plugin add` in the same profile fails the same way — measured 10 of 10 unrelated packages, all of which install cleanly in a fresh profile. One key unblocks it: `allowBuilds: { node-pty: true }` in the profile's `pnpm-workspace.yaml` (pnpm 11 replaced `onlyBuiltDependencies`; the old key is silently ignored). Users won't find that on their own, so a plugin that needs a native build is a good candidate for the `tarball` field above. / **一个需要构建脚本的依赖会卡住整个 profile 的安装**：`dsh plugin add` 以 `ERR_PNPM_IGNORED_BUILDS` 退出 1，之后同一个 profile 里每一次 add 都同样失败（实测 10 个无关包 10/10 失败，它们在全新 profile 里全部成功）。修法是在 profile 的 `pnpm-workspace.yaml` 里加 `allowBuilds`（pnpm 11 已把 `onlyBuiltDependencies` 换掉，旧键写了等于没写）。用户自己找不到这一行，所以需要原生构建的插件适合走上面的 `tarball`。

- The repo contains real, working code — placeholder, name-squat, or README-only repos don't qualify. / 仓库需有真实可用的代码——占位仓库、纯 README 仓库不收。
- The repo is at least **1 day old**. (There is no commit-count bar: history length measures development habit, not quality — see #4196.) / 仓库**创建满 1 天**。（没有提交数门槛：历史长短反映的是开发习惯而非质量，见 #4196。）

  This is checked automatically. It isn't a judgement about your plugin — it filters out repos created minutes before the PR, which were the bulk of what had to be rejected by hand. If you're just under the bar, finish the work and resubmit; nothing is held against a resubmission. / 这一项由 CI 自动检查。它不是对插件质量的评价，只是为了过滤掉「PR 前几分钟才建好」的仓库——过去人工被迫拒掉的大多是这类。如果暂时没达标，把功能做完再提交即可，重新提交不会有任何影响。
- The project is actively maintained. A periodic scan flags entries whose repo is gone, archived, or long dormant; they're collected in a tracking issue and removed after review. / 项目处于活跃维护状态。定期扫描会标记仓库消失、已归档或长期停更的条目，汇总到一个跟踪 issue，经确认后移除。
- Add the [`dsh-plugin`](https://github.com/topics/dsh-plugin) topic to your repo. / 为仓库添加 `dsh-plugin` topic。
- Descriptions state what the plugin does — no superlatives or marketing. / 描述只说功能，不带营销词。
- **The description must be accurate.** It is read as a claim about your plugin, and it is checked against your code. If you write "46 tools across six domains", there should be 46 tools and six domains; if you name a command or an API, it should exist. Overstating is the one thing that gets an otherwise-good plugin sent back. / **描述必须属实。** 它会被当作对你插件的声明，并与代码核对。写「46 个工具、六大领域」，就应该真有 46 个工具和六个领域；提到某个命令或 API，它就应该存在。夸大是让一个本来不错的插件被打回的主要原因。
- **Pick the category that matches what the plugin does**, not where you'd like it to appear. A near miss is fixed by a maintainer, not bounced back. / **选贴合插件实际做的事的分类**，而不是你希望它出现在哪里。选得不够准的，维护者会直接改，不会打回。

Maintainers also add notable plugins directly — the list grows through both community PRs and editorial curation. / 维护者也会主动收录值得关注的插件——列表由社区 PR 与编辑精选共同生长。

### How submissions are reviewed / 收录如何评审

A green CI run is the **precondition**, not the decision. CI verifies the shape of a submission — manifest, repo age, formatting, that the READMEs regenerate. It cannot tell whether a plugin does what its entry says, whether the category fits, or whether an entry duplicates one already on the list. A maintainer reads the target repository before merging.

CI 通过是**前置条件**，不是结论。CI 校验的是提交的形式——manifest、仓库年龄、格式、README 能否重新生成；它无法判断插件是否名副其实、分类是否贴切、是否与已有条目重复。合并前维护者会实际阅读目标仓库。

What that review looks at / 评审会看：

1. **Does the code do what the entry claims** — including any numbers or API names in the description. / 代码是否与条目声明一致，包括描述里的数字与 API 名称。
2. **Is the category reasonable.** Nobody gets sent back over a category — if a better one fits, a maintainer just changes it. The taxonomy itself keeps moving: categories get split as they grow — `usage` and `vision` came from that, and so did `security`, `browser`, `git`, `docs`, `remote` and `voice`, all split out of `tools`, `ui` and `dev` once those had grown past the point where anyone could scan them — and categories get renamed or merged when they stop being useful. Today's best fit may be re-filed later; that is maintenance, not a correction of your judgement. Pick the closest one and don't agonise. / 分类是否合理。**不会有人因为分类被打回**——如果有更贴切的，维护者直接改。分类体系本身也在变：某一类长大了就会拆分——`usage` 与 `vision` 就是这么来的，`security`、`browser`、`git`、`docs`、`remote`、`voice` 也是，它们都是在 `tools`、`ui`、`dev` 大到没人能扫完之后从中拆出来的——不再有用的分类则会改名或合并。今天最贴切的归类以后也可能被重新归档，那是维护，不是在纠正你的判断。挑最接近的一个即可，不必纠结。
3. **Is it real, working code** rather than a placeholder or a wrapper around nothing. / 是否是真实可用的代码，而非占位或空壳。
4. **Is it already covered** by an entry on the list. Where two plugins do the same thing, whoever got here first keeps the slot — but that is a tiebreaker, not tenure. Being listed is not permanent: entries that stop being maintained, behave badly, or carry obvious defects get removed. So a fork *is* added when it is the better-kept one, or when it genuinely adds something. The rule is not first-come; the rule is whichever is better. / 是否已被现有条目覆盖。两个插件做同一件事时，先来者保留位置——但这只是平局时的排序依据，不是既得利益。收录不是永久的：停止维护、有恶意行为、存在明显缺陷的条目会被移除。所以一个分叉**是可以**被收录的——只要它维护得更好，或者确实做了新东西。规则不是先来后到，规则是谁更好。
5. **Anything alarming in the source** — obfuscated code, credential exfiltration, surprising install-time behaviour. Being listed is still **not** a security review (see the warning at the top of the README); this is a sanity check, not an audit. / 源码中是否有可疑之处——混淆代码、凭据外传、异常的安装期行为。收录仍**不等于**做过安全审查（见 README 顶部警告），这只是常识性检查，不是审计。
6. **Does the PR touch entries it has no business touching.** A PR updating one plugin should not rewrite another's description. This slipped through twice ([#1348](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/issues/1348)) because every mechanical check passed — the YAML was valid, the READMEs regenerated, lint was clean. The gate now lists every existing entry a PR modifies so it can be questioned. / PR 是否动了与它无关的条目。更新某个插件的 PR 不该改写另一个插件的描述。这类问题曾两次蒙混过关（[#1348](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/issues/1348)）——因为所有机械检查都通过了：YAML 合法、README 能生成、lint 干净。现在 gate 会列出 PR 修改的每一个既有条目，以便被追问。

7. **Is it a meta-package.** A bundle whose only content is a dependency list — it installs a set of other plugins and ships no behaviour of its own — is not listed as an entry. **List the plugins, not the bundle.** The bundle can keep existing and users can keep installing it; it just does not get a row of its own, because a row that only points at other rows tells a reader nothing they could not already see, and it double-counts the same work in every category it touches. `hyzyn/dsh-plugin-kit` and `wingsky-1/dsh-plugin-hub` are the shape to copy: both ship an all-in-one package, both list only the individual plugins. A bundle that does something itself — composes configuration, adds a settings surface, coordinates the parts at runtime — is a plugin and is judged like any other. / **是不是纯聚合包。** 内容只有一份依赖清单的聚合包——装上一组别的插件、自己不带任何行为——**不单独收录**。**收插件，不收聚合包。** 聚合包本身可以继续存在、用户也可以继续装，只是不占一行:一行只指向别的行,对读者没有增量信息,还会让同一份工作在它涉及的每个分类里被重复计数。`hyzyn/dsh-plugin-kit` 与 `wingsky-1/dsh-plugin-hub` 是可以照抄的形态:两者都发了 all-in-one 包,也都只收录了单个插件。如果聚合包自己做事——合成配置、提供设置界面、在运行时协调各部分——那它就是个插件,按普通标准审。

8. **Do its dependencies point at the original.** A bundle's dependencies must resolve to the original author's repository or their published npm package. Re-uploading other people's plugins under your own account and depending on those copies is not listed — the copies carry no fork relationship, no attribution, and no upstream, so a user installing your bundle gets a silent snapshot of someone else's work with the author's name kept only in the package name. This is not a judgement about who wrote what; depending on the upstream directly fixes it. / **依赖是否指向原作者。** 聚合包的依赖必须解析到原作者的仓库或其发布的 npm 包。把别人的插件重新上传到自己账号下、再依赖这些副本的,不予收录——副本没有 fork 关系、没有署名、也没有上游,用户装到的是别人作品的一份静默快照,而原作者只在包名里留了个名字。这不是在裁定谁写了什么;把依赖直接指向上游即可解决。

If you're updating your own entry, **change only your own entry**. Editing the READMEs by hand is the usual way this goes wrong: line positions shift as the list grows, and an edit lands on a neighbour. That's why the READMEs are generated — edit your `data/plugins/<owner>__<repo>.yml` and regenerate. / 如果你在更新自己的条目，**请只改自己那一条**。手工编辑 README 是这类事故的常见起因：列表增长会让行号移位，改动就落到了邻居身上。这正是 README 改为生成的原因——请编辑你自己的 `data/plugins/<owner>__<repo>.yml` 再重新生成。

Feedback comes as a PR comment naming exactly what to change. Being sent back for an inaccurate description isn't a rejection of the plugin — fix the line and it goes in. What the resulting `held: author` label means, and how it gets retired, is described in the section **After review** below. / 反馈会以 PR 评论给出，明确指出要改什么。因描述不准确被打回不是对插件本身的否定——改好那一行即可收录。

**One thing worth saying plainly:** we are not judges of plugin quality, and being on this list — or not being on it — is not a verdict on your work. Plenty of good software will never be here, and a slot here proves nothing beyond meeting the rules above. We have no interest in being that arbiter. The rules exist for one reason: someone landing on this page should be able to install what they pick and have it do what the line said it would. Thanks for bearing with them.

**有一点想说清楚：** 我们不是插件好坏的裁判，收录与否也不代表对你作品的评价。有很多优秀的软件永远不会出现在这里，而出现在这里也仅仅说明它符合上面这些规则，不说明别的。我们无意扮演这个裁判。这些规则只为一件事存在：让打开这个页面的人，装上他挑中的插件后，它确实做描述里写的那件事。感谢理解与配合。

Recommended for a better install experience / 推荐（更好的安装体验）：

- Publish your plugin to npm — prebuilt installs skip the `allowBuilds` build-approval step. / 发布 npm 包：预构建安装免 `allowBuilds` 构建授权。
- Not publishing to npm? Attach a prebuilt tarball to a GitHub Release and point at it with an optional `tarball:` field — storefronts will offer it instead of the build-from-source command. Required if your repo can't be installed from source at all. / 不发 npm 也可以：把预构建 tarball 附加到 GitHub Release，并用可选的 `tarball:` 字段指向它，市场会优先展示它而不是源码构建命令。**如果你的仓库根本无法从源码安装，这一项是必需的。**

  ```yaml
  tarball: https://github.com/owner/repo/releases/latest/download/your-plugin.tgz
  ```

  Must be an `https` `.tgz` on GitHub's own release hosting — the list won't hand users a download link it can't vouch for. / 必须是 GitHub Release 托管的 `https` `.tgz`——列表不会给用户一个无法担保来源的下载链接。

  ⚠️ **`latest/download/` resolves `latest` at request time but takes the filename literally.** If the asset name carries the version, the URL works the day you submit it and 404s the moment you cut your next release — a quiet rot nobody notices, least of all you. Either keep the asset name version-free (as above), or pin the release tag, where a versioned filename is the normal convention. / **`latest/download/` 只在请求时解析 `latest`，文件名是照字面取的。** 如果资产名里带版本号，这个链接提交当天有效，你下一次发版就会 404——而且不会有人察觉,包括你自己。要么让资产名不带版本(如上),要么改成钉住 release tag 的形式,那里带版本的文件名反而是正常写法：

  ```yaml
  # pinned to a tag — never rots, version in the filename is fine here
  tarball: https://github.com/owner/repo/releases/download/v1.2.0/your-plugin-1.2.0.tgz
  ```
- Declare official `@deepseek-ai/*` packages as `peerDependencies`, not `dependencies`. / 官方 `@deepseek-ai/*` 包请用 `peerDependencies` 声明。

  ⚠️ **A peer range without an explicit prerelease branch silently excludes every prerelease build of the harness.** node-semver only lets a version's prerelease tag satisfy a range if *some* comparator in that range shares its exact `major.minor.patch` tuple and itself carries a prerelease tag. A broad-looking range like `>=0.0.1-rc.1 <0.2.0` — or even the "match everything" `>=0.0.0-0 <0.2.0-0` — does **not** match `0.1.0-rc.6`: neither has a comparator on the `0.1.0` tuple with a prerelease tag, so it's silently excluded and your users hit an `ERESOLVE` they have to work around by hand. Use an explicit `||` branch that puts a prerelease tag on the matching tuple instead / **不带显式预发布分支的 peer 范围会静默排除 harness 的所有预发布构建。** node-semver 只有当范围里*某个*比较符与该版本的 `major.minor.patch` 元组完全一致、且自身也带预发布标签时，才会放行预发布版本。看起来很宽的范围，比如 `>=0.0.1-rc.1 <0.2.0`，甚至「匹配一切」的 `>=0.0.0-0 <0.2.0-0`，都**匹配不到** `0.1.0-rc.6`——两者在 `0.1.0` 这个元组上都没有带预发布标签的比较符，于是被静默排除，用户 `npm install` 时会遇到 `ERESOLVE`，还得自己手工解决。请改用显式的 `||` 分支，在匹配的元组上带上预发布标签：

  ```jsonc
  // ❌ looks broad, silently excludes every 0.1.0-* prerelease
  "peerDependencies": { "@deepseek-ai/dsh-tools": ">=0.0.1-rc.1 <0.2.0" }

  // ✅ explicit prerelease branch on the 0.1.0 tuple
  "peerDependencies": { "@deepseek-ai/dsh-tools": ">=0.0.1-rc.1 <0.1.0 || >=0.1.0-rc.1 <0.2.0-0" }
  ```

**A brand-new package name is not installable the moment `npm publish` returns.** Two shapes were observed on npm 11.10.1: sometimes the first publish leaves only a `0.0.0-stage` placeholder (`dist-tags.latest` points at it, and publishing the same version a second time attaches the real one); sometimes the version is registered immediately while its tarball answers `{"error":"Not found"}` for a few minutes. Either way `npm publish` prints `+ name@version` and either way the package cannot be installed yet. Judge by the artifact, not by the message — check that `registry.npmjs.org/<name>` shows `dist-tags.latest` equal to your version **and** that `dist.tarball` downloads, before submitting, because a reviewer checks the entry against the registry.

**包名是新的时，`npm publish` 返回那一刻还不一定装得上。** 在 npm 11.10.1 上观察到两种形态：有时第一次发布只留下一个 `0.0.0-stage` 占位包（`dist-tags.latest` 指向它，把同一版本再发一次才挂上真正的版本）；有时版本立刻登记成功，而它的 tarball 在几分钟内返回 `{"error":"Not found"}`。两种情况下 `npm publish` 都会打印 `+ name@version`，两种情况下此刻都装不上。判断标准看产物不看提示——确认 `registry.npmjs.org/<name>` 里 `dist-tags.latest` 等于你的版本，**并且** `dist.tarball` 能下载，再提交；因为评审会拿 registry 核对条目。

**A registry mirror can keep serving the empty placeholder as `latest`.** Measured on 2026-11-23: `registry.npmmirror.com` still reported `dist-tags.latest = 0.0.0-stage` for a package whose upstream `latest` had been `0.1.0` for hours, and installing through it failed before any of the package code ran (`ERR_PNPM_TARBALL_EXTRACT … Invalid checksum for TAR header`). Readers in China get a mirror by default, so verify the install from a clean profile — `dsh plugin --profile <name> add <package>` — before saying the entry works. When a mirror's `latest` is a `-stage` placeholder, ask it to refetch (`curl -X PUT https://registry.npmmirror.com/<name>/sync`) and wait: the sync usually lands within minutes, and it does not update instantly.

**镜像可能一直把那个空壳占位包当作 `latest`。** 2026-11-23 实测：某个包在上游 `latest` 已经是 `0.1.0` 好几个小时之后，`registry.npmmirror.com` 仍报 `dist-tags.latest = 0.0.0-stage`，照它安装会在包代码跑起来之前就失败（`ERR_PNPM_TARBALL_EXTRACT … Invalid checksum for TAR header`）。国内读者默认走镜像，所以在说条目可用之前，先在一个干净 profile 里真的装一遍：`dsh plugin --profile <name> add <package>`。如果镜像的 `latest` 是个 `-stage` 占位版，让它重新抓取（`curl -X PUT https://registry.npmmirror.com/<name>/sync`）然后等——通常几分钟内跟上，但不是立刻。

The website rebuilds automatically after merge — no need to touch anything else. / 合并后网站自动重建，无需改动其他文件。

### One PR, at most 3 entries / 一个 PR 最多 3 条

A pull request may add **at most 3 entries**. Over that, CI rejects it and asks you to split. / 一个 PR **最多添加 3 条**。超过会被 CI 拒绝并要求拆分。

Reviewing a submission means reading the plugin's source and checking every claim in its description against it. That work is per-entry and does not get cheaper in bulk: a pull request carrying 127 entries is not one submission, it is 127 submissions wearing a coat, and the honest outcome is that none of them get read properly. / 评审一个投稿意味着读插件源码，并把描述里的每一句话对着代码核一遍。这是逐条的工作量，不会因为打包提交而变少：一个装了 127 条的 PR 不是一次投稿，而是 127 次投稿套了件外衣，诚实的结果是没有一条会被认真读完。

Three is not a guess — when the allowance was set, of the last 100 merged pull requests 92 added one entry and 8 added two. Counted again on 2026-09-24, over the 100 most recent that added entries: 88 added one, 3 added two, 9 added three. The allowance exists for the one shape that legitimately needs it: a monorepo whose subpackages are separately installable plugins. / 3 不是拍脑袋定的——当初定下这个余量时，最近 100 个已合并的 PR 里 92 个加了 1 条、8 个加了 2 条。2026-09-24 重新数了一遍，最近 100 个「新增了条目」的 PR 里：88 个加 1 条、3 个加 2 条、9 个加 3 条。留这个余量是为了一种确实需要它的情形：一个 monorepo 的多个子包各自是可独立安装的插件。

**If several plugins are yours, split *and* pick.** Send the ones you would keep if you could only keep a few, not everything that works. A reader opening a category needs "these are all worth a look", not "some of these are". / **如果多个插件都是你的，除了拆分还要挑。** 提交那些「如果只能留几个，你会留下的」，而不是所有能跑的。读者打开一个分类，需要的是「这些都值得一看」，而不是「这里面有几个值得一看」。

### What CI checks / CI 会检查什么

Every PR runs, in order / 每个 PR 依次运行：

1. **Entry count** — at most 3 per PR (above). Checked first, before anything is fetched. / 每个 PR 最多 3 条（见上）。最先检查，早于任何网络请求。
2. **`dsh.bundle`** — fetched from your repo's `package.json` (root, or a `packages/` · `plugins/` · `apps/` subpackage). Declaring only `dsh.client` fails here. / 从你仓库的 `package.json` 读取（根包，或 `packages/` · `plugins/` · `apps/` 子包）；只声明 `dsh.client` 会在这里失败。
3. **Repo age** — the 1-day bar above. / 上面的 1 天年龄门槛。
4. **`awesome-lint`** and the site build — locale parity, separators, dates, screenshots. / `awesome-lint` 与站点构建：双语一致性、分隔符、日期、截图。

If a check fails it says exactly what to change. Push a fix to the same branch — no need to open a new PR. / 检查失败时会明确指出要改什么。在同一分支上推送修复即可，无需重开 PR。


### After review: the held label, and CI that isn't yours to fix / 评审之后：held 标签与那些不归你修的 CI

A maintainer who needs changes applies **`held: author`** to the pull request. The label pauses the PR in the merge queue — nothing is broken and your PR has not been rejected; it is waiting for the changes to be made and re-read. / 需要修改时，维护者会给 PR 打上 **`held: author`** 标签。它只是让这条 PR 在合并队列里暂停——没有坏、也没有被拒；它在等修改完成、然后被重新读过。

**What to do / 该怎么做：**

- Push your fixes to the same branch, then leave **one** comment saying what you changed. That is the whole signal. Pushing repeatedly "to be safe" or commenting again does not speed anything up — the merge queue does not look at either until a human re-reviews. / 把修复推到同一分支，然后留**一条**评论说明改了什么。这就是全部需要的信号。为求安心反复推送、连发追问都不会更快——在有人重新评审之前，队列两边都看不到变化。
- The label is never removed automatically; only a re-review can retire it. That is deliberate — an automatic unhold would merge things nobody re-read. / 标签不会自动消失，只有重新评审才能摘掉。这是刻意的——自动解除会让没人复核过的东西被合并进去。
- You can check your own status in the **"Held pull requests that may have healed"** tracking issue, which is regenerated every day at 06:19 UTC. If your PR appears there, your push or comment has already been seen — no further ping is needed. / 你可以在**「Held pull requests that may have healed」**跟踪 issue 里自查状态，它每天 06:19 UTC 刷新一次。如果你的 PR 出现在那里，说明你的推送或评论已经被记录——不需要再催。

**Reading the table / 怎么读那张表：**

- A `—` in the **gate** column means the Submission gate never ran. Almost always this means the branch conflicts with `main`: a conflicted pull request has no merge ref, so GitHub never creates its check run at all. For submissions this conflict is virtually always in the generated README lines, and it cannot be fixed by pushing: regenerating the READMEs yourself is exactly what once left 218 of 296 open pull requests unmergeable, none over anything a human wrote. The remedy is a maintainer rebase onto `main` — nothing you do to your branch changes that column. / **gate** 一栏是 `—`，说明 Submission gate 从未运行。几乎总是因为分支与 `main` 冲突：冲突的 PR 没有 merge ref，GitHub 根本不会为它创建检查运行。对投稿来说，冲突几乎都在生成的 README 行上，而且靠推送解决不了——自己重新生成 README 正是历史上让 296 条开放 PR 里 218 条无法合并的原因，而那些冲突没有一行来自人写的内容。解决办法是维护者把它 rebase 到 `main`；你在自己分支上做什么都改变不了这一栏。
- A red **check** is most often the `READMEs match data/plugins` step on a branch whose README snapshot predates a later merge — the maintainer regenerates those while merging, so it is not yours to fix. It can also be `awesome-lint` or the stale-fork guard, and those **are** yours. / **check** 一栏红，最常见的是 `READMEs match data/plugins`——你的分支上的 README 快照落后于之后的某次合并，维护者在合并时会重新生成，不归你修。但也可能是 `awesome-lint` 或陈旧 fork 守卫，那些**归你修**。
- The gate verdict is a snapshot, and stale ones are re-run automatically: a submission blocked at "0.5 days old" qualifies by itself a few hours later, and when the gate itself is updated, older verdicts get refreshed on open PRs. You do not need to push an empty commit to re-trigger anything. / gate 的结论是快照，过期的会自动重跑：被「仓库 0.5 天大」挡住的投稿几小时后自己就达标了；gate 自身更新后，开放 PR 上的旧结论也会被刷新。你不需要推空提交来重触发任何东西。

Once a re-review finds your changes good, the label is retired and the PR re-enters the queue on its own — you will see the label gone before you see the merge. / 一旦重评审认可了你的修改，标签被摘掉、PR 自己回到队列——你会先看到标签消失，然后才是合并。

### Icon / 图标（optional / 可选）

A storefront tile: one GitHub-hosted raster image (`png`, `jpg`, `jpeg`, `webp`), declared as `icon:` in your entry. It is drawn at ~96px, so a square image reads best. Omit it and storefronts fall back to the owner's GitHub avatar. SVG and third-party image hosts are refused — the listing does not make visitors fetch images from hosts it cannot vouch for.

市场卡片图标：在条目里用 `icon:` 声明一张 **GitHub 托管的位图**（`png`/`jpg`/`jpeg`/`webp`）。卡片约 96px 显示，方形图最清楚；不写则回退到作者头像。SVG 与第三方图床会被拒绝——列表不会让访客去不可担保的图床取图。

### Screenshots / 截图（optional, recommended / 可选，推荐）

Storefronts (e.g. [dsh-market](https://github.com/dsh-market/dsh-market)'s detail view) show AppStore-style screenshots for your plugin. **Declare them in your own repository**: add a `screenshots.json` next to your `package.json` (inside the subdirectory, for a monorepo entry), listing 1-8 image paths.

在插件市场（如 [dsh-market](https://github.com/dsh-market/dsh-market) 的详情页）中，你的插件可以像 App Store 一样展示截图。**在你自己的仓库里声明**：在 `package.json` 旁边放一个 `screenshots.json`（monorepo 条目放在对应子目录里），列出 1-8 张图片路径。

```jsonc
// <your repo>/screenshots.json
[
 "assets/screenshot-1.png",
 "assets/screenshot-2.png"
]
```

Paths are relative to that file, so they point at images already in your repository. `{"screenshots": [...]}` works too if you prefer a named field.

路径相对于该文件本身，指向你仓库里已有的图片。若偏好带字段名，`{"screenshots": [...]}` 同样可用。

**Why in your repo / 为什么放在你自己的仓库**

- You can update screenshots by pushing to your own repository — no pull request here, no waiting on a maintainer. The next nightly build picks them up. / 之后想换截图，推自己的仓库即可，不用再来提 PR、不用等维护者，下一次构建自动生效。
- A relative path breaks visibly in your own repository if you rename the file. An absolute URL written into a file over here can only rot silently — that is how 41 of the 773 published screenshots became 404s. / 相对路径在你自己仓库里改名就能立刻发现；写死在我们这边的绝对 URL 只会悄无声息地烂掉——已发布的 773 张截图里有 41 张就是这样变成 404 的。
- Nobody else edits your file, so screenshot submissions stop colliding with each other. / 没有别人会动你这个文件，截图投稿之间不会再互相冲突。

**Rules / 规则**

- 1-8 images. / 1 到 8 张。
- Absolute URLs are accepted as well, but must be **https on GitHub hosting** (`raw.githubusercontent.com`, `user-images.githubusercontent.com`, `camo.githubusercontent.com`, `github.com` attachments) — third-party image hosts are rejected for user-privacy reasons. / 也接受绝对 URL，但必须是 **GitHub 托管的 https 链接**——出于用户隐私考虑，第三方图床会被拒绝。
- Relative paths may not leave your plugin's directory (no leading `/`, no `..`). / 相对路径不能跳出插件目录（不能以 `/` 开头，不能含 `..`）。
- No screenshots? Storefronts fall back to extracting images from your README — declaring them just gives you control over order and selection. / 不声明也没关系：市场会从你的 README 自动抽取——声明只是让你能控制展示的顺序与内容。

<details>
<summary>Older entries: <code>data/screenshots.json</code> / 旧条目：<code>data/screenshots.json</code></summary>

Entries added before this convention still have their screenshots in [`data/screenshots.json`](data/screenshots.json) here, and those keep working — that file is read whenever a repository declares nothing. It is a fallback with an end date, not a second place to put things: once your repository declares its own `screenshots.json`, your key there is removed as redundant, and the file is deleted when it empties. **Please do not add new keys to it.**

早于这个约定的条目，截图仍然记在本仓库的 [`data/screenshots.json`](data/screenshots.json) 里，照常生效——仓库没有声明时就读它。它是一个有终点的回退，不是第二个存放地：一旦你的仓库自己声明了 `screenshots.json`，那边多余的键会被清理掉，等它空了这个文件就会删除。**请不要再往里面加新的键。**

</details>

### npm package / npm 包（optional / 可选）

Publishing your plugin to npm lets storefronts show and sort by download count. Nothing here depends on it — **listing is unaffected either way**, and plugins install from GitHub exactly as before.

把插件发布到 npm，可以让市场展示并按下载量排序。这与收录无关——**发不发布都不影响收录**，插件照样能从 GitHub 安装。

- The published package's `repository` field must point back at the repository listed here, or the two are not linked. This is deliberate: it stops a package from attaching itself to a repository that has not claimed it. / 已发布包的 `repository` 字段必须指回本列表收录的那个仓库，否则两者不会关联。这是刻意的——防止某个包把自己挂到一个并未认领它的仓库上。
- You do not need to tell us. The mapping is picked up automatically from the registry; no npm name field is needed, and a hand-written `npm:` key in your yml is rejected. / **不需要通知我们。** 映射会从 registry 自动采集，条目里无需填写 npm 包名；在 yml 里手写 `npm:` 会被校验拒绝。
- Retiring npm distribution? Keep the old published package available and add `preferTarball: true` alongside a same-repository fixed-name `releases/latest/download/*.tgz` URL. The catalog then omits the npm mapping and stale npm download counts even if probing still discovers the old registry package. This makes GitHub Release the default in dsh-market, but excludes the entry from the current npm-only native format-1 index. Existing npm installations must change source explicitly. / 停止 npm 发行时，可以保留旧包，在同仓库固定文件名的 latest Release 下载地址旁添加 `preferTarball: true`。目录不再输出旧 npm 映射及旧 npm 下载统计，重新探测也不会覆盖；dsh-market 改用 GitHub Release，但目前仅支持 npm 的社区 format-1 原生索引不会收录此条目，已经从 npm 安装的用户须明确切换来源。
- For the opt-in version display, the catalog probes the same repository's stable latest Release, verifies the fixed asset exists and reads the selected tag's DSH package manifest. An unresolved version remains unknown; the installation URL remains the fixed latest URL. The Release probe and its separate rolling cache need maintainer workflow integration before the first nightly or targeted refresh; see [Release probe integration](scripts/release-probe-integration.md). / 对于启用此选项的版本显示，目录探测同仓库最新正式 Release、确认固定资产存在并读取该 tag 的 DSH 包 manifest；无法确认版本时保持未知，安装地址仍为固定 latest URL。首次 nightly 或定向刷新前需由维护者接入独立探测和滚动缓存，见 [集成说明](scripts/release-probe-integration.md)。
- No npm package? Your entry works the same, just without a download figure. / 没有 npm 包也一样：条目照常工作，只是没有下载量数字。

### Themes & skins / 主题与皮肤

Entries under the **Themes & Appearance / 主题与外观** category automatically appear in the [dsh-market](https://github.com/dsh-market/dsh-market) plugin's dedicated **Themes tab**, where users install, switch, and uninstall them with one click — so put your theme/skin there, not under UI Enhancements. Monorepo subpackages are supported: link the subdirectory directly, e.g. `https://github.com/owner/repo/tree/main/packages/my-theme`.

**主题与外观**分类下的条目会自动进入 [dsh-market](https://github.com/dsh-market/dsh-market) 插件市场的**主题 Tab**，用户可一键安装、切换、卸载——主题/皮肤类插件请务必放这个分类，不要放 UI 增强。支持 monorepo 子包：直接链接子目录，如 `https://github.com/owner/repo/tree/main/packages/my-theme`。

## Removing or updating / 移除与更新

### GitHub Release statistics / GitHub 发行统计

The catalog keeps npm's rolling 30-day `downloads` separate from `githubReleaseDownloads`, the lifetime total for all assets in a public repository's Releases (packages, checksums and companion files, including prereleases but excluding drafts). These are download events, not installations or users. Consumers must label the source and scope and must not combine the two counts or sort lifetime totals as if they shared npm's window. A missing or incomplete probe leaves the prior complete count and its original timestamp; an unknown count is never zero. `starsCheckedAt` and `githubReleaseDownloadsCheckedAt` identify the observation, not the consumer's request time.

For GitHub-only entries with a fixed Release tarball, `version` and `releaseManifest` come from the linked package's `package.json` at that selected tag, including a monorepo subdirectory when present. `releaseManifest.tarball` must match the current entry before its version or host declarations are used. The probe does not replace the author's install URL with a repository-wide latest release, and never runs package code. New or changed tags are read on the next build; counts refresh daily through a separate cache. Unpinned, foreign or unavailable manifests remain unknown.

目录将 npm 近 30 天的 `downloads` 与 `githubReleaseDownloads` 分开。后者是公开仓库发行附件的累计下载次数，包括安装包、校验和配套文件及预发行，不包括草稿；不代表安装次数或用户数。展示须标明来源与范围，不相加，也不放进同一个 npm 时间窗口排序。探测失败保留上次完整结果及原采集时间，未知不写成零。Star 和发行下载量各自提供采集时间。

仅 GitHub 发布且声明固定发行包的条目，从对应标签、对应子目录的 `package.json` 读取版本与宿主声明，消费方必须核对 `releaseManifest.tarball` 与当前安装地址完全相同。不会自动换成仓库的 latest，也不执行包代码。新标签随构建读取，统计量通过独立缓存每日刷新；无法核实的清单保持未知。

PRs fixing descriptions, moving entries between categories, or removing dead projects are equally welcome. / 修正描述、调整分类、移除失效项目的 PR 同样欢迎。
