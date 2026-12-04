- [x] I added **one file** at `data/plugins/LibreGML__dsh-hyprland.yml` — that single file is the whole submission.
- [x] My repo's `package.json` declares **`dsh.bundle`** (`dsh.bundle.patch: ./cordis.patch.yml`).
- [x] My repo is at least **1 day old** — created 2026-11-28T11:03:29Z.
- [x] `category: tools` — it drives a desktop.
- [x] Description states what the plugin does, no superlatives.
- [x] My repo has the `dsh-plugin` topic.

## What changed

Only `description.en` and `description.zh`. `url`, `name`, `category` and `icon` are unchanged.

The old description described **26 tools** and stopped at "arrange windows and wait on state". It omitted
everything the plugin gained since: screen recording, audio devices, the Firefox profile (open tabs, form
history, preferences, cookies, addons, favicons, per-site zoom, certificate overrides) and Firefox history.

## New description

```yaml
description:
  en: 'Drive a Hyprland desktop from DeepSeek Harness with 30 tools: read screen text and element ids, click by identity, inject real pointer and keyboard input, record the screen, switch audio devices, drive Firefox pages over WebDriver BiDi, and read the whole Firefox profile (open tabs, history, bookmarks, cookies), while refusing a destructive control before it is clicked. Linux only.'
  zh: '在 DeepSeek Harness 里用 30 个工具控制 Hyprland 桌面：读屏幕文字与元素 id、按身份点击、注入真实的指针和键盘输入、录屏、切换音频设备、经 WebDriver BiDi 驱动 Firefox 页面，并读取整个 Firefox profile（当前标签页、历史、书签、Cookie），在破坏性控件被点击前拦截。仅限 Linux。'
```

Each claim was measured, not assumed: 30 tools is what `apply()` registers; the Firefox reads returned
3610 visits / 1705 URLs, 1244 form entries, 368 preferences and 654 cookies on one machine; recording
produced playable `mp4` / `mkv` / `webm` files verified with `ffmpeg -f null -`.

Reading the profile is read-only by design (every database is copied first, because it is locked while
Firefox runs), and cookies omit the value unless `includeValues:true` asks for it, because a value is a
credential. Passwords are never readable, because `logins.json` is encrypted.
