## What this adds

One entry: `data/plugins/JAKE-art-111__dsh-term-lens.yml`.

**dsh-term-lens (名词放大镜)** — a floating magnifier widget in the Web UI. Select text anywhere (or paste it) and it explains what you are looking at:

- **Term mode** — plain-language definition, typical usage, up to 3 related concepts (clickable), one example, and a zh↔en translation; optional web verification that returns up to 3 source links with their domains.
- **Sentence mode** — paste a sentence you cannot follow (jargon-heavy answer, error text, doc excerpt) and get a one-line gist, a plain-language re-write, up to 4 jargon terms explained in context, and an everyday analogy. Clicking a jargon chip re-queries that term *with the original sentence as context*, so a word like `recomposition` is explained in the sense the sentence used.
- Also registers two model tools, `explain_term` and `explain_plain`, so the agent can do the same in a conversation.

## Checklist

- [x] `package.json` declares `dsh.bundle` (`{ "patch": "./cordis.patch.yml" }`) and `cordis.patch.yml` sits at the repo root with an `insert` row.
- [x] Real, working code: TypeScript sources in `src/`, built `lib/` shipped, 24 offline tests (`node test/verify.mjs`), and it is installed and running in a live profile.
- [x] No tokens, keys, private paths or profile data in the repo (scanned before publishing).
- [x] MIT licensed.
- [x] Entry validated locally with this repo's own `readEntries` + `validateEntries` → no problems.
- [ ] Repo age ≥ 1 day — created 2026-12-09, so this PR is opened after that gate clears.

## Notes for the maintainer

- Token cost is the headline design constraint: `webVerify.mode` defaults to `off` (one model call per lookup), repeat lookups are served from local history (zero model calls, with a "regenerate" escape hatch), and the widget shows which model a call is billed to.
- Web verification goes through `ctx.web`, i.e. whichever provider the user configured (dsh-free-search in my setup) — the plugin holds no credentials and does not hard-depend on it.
- No icon in the entry: the widget glyph is an SVG, and the guide asks for a raster `icon:`. Card falls back to the author avatar; happy to add a 180×180 PNG if you want one.
