# Awesome DSH Plugin 中文使用说明

[![Awesome DSH Plugin](https://awesome-dsh-plugin.com/banner-zh.png)](https://awesome-dsh-plugin.com/zh/)

[项目说明（中文）](README.zh.md) | [English README](README.md) | 中文使用说明

Awesome DSH Plugin 是一份面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（`dsh`）的社区插件精选列表。它本身是**索引和目录，不是需要安装的插件**；你可以直接在网页上浏览，也可以把这份列表作为索引源接入 DSH，再通过插件市场搜索和安装列出的插件。

## 方式一：在线浏览

1. 打开中文站点 <https://awesome-dsh-plugin.com/zh/>。
2. 按分类或关键词查找插件，阅读功能说明和风险提示后，点击条目进入插件作者的仓库。
3. 安装前先查看插件 README、源码和所需权限，按插件自身给出的命令安装。

英文页面是 <https://awesome-dsh-plugin.com/>。仓库中的 [README.zh.md](README.zh.md) 和 [README.md](README.md) 也会同步生成，可以直接在 GitHub 上阅读或搜索。

## 方式二：在 DSH 里使用索引源

适用于支持「发现（Discover）」的 DSH 版本（`0.2.1+`）：

1. 打开 DSH 的 **插件 → 发现（Discover）→ 索引源（Index sources）**。
2. 添加本列表的 npm 索引地址：

   ```text
   https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json
   ```

   这份索引由 npm 分发，加载速度通常比 GitHub Pages 副本更稳定。DSH 给每个索引源的等待时间是 15 秒；如果上面的地址也超时，可以改试 `https://awesome-dsh-plugin.com/index.json` 或 `https://dshmarket.com/index.json`。
3. 在「发现」页或通过 `plugin_market` 智能体工具搜索、查看说明并安装插件。
4. 索引主要覆盖已发布到 npm 且版本明确的插件；仅在 GitHub 上分发的条目仍按条目旁给出的命令安装。

## 方式三：使用 dsh-market 插件市场

[dsh-market](https://github.com/dsh-market/dsh-market#readme) 是 DSH 内的图形化插件市场，本列表中的插件也可以在其中搜索、安装和升级。

在终端中安装市场插件（把 `web` 换成你实际使用的 DSH profile）：

```sh
dsh plugin --profile web add dshmarket
```

安装后在 DSH 中打开插件市场，搜索需要的中文/英文名称或关键词，阅读详情后点击安装。安装第三方插件前请自行确认源码可信。

## 安装插件时的注意事项

- 本列表只负责收录和展示。一个插件出现在列表里，不代表它经过了安全审计或质量背书。
- 安装插件等于在本机运行作者的代码，它可能读取文件、使用凭据或访问网络；工具审批不会隔离插件自己的代码。
- 不建议在存放密钥或重要资料的环境中直接试用来历不明的插件。
- 列表条目的中英文描述由数据文件生成。如果发现描述有误，请在对应插件仓库确认；如果是收录信息问题，可以按贡献指南提交修正。

## 投稿或更新自己的插件

完整规则见 [contributing.md](contributing.md)。核心流程：

1. Fork 本仓库，在 `data/plugins/` 新建以插件仓库命名的 YAML 文件，例如 `<owner>__<repo>.yml`。
2. 填写 `url`、`name`、`category`、`description.en`（必填）以及可选的 `description.zh`、`icon`、`tarball`。
3. **不要手工编辑生成的 `README.md` / `README.zh.md`。** 需要预览时运行 `npm ci && node scripts/generate-readme.mjs`；正式投稿通常只需新增这一个 YAML 文件。
4. 提交 Pull Request。仓库年龄、清单格式、README 与数据一致性等由自动检查核验，功能是否属实由维护者复核。

## 许可证与免责声明

本仓库采用其 [LICENSE](LICENSE) 中声明的许可证。完整免责声明见 [README.zh.md](README.zh.md) 底部；使用任何第三方插件产生的风险由安装者自行承担。
