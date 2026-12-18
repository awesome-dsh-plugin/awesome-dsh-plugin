#!/usr/bin/env node
/**
 * Build the site from the per-locale READMEs (the source of truth).
 *
 * Locales are declared once in site/locales.mjs. For every locale this
 * script parses its README, emits a fully single-language page from
 * site/template.html (__TOKENS__), and generates the shared artifacts:
 * hreflang sets, sitemap with alternates, per-locale JSON-LD and og:image.
 * It also re-syncs the plugin-count figure inside every README.
 *
 * Usage: node scripts/build-site.mjs
 */
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { execSync } from 'node:child_process'
import { Marked } from 'marked'
import LOCALES from '../site/locales.mjs'
import COMMENTS from '../site/comments.mjs'
import { CAPABILITY_LABELS, CATEGORY_INTROS, FLAGSHIP_CATS, GUIDES, GUIDE_FAQS } from '../site/guides-content.mjs'
import { CAT_IDS as ENTRY_CAT_IDS, readEntries } from './lib/entries.mjs'
import { buildMarketIndex } from './lib/market-index.mjs'
import { firstAddedDate } from './lib/added-dates.mjs'
import { slugOf, slugHref, termOf } from './lib/terms.mjs'
import { versionShots } from './lib/screenshot-bust.mjs'
import { buildReadmesPayload } from './lib/readme-payload.mjs'
import { releaseMetadataFor } from './lib/release-manifest.mjs'
import { catalogRepo, HISTORY_CACHE_KEY, publishReleaseHistory } from './lib/release-history.mjs'

const ORIGIN = 'https://awesome-dsh-plugin.com'
const DATES_FILE = 'data/added-dates.json'
const SCREENSHOTS_FILE = 'data/screenshots.json'

// docs/ is fully generated: static assets live in site/assets/ and are copied
// in here, so a from-scratch build (empty docs/) produces the complete site
fs.mkdirSync('docs', { recursive: true })
for (const f of fs.readdirSync('site/assets')) fs.copyFileSync(`site/assets/${f}`, `docs/${f}`)
const NPM_MAP_FILE = 'data/npm-map.json'
// url -> prebuilt release tarball, declared per entry in data/plugins/*.yml.
// A declared tarball is dropped once probe-tarballs.mjs has confirmed it 404s:
// the entry then falls back to its `github:owner/repo` command, which is what
// every entry had before the field existed, rather than shipping a download
// link that is known to be dead (#1619).
//
// Confirmed-dead only. No verdict means the probe has not run — a local build,
// or an entry added since the last refresh — and treating that as dead would
// strip the field from every entry whenever the probe is skipped.
const TARBALLS_FILE = 'data/tarballs.json'
const tarballVerdicts = fs.existsSync(TARBALLS_FILE) ? JSON.parse(fs.readFileSync(TARBALLS_FILE, 'utf8')) : {}
// url -> data/plugins/<slug>.yml. The rest of this file works from entries
// parsed out of the READMEs, which carry no file path; the added-date
// derivation below needs one to ask git when an entry first appeared.
const entryFiles = Object.fromEntries(readEntries().map((e) => [e.url, e.file]))
const iconMap = Object.fromEntries(
  readEntries()
    .filter((e) => e.icon !== undefined)
    .map((e) => [e.url, e.icon]),
)
const tarballMap = Object.fromEntries(
  readEntries()
    .filter((e) => {
      if (!e.tarball) return false
      const v = tarballVerdicts[e.url]
      // A verdict is only about the URL it was recorded against: if the entry
      // now declares a different tarball, the old verdict says nothing.
      return !(v && v.tarball === e.tarball && v.ok === false)
    })
    .map((e) => [e.url, e.tarball]),
)
// Single source of truth, shared with the README generator (scripts/lib/entries.mjs).
const CAT_IDS = ENTRY_CAT_IDS

const ldSafe = (s) => s.replaceAll('<', '\\u003c')
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// ── advertising ─────────────────────────────────────────────────────────────
// One AdSense head tag, gated behind a build variable. Unset — the default —
// emits nothing at all, so an unconfigured build is byte-identical to an
// ad-free one and no third-party script is requested.
//
// Auto ads decide placement from this tag alone, so there is no slot markup to
// write and no reserved height to get wrong. The publisher id is a `vars`
// entry rather than a secret because it ships in the HTML either way.
const ADSENSE_CLIENT = process.env.ADSENSE_CLIENT || ''
const adHead = () =>
  ADSENSE_CLIENT
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(ADSENSE_CLIENT)}" crossorigin="anonymous"></script>\n`
    : ''
// The token sits on its own line in every template, so the match takes the
// newline with it. Otherwise an unconfigured build leaves a blank line behind
// and "identical to an ad-free build" stops being literally true — which is
// the one claim about this feature worth being able to check by diffing.
const AD_HEAD_TOKEN = '__AD_HEAD__\n'

// Comments are deliberately opt-in. A half-configured widget would otherwise
// turn every detail page into a broken third-party request, so fail loudly only
// when a maintainer says it is ready to ship.
if (typeof COMMENTS.enabled !== 'boolean') throw new Error('site/comments.mjs: enabled must be true or false')
const commentsEnabled = COMMENTS.enabled
if (commentsEnabled) {
  for (const key of ['repo', 'repoId', 'category', 'categoryId']) {
    if (typeof COMMENTS[key] !== 'string' || !COMMENTS[key].trim()) {
      throw new Error(`site/comments.mjs: ${key} is required while comments are enabled`)
    }
  }
  if (!/^[^/\s]+\/[^/\s]+$/.test(COMMENTS.repo)) {
    throw new Error('site/comments.mjs: repo must be an owner/repository pair')
  }
}

const dupes = []
function parseReadme(loc) {
  const text = fs.readFileSync(loc.readme, 'utf8')
  const out = new Map() // url -> {name, url, desc, cat}
  let cat = null
  // A checkout with core.autocrlf leaves a trailing \r on every split line;
  // regexes below intentionally use $ and would otherwise parse zero entries.
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/^#{2,3} (.+)$/)
    if (h) {
      cat = CAT_IDS.find((id) => h[1].includes(loc.categories[id])) ?? null
      continue
    }
    const m = line.match(/^- \[(.+?)\]\((https:\/\/github\.com\/[^)]+)\) ([—-]) (.+)$/)
    if (m && cat) {
      // A Map would silently swallow a repeat, and a stale fork's diff can
      // re-add entries that are already listed — report instead of dedupe.
      if (out.has(m[2])) dupes.push(`${loc.readme} lists ${m[2]} twice`)
      out.set(m[2], { name: m[1], url: m[2], desc: m[4], cat, sep: m[3] })
    }
  }
  return out
}

// Join all locales on plugin URL; the default locale defines the roster.
const parsed = LOCALES.map((loc) => ({ loc, entries: parseReadme(loc) }))
const [base, ...others] = parsed
const entries = []
let parityBroken = false
for (const d of dupes) { console.error(d); parityBroken = true }
// Each language declares its own list-item separator: awesome-lint wants a
// hyphen in English, while a hyphen between Chinese words reads as punctuation.
// Contributors mix them up constantly, so make it a build failure.
for (const { loc, entries: map } of parsed)
  for (const [url, e] of map)
    if (e.sep !== loc.sep) {
      console.error(`${loc.readme} separates ${url} with "${e.sep}" — this file uses "${loc.sep}"`)
      parityBroken = true
    }
for (const [url, e] of base.entries) {
  const descs = { [base.loc.code]: e.desc }
  let ok = true
  for (const { loc, entries: map } of others) {
    const t = map.get(url)
    if (!t) { console.error(`${loc.readme} missing: ${url}`); ok = false; parityBroken = true; break }
    // Categories must agree too. The site takes them from the base locale, so a
    // translated file can drift under the wrong heading and stay invisible to
    // both the build and a URL-only parity check — that is how #343 happened.
    if (t.cat !== e.cat) {
      console.error(`${loc.readme} files ${url} under "${loc.categories[t.cat]}" but ${base.loc.readme} has it under "${base.loc.categories[e.cat]}"`)
      parityBroken = true
    }
    descs[loc.code] = t.desc
  }
  if (ok) entries.push({ name: e.name, url: e.url, cat: e.cat, owner: url.split('/')[3], descs })
}
for (const { loc, entries: map } of others)
  for (const url of map.keys())
    if (!base.entries.has(url)) { console.error(`${loc.readme} has an entry missing from ${base.loc.readme}: ${url}`); parityBroken = true }
if (parityBroken) {
  console.error('README locale parity broken — fix the language files; refusing to build (a silent drop would delist and delete pages).')
  process.exit(1)
}
console.log(`${entries.length} entries parsed across ${LOCALES.length} locales`)

const ordered = CAT_IDS.flatMap((id) => entries.filter((e) => e.cat === id))
const N = ordered.length

// Added dates. data/added-dates.json is a frozen, human-owned baseline: it
// pins the dates published before 2026-08-15 and carries manual migrations
// (an entry repointed to a new URL keeps its original date). Anything not in
// it derives from git history — an entry's date is the commit date of the
// commit that first added its line to the default-locale README. Nothing is
// ever written back; git history is the ledger.
const dates = fs.existsSync(DATES_FILE) ? JSON.parse(fs.readFileSync(DATES_FILE, 'utf8')) : {}
const npmMap = fs.existsSync(NPM_MAP_FILE) ? JSON.parse(fs.readFileSync(NPM_MAP_FILE, 'utf8')) : {}

// The plugin market index (format 1) that hosts read as a market source.
// Built here rather than in a second pass so the page can tell whether THIS
// deploy actually carries one: a push build restores the probe cache, and a
// cache from before the publish-time field existed lists nothing — in that
// case the panel is left out instead of advertising a URL that 404s.
const builtIndex = buildMarketIndex({ entries: readEntries(), npmMap, locales: LOCALES, origin: ORIGIN })
const indexBuilt = builtIndex.index.plugins.length > 0
// Minified, not pretty: the host that reads this has a fixed 15 s fetch
// timeout (dsh 0.2.1 `fetchTimeoutMs`), and one-space indentation added 25%
// to a document already close to that budget on slow networks.
if (indexBuilt) fs.writeFileSync('docs/index.json', JSON.stringify(builtIndex.index) + '\n')
{
  const { index, skipped } = builtIndex
  const unpublished = skipped.noNpm + skipped.noVersion
  console.log(`index: ${index.plugins.length} listed (${unpublished} entries have no npm package or version yet${skipped.noPublishTime > 0 ? `, ${skipped.noPublishTime} await a publish-time probe` : ''})`)
}
const starsMap = fs.existsSync('data/stars.json') ? JSON.parse(fs.readFileSync('data/stars.json', 'utf8')) : {}
const releasesMap = fs.existsSync('data/releases.json') ? JSON.parse(fs.readFileSync('data/releases.json', 'utf8')) : {}
// Missing (not yet bootstrapped, or an entry with no npm package) is a
// normal, permanent state for most entries — unlike stars.json, absence
// here needs no publish-blocking floor of its own: probe-downloads.mjs
// already refuses to WRITE the file on a bad run, so whatever is on disk is
// the last known-good result, or nothing yet.
const downloadsMap = fs.existsSync('data/downloads.json') ? JSON.parse(fs.readFileSync('data/downloads.json', 'utf8')) : {}
// Capability disclosure (#401), from probe-capabilities.mjs. An entry absent
// here was NOT scanned — the surfaces print that as 未检出, never as clean.
const capabilitiesMap = fs.existsSync('data/capabilities.json') ? JSON.parse(fs.readFileSync('data/capabilities.json', 'utf8')) : {}

// Publishing is the last chance to notice that a data file arrived empty, and
// the only one that matters to consumers: docs/ is deployed straight to Pages,
// so a bad build replaces the good one and downstream clients read whatever it
// contains. On 2026-08-18 plugins.json went out with `stars: null` for all
// 1,362 entries (#1673) because probe-stars.mjs was handed an exhausted API
// quota and a cold cache at the same time, wrote {}, and nothing between it and
// the deploy asked whether that was plausible.
//
// A floor, not an exact match: entries added since the last probe legitimately
// have no star count yet, and a repository that 404s never will. Losing more
// than a third of them at once is not attrition, it is a broken probe — and
// keeping yesterday's stars live beats publishing nulls, because a stale number
// degrades gracefully and a null does not.
// Only on the publishing path. pr-check.yml also runs this build — for locale
// parity, date derivation and template validation — with no intention of
// deploying, and there a missing data/stars.json would fail every contributor's
// PR with a message about publishing that has nothing to do with their
// submission. A guard that blocks people for our own infrastructure's state is
// the failure mode this repository has spent the day removing, so it is opt-out
// by the caller rather than inferred from whether the file happens to be there.
const STARS_MIN_COVERAGE = 0.66
const starsHave = ordered.filter((e) => typeof starsMap[e.url]?.stars === 'number').length
if (process.env.SKIP_PUBLISH_CHECKS !== '1' && ordered.length && starsHave / ordered.length < STARS_MIN_COVERAGE) {
  const pct = ((starsHave / ordered.length) * 100).toFixed(1)
  throw new Error(
    `refusing to publish: only ${starsHave}/${ordered.length} entries (${pct}%) have a star count, below the ${STARS_MIN_COVERAGE * 100}% floor.\n`
    + 'data/stars.json is empty or truncated — almost always probe-stars.mjs hitting an exhausted\n'
    + 'GitHub API quota on a cold cache. The previous deploy stays live, which is the point.\n'
    + 'Re-run once the hourly quota resets; PROBE_ALL=1 forces a full refresh.',
  )
}
if (ordered.some((e) => !dates[e.url])) {
  const log = execSync(`git log --reverse --date-order --format=%x01%cI -p -- ${LOCALES[0].readme}`,
    { encoding: 'utf8', maxBuffer: 1 << 28 })
  // A `+` line is not by itself evidence of an addition. Editing an entry's
  // description rewrites its README line, and the regeneration that follows
  // shows the same URL as a removal AND a re-addition in one commit. When that
  // rewritten line happens to be the first one the log ever shows, the entry
  // gets dated to its last wording change.
  //
  // It happens whenever the original line arrived in a merge commit, whose diff
  // `git log -p` does not emit — so the next REWRITE is the first visible `+`.
  // Which means the bug fires precisely when a maintainer is working: merging a
  // description update re-dates the entry it just touched. Measured on
  // 2026-09-15, two entries moved to that day within one session
  // (siyuan-codex-bridge 09-11 → 09-15, thinking-token-stat 09-06 → 09-15).
  //
  // So a commit that both removes and re-adds a URL is a MODIFICATION and may
  // not claim the date; the entry is left for the yml ledger below, which knows
  // when the entry's own file first appeared. Deliberately narrow: entries whose
  // first visible `+` is a plain addition keep the value they already had
  // published, even where the yml ledger would say something earlier.
  const LINE = /^(-|\+)- \[[^\]]+\]\((https:\/\/github\.com\/[^)]+)\)\s*[-—]\s/
  let cur = null
  // Within one commit's diff the `-` and its `+` can appear in either order, so
  // both sides are collected first and judged once the commit ends.
  let addedHere = new Set()
  let removedHere = new Set()
  const rewritten = new Set() // urls whose assigned commit was a rewrite
  const flush = () => {
    for (const url of addedHere) {
      if (dates[url]) continue
      dates[url] = cur
      // Only when THIS commit supplied the date does its being a rewrite
      // matter. A rewrite that lands after a genuine addition changes nothing,
      // and flagging it would drag correct dates backwards.
      if (removedHere.has(url)) rewritten.add(url)
    }
    addedHere = new Set()
    removedHere = new Set()
  }
  for (const line of log.split('\n')) {
    if (line.startsWith('\x01')) {
      flush()
      cur = new Date(line.slice(1).trim()).toISOString()
      continue
    }
    const m = line.match(LINE)
    if (!m) continue
    if (m[1] === '-') removedHere.add(m[2])
    else addedHere.add(m[2])
  }
  flush()
  // One `--name-only` pass builds the whole yml ledger, rather than a `git log`
  // per entry, so the fallback below costs ~1.4s instead of minutes.
  const ymlLog = execSync(
    'git log --diff-merges=first-parent --diff-filter=A --format=%x01%cI --name-only -- data/plugins/',
    { encoding: 'utf8', maxBuffer: 1 << 28 },
  )
  const ymlAdded = new Map()
  let ymlCur = null
  for (const line of ymlLog.split('\n')) {
    if (line.startsWith('\x01')) { ymlCur = new Date(line.slice(1).trim()).toISOString(); continue }
    // Newest → oldest, so later assignments overwrite earlier ones and the map
    // settles on each file's oldest addition.
    if (line.startsWith('data/plugins/')) ymlAdded.set(line, ymlCur)
  }
  // Only the rewritten ones consult it here — the rest keep whatever the README
  // pass gave them, including the ~120 entries where the yml ledger would say
  // something a day or two earlier. Those dates are already published, and
  // re-dating them is a decision about published data, not a bug fix. This pass
  // repairs the regression; it does not re-adjudicate the back catalogue.
  for (const url of rewritten) {
    const y = ymlAdded.get(entryFiles[url])
    if (y && y < dates[url]) dates[url] = y
  }
  // Second source: the entry's own file under data/plugins/. The README line
  // used to be the only ledger because the README was the only thing a
  // submission touched. Since sync-readme.yml took over generation, a PR
  // carries just the yml and the README line is written by a bot commit
  // seconds after the merge — so during pr-check the line has no history at
  // all, and after the merge its history is the bot's, not the author's.
  //
  // The yml is the better ledger anyway: one file per entry, added exactly
  // once, never rewritten by a neighbour's regeneration. README history stays
  // FIRST so that every date published before this change keeps the value it
  // already had; this only fills in what that pass could not.
  let stillUndated = ordered.filter((e) => !dates[e.url])
  if (stillUndated.length) {
    for (const e of stillUndated) {
      const file = entryFiles[e.url]
      if (!file) continue
      try {
        // Oldest "added" commit for that path. Not `-1`, which git applies
        // before --reverse and would hand back the newest instead.
        // A canonical filename can first appear in a merge, whose diff the
        // default log hides: `--diff-filter=A` cannot match a merge because
        // git computes no diff for one unless asked. Merging #2662 renamed its
        // three entry files to match their urls and regenerated their README
        // lines inside the merge, so the files exist under those names in
        // neither parent and the README pass above is blind to them too. Both
        // ledgers came up empty and the build refused to run — correctly,
        // since stamping "now" would make dates flap — which took main's site
        // build down for four days and turned 130 unrelated pull requests red
        // on a step no author controls.
        //
        // Diagnosed independently, before the maintainer got to it, in #4708,
        // #4709, #4786, #4821 and #4871; #4821 named the cause down to the
        // three renamed entries. The lookup itself now lives in
        // lib/added-dates.mjs so #4756's regression tests can drive it —
        // this path had no test at all when it took the site down.
        const iso = firstAddedDate(file)
        if (iso) dates[e.url] = iso
      } catch { /* not committed yet — falls through to the error below */ }
    }
    stillUndated = ordered.filter((e) => !dates[e.url])
  }
  if (stillUndated.length) {
    // reachable only from a shallow clone or a genuinely uncommitted entry —
    // stamping "now" here would make the output flap between runs
    console.error(`no added-date derivable for: ${stillUndated.map((e) => e.url).join(', ')}`)
    console.error('need full git history (fetch-depth: 0) and committed entries — refusing to build')
    process.exit(1)
  }
}
const isoTs = (s) => (s.includes('T') ? s : s + 'T00:00:00Z')
for (const e of ordered) { e.addedAt = dates[e.url]; e.added = e.addedAt.slice(0, 10) }

// Optional per-entry screenshots (data/screenshots.json): keyed by the entry
// URL like added-dates.json; values are image URLs surfaced by storefronts
// (dsh-market #61: AppStore-style screenshots on the detail view). Validated
// here so a bad submission fails the PR check: keys must match a listed
// entry, and images must live on GitHub's own hosting — a third-party image
// host would let a list PR plant a tracking pixel in every storefront
// user's browser.
const SCREENSHOT_HOSTS = new Set([
  'raw.githubusercontent.com',
  'user-images.githubusercontent.com',
  'camo.githubusercontent.com',
  'github.com',
])
const shotsMap = fs.existsSync(SCREENSHOTS_FILE) ? JSON.parse(fs.readFileSync(SCREENSHOTS_FILE, 'utf8')) : {}
{
  const listed = new Set(ordered.map((e) => e.url))
  let shotsBroken = false
  const complain = (msg) => { console.error(`${SCREENSHOTS_FILE}: ${msg}`); shotsBroken = true }
  for (const [key, value] of Object.entries(shotsMap)) {
    if (!listed.has(key)) complain(`"${key}" is not a listed entry URL (keys must match the README entry link exactly)`)
    if (!Array.isArray(value) || value.length === 0 || value.length > 8 || value.some((s) => typeof s !== 'string')) {
      complain(`"${key}" must map to an array of 1-8 image URL strings`)
      continue
    }
    for (const shot of value) {
      let parsed = null
      try { parsed = new URL(shot) } catch { /* complain below */ }
      if (parsed === null || parsed.protocol !== 'https:' || !SCREENSHOT_HOSTS.has(parsed.hostname)) {
        complain(`"${key}": images must be https URLs on GitHub hosting (${[...SCREENSHOT_HOSTS].join(' / ')}), got: ${shot}`)
      }
    }
  }
  if (shotsBroken) process.exit(1)
}

// Everything above checks the shape of a screenshot URL and the host it points
// at. Nothing there asks whether the image is actually served, so a 404 passed
// the PR check, passed the gate, merged, and shipped as a broken picture in
// every storefront — 41 of 773 were in that state when the probe first ran.
// probe-screenshots.mjs asks; this drops what it found gone.
//
// Absent verdict means live, deliberately: a URL the probe never reached (5xx,
// throttle, or a run that did not happen) must keep publishing. Only a recorded
// `ok: false` — which the probe writes for 404/410 alone — removes an image.
// An entry whose shots all die loses the field entirely rather than shipping an
// empty array, which is the state every entry had before screenshots existed.
//
// Declared outside the block because publishing needs the same map: it carries
// the ETag each image answered with, which becomes the URL's `v` parameter.
const LIVE_FILE = 'data/screenshots-live.json'
const verdicts = fs.existsSync(LIVE_FILE) ? JSON.parse(fs.readFileSync(LIVE_FILE, 'utf8')) : {}
{
  // The author's own repository wins. probe-screenshots.mjs reads
  // `screenshots.json` from beside the plugin's package.json and resolves it to
  // absolute URLs here; data/screenshots.json above is what every entry that
  // predates the convention still uses. An author who adopts the file becomes
  // the single source for their own entry — their key in the legacy file is
  // then redundant and prune-legacy-screenshots.mjs removes it, so the old file
  // drains rather than growing a second, competing copy of the same data.
  const DECLARED_FILE = 'data/screenshots-declared.json'
  const declaredMap = fs.existsSync(DECLARED_FILE) ? JSON.parse(fs.readFileSync(DECLARED_FILE, 'utf8')) : {}
  let adopted = 0
  for (const [key, list] of Object.entries(declaredMap)) {
    if (!Array.isArray(list) || !list.length) continue
    if (shotsMap[key] !== undefined) adopted++
    shotsMap[key] = list
  }
  if (Object.keys(declaredMap).length) {
    console.log(`screenshots: ${Object.keys(declaredMap).length} entry/entries declare their own (${adopted} superseding ${SCREENSHOTS_FILE})`)
  }

  let dropped = 0
  for (const [key, list] of Object.entries(shotsMap)) {
    if (!Array.isArray(list)) continue
    const live = list.filter((shot) => verdicts[shot]?.ok !== false)
    dropped += list.length - live.length
    if (live.length) shotsMap[key] = live
    else delete shotsMap[key]
  }
  if (dropped) console.log(`screenshots: dropped ${dropped} image(s) confirmed 404/410 by probe-screenshots.mjs`)
}

function releaseTarballCmd(tarball) {
  // The DSH profile is itself a pnpm workspace root.
  return tarball ? `dsh plugin --profile web add -w "${tarball}"` : null
}

// derive repo/subdir install specs and the detail-page slug once
for (const e of ordered) {
  const repoPath = e.url.replace('https://github.com/', '')
  e.repo = repoPath.split('/').slice(0, 2).join('/')
  e.sub = repoPath.includes('/tree/') ? repoPath.split('/tree/')[1].replace(/^[^/]+\//, '') : null
  e.cmdGit = e.sub
    ? `dsh plugin --profile web add github:${e.repo}#path:/${e.sub}`
    : `dsh plugin --profile web add github:${e.repo}`
  e.npm = npmMap[e.url]?.npm ?? null
  // Optional author-declared prebuilt release tarball (data/plugins/*.yml).
  // Some plugins ship only a built tarball and are not installable from
  // source at all, so `github:owner/repo` would hand users a broken command.
  e.tarball = tarballMap[e.url] ?? null
  e.cmdTarball = releaseTarballCmd(e.tarball)
  e.stars = starsMap[e.url]?.stars ?? null
  e.releaseMetadata = releaseMetadataFor(e, releasesMap[e.url])
  // Last-30-days npm downloads (probe-downloads.mjs), null for the ~60% of
  // entries with no npm package at all — a coverage gap, not a zero.
  // Consumers must tell "not published" apart from "published, unused".
  e.downloads = downloadsMap[e.url]?.downloads ?? null
  e.capabilities = capabilitiesMap[e.url]?.capabilities ?? null
  e.capabilityRedLines = capabilitiesMap[e.url]?.redLines ?? null
  e.capabilityCheckedAt = capabilitiesMap[e.url]?.scannedAt ?? null
  // registry dist-tags.latest from probe-npm.mjs. null when not on npm, OR
  // when probed but no latest tag was available. A published row whose map
  // entry still lacks the `version` key has not been backfilled yet — after
  // backfill the key is always present (string or null). Consumers: prefer
  // `npm` for "on the registry"; treat missing/null version as "unknown",
  // not as "github-only".
  // Surfaced for dsh-market's discover list (dsh-market#348).
  e.version = e.npm ? (npmMap[e.url]?.version ?? null) : (e.releaseMetadata.releaseManifest?.version ?? null)
  // The detail-page path, the sitemap entry and the comment term all read
  // this one derivation (scripts/lib/terms.mjs): the term is the join key a
  // plugin's discussion is filed under, and it has to match the path the
  // pages are published at, character for character.
  e.slug = slugOf(e.url)
}

const hreflangs = [
  ...LOCALES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${l.urlPath}">`),
  `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].urlPath}">`,
].join('\n')

// Cap ItemList JSON-LD to the top 50 download-ranked entries while keeping the
// true total in numberOfItems. Serializing all 15,000+ plugins inline inflated
// homepage HTML to >2.1 MB and pushed the AdSense <script> tag past Google's
// verification scan budget.
const JSONLD_TOP = 50
const snapshotDate = [...ordered].map((e) => e.added).sort().pop()
const datasetJsonld = (url) => ({
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: 'Awesome DSH Plugin — Audited DeepSeek Harness Plugin Catalog',
  description: `Open, continuously audited catalog of ${N} DeepSeek Harness (dsh) plugins with verified npm mappings, 30-day downloads, GitHub stars, and static capability scan metadata.`,
  url,
  dateModified: snapshotDate,
  license: 'https://creativecommons.org/publicdomain/zero/1.0/',
  creator: { '@type': 'Organization', name: 'Awesome DSH Plugin', url: ORIGIN },
  distribution: {
    '@type': 'DataDownload',
    encodingFormat: 'application/json',
    contentUrl: `${ORIGIN}/plugins.json`,
  },
})
const jsonld = (url) => JSON.stringify([{
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Awesome DSH Plugin',
  url,
  numberOfItems: N,
  itemListElement: ranked(null).slice(0, JSONLD_TOP).map((e, i) => ({ '@type': 'ListItem', position: i + 1, name: e.name, url: e.url })),
}, datasetJsonld(url)])

// Thousands separators, en-US in both locales on purpose: the number is a
// count, not prose, and letting it follow the locale would make the two
// READMEs' generated pages differ by separator alone on every rebuild.
const fmtNum = (n) => n.toLocaleString('en-US')

// Default order for the card grid: downloads first, then everything with no
// npm package at all, ranked among themselves by stars.
//
// `downloads == null` means "not published to npm", NOT "published and never
// installed" — see where e.downloads is assigned. Coercing it to 0 would sort
// 55% of the list as if it had been measured and found unused, and would put a
// widely-starred GitHub-only plugin below an npm package with three installs.
// So nulls are partitioned to the back and ordered by the signal they do have.
//
// The in-page `sort=dl` comparator in site/template.html must stay equivalent
// to this: it is the same ordering, recomputed client-side. If they drift, the
// first paint reshuffles on load for everyone with JS.
const byDownloads = (a, b) => {
  const ad = a.downloads, bd = b.downloads
  if ((ad == null) !== (bd == null)) return ad == null ? 1 : -1
  if (ad != null && bd != null && ad !== bd) return bd - ad
  return (b.stars ?? -1) - (a.stars ?? -1)
}

// The HTML grid is only the first screen (#6105). Mounting every card made a
// ~7.6 MB document and froze low-end browsers; the rest of the list is windowed
// at runtime from catalog.json. No-JS visitors still get this slice, in the
// same order the full grid uses.
const FALLBACK_CARDS = 24

function ranked(only) {
  return ordered.filter((e) => !only || e.cat === only).slice().sort(byDownloads)
}

// Match the detail page: prefer a verified npm package, then the declared
// prebuilt tarball, and use Git only when neither is available. Both static
// cards and the virtual catalog use this function.
function cardCmd(e) {
  return e.npm ? `dsh plugin --profile web add ${e.npm}` : (e.cmdTarball ?? e.cmdGit)
}

// download-ranked card grid; `only` limits to one category (category pages).
// `limit` is the no-JS / first-paint slice. Omit it and the grid is the whole list.
function buildRows(loc, only, limit) {
  const group = ranked(only)
  const rows = limit ? group.slice(0, limit) : group
  return rows.map((e) => {
    const cmd = cardCmd(e)
    const short = shortName(e.name)
    // data-* carry what the in-page sort and filters need. Absent attribute,
    // not a zero: `downloads` is null for entries with no npm package at all,
    // and `data-dl="0"` would rank them alongside a published package nobody
    // installs. The client reads presence, so omitting is the encoding.
    const attrs = [
      `data-slug="${esc(e.slug)}"`,
      `data-cat="${e.cat}"`,
      e.downloads != null ? `data-dl="${e.downloads}"` : '',
      e.stars != null ? `data-stars="${e.stars}"` : '',
      `data-added="${e.added}"`,
      e.npm ? 'data-npm="1"' : '',
      `data-name="${esc(short.toLowerCase())}"`,
    ].filter(Boolean).join(' ')
    return `    <li class="card" ${attrs}>
      <div class="top">
        <h3><a href="${loc.urlPath}p/${slugHref(e.slug)}/" translate="no"><span class="owner">${esc(e.owner)}/</span>${esc(short)}</a></h3>
        ${e.stars != null ? `<span class="stars" translate="no">${e.stars}</span>` : ''}
        ${e.downloads != null ? `<span class="dl" translate="no" title="${loc.strings.P_DOWNLOADS}">${fmtNum(e.downloads)}</span>` : ''}
      </div>
      <a class="desc-link" href="${loc.urlPath}p/${slugHref(e.slug)}/" tabindex="-1"><p>${esc(e.descs[loc.code])}</p></a>
      <div class="foot">
        <a class="tag" href="${loc.urlPath}${e.cat}/">${loc.categories[e.cat]}</a>
        <button type="button" class="stack-btn" data-stack="${esc(e.slug)}" aria-pressed="false">${loc.strings.STACK_ADD}</button>
        <details class="inst">
          <summary aria-haspopup="menu">${loc.strings.INSTALL_BTN} ▾</summary>
          <div class="menu" role="menu">
            <button type="button" role="menuitem" data-cmd="dsh plugin --profile web add dshmarket"><b>${loc.strings.MENU_MARKET}</b><small>${loc.strings.MENU_MARKET_HINT}</small></button>
            <div class="mi-cli">
              <b>${loc.strings.MENU_CLI}</b>
              <span class="cli" translate="no"><input readonly value="${esc(cmd)}" aria-label="${loc.COPY_LABEL}" spellcheck="false"><button class="copy" type="button" data-cmd="${esc(cmd)}" aria-label="${loc.COPY_LABEL}">${loc.COPY_TEXT}</button></span>
            </div>
          </div>
        </details>
      </div>
    </li>`
  }).join('\n\n')
}

// The bare plugin name, without the "owner/" the READMEs carry for human
// disambiguation. Titles lead with this: nobody searches the owner prefix,
// and it costs a dozen characters of a budget that truncates around sixty.
const shortName = (name) => (name.includes('/') ? name.slice(name.indexOf('/') + 1) : name)

// One catalog per page. The homepage needs every category because its chips
// filter in place; a category page only needs its own rows. Sharing the full
// file made a small category download the whole list (~2 MB) to throw most of
// it away. Card-chrome strings travel with the file: they are locale-specific
// and must not be interpolated into the page script, where an apostrophe
// would break the string.
function catalogPayload(loc, only) {
  return {
    install: loc.strings.INSTALL_BTN,
    market: loc.strings.MENU_MARKET,
    marketHint: loc.strings.MENU_MARKET_HINT,
    cli: loc.strings.MENU_CLI,
    copy: loc.COPY_TEXT,
    copyLabel: loc.COPY_LABEL,
    dlTitle: loc.strings.P_DOWNLOADS,
    items: ranked(only).map((e) => {
      const short = shortName(e.name)
      return {
        cat: e.cat,
        tag: loc.categories[e.cat],
        dl: e.downloads,
        stars: e.stars,
        added: e.added,
        npm: e.npm ? 1 : 0,
        name: short.toLowerCase(),
        owner: e.owner,
        short,
        slug: e.slug,
        desc: e.descs[loc.code] || '',
        cmd: cardCmd(e),
        href: `${loc.urlPath}p/${slugHref(e.slug)}/`,
      }
    }),
  }
}

// The query pins the CDN copy to this build. Pages caches the HTML briefly;
// an unhashed catalog.json would keep serving the previous list after a deploy.
function catalogHref(path, json) {
  const v = createHash('sha256').update(json).digest('hex').slice(0, 8)
  return `${path}?v=${v}`
}

// Highest-starred entries in a category, for its meta description. Stars come
// from a probe that only runs in CI, so a local build ranks by list order
// instead — the names still differ per category, which is the point.
function catTop(id, loc, n = 3) {
  const names = ordered
    .filter((e) => e.cat === id)
    .slice()
    .sort((a, b) => (b.stars ?? -1) - (a.stars ?? -1))
    .slice(0, n)
    .map((e) => shortName(e.name))
  if (names.length <= 1) return names[0] ?? ''
  const sep = loc.code === 'zh' ? '、' : ', '
  return names.join(sep)
}

function buildChips(loc) {
  return [
    `      <button class="chip active" type="button" data-cat="all">${loc.strings.ALL} <small>${N}</small></button>`,
    ...CAT_IDS.map((id) => {
      const n = ordered.filter((e) => e.cat === id).length
      return `      <button class="chip" type="button" data-cat="${id}">${loc.categories[id]} <small>${n}</small></button>`
    }),
  ].join('\n')
}

function buildChipLinks(loc, activeId) {
  return [
    `      <a class="chip${activeId ? '' : ' active'}" href="${loc.urlPath}">${loc.strings.ALL} <small>${N}</small></a>`,
    ...CAT_IDS.map((id) => {
      const n = ordered.filter((e) => e.cat === id).length
      return `      <a class="chip${id === activeId ? ' active' : ''}" href="${loc.urlPath}${id}/">${loc.categories[id]} <small>${n}</small></a>`
    }),
  ].join('\n')
}

function localeLinks(current) {
  return LOCALES.filter((l) => l.code !== current.code)
    .map((l) => `<a class="lang-btn" href="${l.urlPath}" hreflang="${l.code}" rel="alternate">${l.label}</a>`)
    .join('\n        ')
}

function langRedirect(current) {
  const cases = LOCALES.filter((l) => l.code !== current.code)
    .map((l) => `if(v==='${l.code}'){p.delete('lang');location.replace('${l.urlPath}'+(p.size?'?'+p:''))}`)
    .join('else ')
  return `\n<script>{const p=new URLSearchParams(location.search);const v=p.get('lang');${cases}}</script>`
}

const INDEX_LINE = `    <div class="indexline">
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M8 13l2 2 4-4"/></svg>
      <span class="lead">__T_INDEX_LEAD__ <code translate="no">cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json</code></span>
      <button class="copy" type="button" data-cmd="https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json">__T_INDEX_COPY__</button>
    </div>`


const FEATURED_GUIDE_SLUGS = [
  'best-dsh-plugins-2026',
  'dsh-route-admission-and-023-migration',
  'dsh-plugin-security-model',
  'curated-starter-stacks',
]

// Live audited GEO data blocks injected into editorial guides at build time so
// third-party structured tables, methodology, and timestamps never go stale.
const pct = (part, whole) => (whole > 0 ? `${((part * 100) / whole).toFixed(1)}%` : '0.0%')
function buildLiveEcosystemStatsTable(loc) {
  const npmCnt = ordered.filter((e) => e.npm).length
  const tgzCnt = ordered.filter((e) => !e.npm && e.tarball).length
  const ghCnt = N - npmCnt - tgzCnt
  const scannedEntries = ordered.filter((e) => capabilitiesMap[e.url] !== undefined)
  const scannedCnt = scannedEntries.length
  const capCount = (cap) => scannedEntries.filter((e) => capabilitiesMap[e.url].capabilities.includes(cap)).length
  const isZh = loc.code === 'zh'
  const rows = [
    [isZh ? '目录总收录插件' : 'Total audited plugins', fmtNum(N), '100%'],
    [isZh ? '已校验 npm 预构建包' : 'Verified npm packages', fmtNum(npmCnt), pct(npmCnt, N)],
    [isZh ? 'Release 预构建压缩包（无 npm）' : 'Prebuilt Release tarballs (no npm)', fmtNum(tgzCnt), pct(tgzCnt, N)],
    [isZh ? 'GitHub 仓库源码安装' : 'GitHub repository source', fmtNum(ghCnt), pct(ghCnt, N)],
    [isZh ? '已完成静态能力扫描' : 'Statically scanned for capabilities', fmtNum(scannedCnt), pct(scannedCnt, N)],
    [isZh ? '已扫描中含网络访问（network）' : 'Scanned plugins with network access', fmtNum(capCount('network')), pct(capCount('network'), scannedCnt)],
    [isZh ? '已扫描中含文件写入（fs-write）' : 'Scanned plugins with file writes', fmtNum(capCount('fs-write')), pct(capCount('fs-write'), scannedCnt)],
    [isZh ? '已扫描中含命令执行（shell）' : 'Scanned plugins with shell commands', fmtNum(capCount('shell')), pct(capCount('shell'), scannedCnt)],
    [isZh ? '已扫描中涉及凭据/密钥路径（credentials）' : 'Scanned plugins referencing credentials', fmtNum(capCount('credentials')), pct(capCount('credentials'), scannedCnt)],
  ]
  const stamp = esc(loc.strings.GUIDE_DATA_NOTE.replace('{DATE}', snapshotDate).replace('{N}', fmtNum(N)))
  return `<div class="data-table-wrap"><table>
  <thead><tr><th>${isZh ? '审计维度' : 'Audited metric'}</th><th>${isZh ? '插件数量' : 'Plugins'}</th><th>${isZh ? '占比' : 'Share'}</th></tr></thead>
  <tbody>
${rows.map(([k, v, p]) => `    <tr><td>${k}</td><td><strong>${v}</strong></td><td>${p}</td></tr>`).join('\n')}
  </tbody>
</table></div>
<p class="data-stamp">${stamp}</p>`
}

function buildLiveCategoryBenchmarkTable(loc) {
  const isZh = loc.code === 'zh'
  const rows = CAT_IDS.map((id) => {
    const list = ranked(id)
    if (!list.length) return ''
    const npmCnt = list.filter((e) => e.npm).length
    const top = list[0]
    const catHref = `${loc.urlPath}${id}/`
    const topHref = `${loc.urlPath}p/${slugHref(top.slug)}/`
    return `    <tr><td><a href="${catHref}">${esc(loc.categories[id])}</a></td><td><strong>${fmtNum(list.length)}</strong></td><td>${pct(npmCnt, list.length)}</td><td><a href="${topHref}" translate="no">${esc(top.name)}</a></td></tr>`
  }).filter(Boolean)
  const stamp = esc(loc.strings.GUIDE_DATA_NOTE.replace('{DATE}', snapshotDate).replace('{N}', fmtNum(N)))
  return `<div class="data-table-wrap"><table>
  <thead><tr><th>${isZh ? '分类' : 'Category'}</th><th>${isZh ? '收录数' : 'Listed'}</th><th>${isZh ? 'npm 覆盖率' : 'npm share'}</th><th>${isZh ? '代表高活跃条目' : 'Top audited entry'}</th></tr></thead>
  <tbody>
${rows.join('\n')}
  </tbody>
</table></div>
<p class="data-stamp">${stamp}</p>`
}

function buildLiveTopPlugins2026Table(loc) {
  const isZh = loc.code === 'zh'
  const flagships = [...FLAGSHIP_CATS]
  const rows = []
  for (const id of flagships) {
    const picks = ranked(id).slice(0, 3)
    for (const e of picks) {
      const dist = e.npm ? (isZh ? 'npm 预构建' : 'npm verified') : (e.tarball ? 'Release .tgz' : 'GitHub')
      const dl = e.downloads != null ? fmtNum(e.downloads) : '—'
      const st = e.stars != null ? `★ ${fmtNum(e.stars)}` : '—'
      rows.push(`    <tr><td><a href="${loc.urlPath}${id}/">${esc(loc.categories[id])}</a></td><td><a href="${loc.urlPath}p/${slugHref(e.slug)}/" translate="no"><strong>${esc(e.name)}</strong></a></td><td>${dist}</td><td>${dl}</td><td>${st}</td></tr>`)
    }
  }
  const stamp = esc(loc.strings.GUIDE_DATA_NOTE.replace('{DATE}', snapshotDate).replace('{N}', fmtNum(N)))
  return `<div class="data-table-wrap"><table>
  <thead><tr><th>${isZh ? '核心场景' : 'Workflow'}</th><th>${isZh ? '插件' : 'Plugin'}</th><th>${isZh ? '安装源' : 'Source'}</th><th>${isZh ? '30天下载' : '30d downloads'}</th><th>GitHub</th></tr></thead>
  <tbody>
${rows.join('\n')}
  </tbody>
</table></div>
<p class="data-stamp">${stamp}</p>`
}

function buildLiveStarterStackCtas(loc) {
  const isZh = loc.code === 'zh'
  const topSlug = (cat) => ranked(cat).find((e) => e.npm)?.slug ?? ranked(cat)[0]?.slug
  const stacks = [
    {
      label: isZh ? '打开「代码开发与评审」装机单 →' : 'Open Engineering & Code Review Stack →',
      cats: ['market', 'session', 'dev', 'memory'],
    },
    {
      label: isZh ? '打开「研究阅读与长文写作」装机单 →' : 'Open Research & Writing Stack →',
      cats: ['tools', 'docs', 'theme', 'session'],
    },
    {
      label: isZh ? '打开「后台自动化与通知」装机单 →' : 'Open Automation & Remote Stack →',
      cats: ['workflow', 'notify', 'ui'],
    },
  ]
  return `<p>${stacks.map((s) => {
    const slugs = [...new Set(s.cats.map(topSlug).filter(Boolean))]
    const href = `${loc.urlPath}?stack=${encodeURIComponent(slugs.join(','))}&stackOnly=1`
    return `<a class="stack-cta" href="${href}">${esc(s.label)}</a>`
  }).join('\n')}</p>`
}

function expandGuideBody(body, loc) {
  return body
    .replaceAll('{{LIVE_ECOSYSTEM_STATS_TABLE}}', () => buildLiveEcosystemStatsTable(loc))
    .replaceAll('{{LIVE_CATEGORY_BENCHMARK_TABLE}}', () => buildLiveCategoryBenchmarkTable(loc))
    .replaceAll('{{LIVE_TOP_PLUGINS_2026_TABLE}}', () => buildLiveTopPlugins2026Table(loc))
    .replaceAll('{{LIVE_STARTER_STACK_CTAS}}', () => buildLiveStarterStackCtas(loc))
}

function renderFaqSection(faqs, loc) {
  if (!faqs || !faqs.length) return ''
  return `<section class="faq-box" aria-labelledby="guide-faq-title">
  <h2 id="guide-faq-title">${esc(loc.strings.GUIDE_FAQ_TITLE)}</h2>
  <div class="faq-list">
${faqs.map((item) => `    <details class="faq-item"><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`).join('\n')}
  </div>
</section>`
}

function buildHomeEditorialBand(loc) {
  const featured = FEATURED_GUIDE_SLUGS
    .map((slug) => GUIDES.find((g) => g.slug === slug))
    .filter(Boolean)
  const cards = featured.map((g) => {
    const copy = g[loc.code]
    const href = `${loc.guidesPath}${g.slug}/`
    return `      <li>
        <span class="etag">${esc(g.tag[loc.code])}</span>
        <h3><a href="${href}">${esc(copy.title)}</a></h3>
        <p>${esc(copy.desc)}</p>
      </li>`
  }).join('\n')
  return `  <section class="editorial" aria-labelledby="editorial-home-title">
    <div class="editorial-head">
      <h2 id="editorial-home-title">${esc(loc.strings.HOME_GUIDES_TITLE)}</h2>
      <a class="all-link" href="${loc.guidesPath}">${esc(loc.strings.HOME_GUIDES_ALL)}</a>
    </div>
    <p>${esc(loc.strings.HOME_GUIDES_SUB)}</p>
    <ul class="editorial-grid">
${cards}
    </ul>
  </section>\n`
}

function buildCategoryEditorialBand(loc, id) {
  const intro = CATEGORY_INTROS[id]?.[loc.code]
  if (!intro) return ''
  return `  <section class="editorial" aria-labelledby="editorial-cat-title">
    <div class="editorial-head">
      <h2 id="editorial-cat-title">${esc(intro.heading)}</h2>
      <a class="all-link" href="${loc.guidesPath}">${esc(loc.strings.HOME_GUIDES_ALL)}</a>
    </div>
    ${intro.body}
  </section>\n`
}

const master = fs.readFileSync('site/template.html', 'utf8')

for (const loc of LOCALES) {
  const catalog = catalogPayload(loc)
  const catalogJson = JSON.stringify(catalog)
  const catalogUrl = catalogHref(loc.urlPath + 'catalog.json', catalogJson)
  let page = master
  page = page.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${ldSafe(jsonld(ORIGIN + loc.urlPath))}</script>`)
  page = page.replace(/(<ol class="dex" id="dex"[^>]*>)[\s\S]*?(<\/ol>)/, (m, a, b) => `${a}\n\n${buildRows(loc, null, FALLBACK_CARDS)}\n\n  ${b}`)
  page = page.replace(/(<div class="filters" id="filters">)[\s\S]*?(<\/div><!--\/filters-->)/, (m, a, b) => `${a}\n${buildChips(loc)}\n    ${b}`)
  page = page
    .replaceAll('__LANG__', () => loc.htmlLang)
    .replaceAll('__TITLE__', () => loc.TITLE)
    .replaceAll('__DESC__', () => loc.DESC.replace('{N}', N))
    .replaceAll('__ROBOTS__', () => '')
    .replaceAll('__URL__', () => ORIGIN + loc.urlPath)
    .replaceAll('__HREFLANGS__', () => hreflangs)
    .replaceAll('__OG_IMAGE__', () => ORIGIN + loc.og)
    .replaceAll('__LOCALE_LINKS__', () => localeLinks(loc))
    .replaceAll('__SEARCH_PH__', () => loc.SEARCH_PH)
    .replaceAll('__HOME__', () => loc.urlPath)
    .replaceAll('__GUIDES__', () => loc.guidesPath)
    .replaceAll('__ABOUT__', () => loc.aboutPath)
    .replaceAll('__PRIVACY__', () => loc.privacyPath)
    .replaceAll('__EDITORIAL_BAND__', () => buildHomeEditorialBand(loc))
    .replaceAll('__LANG_REDIRECT__', () => langRedirect(loc))
    .replaceAll('__FEED__', () => loc.feed)
    .replaceAll('__CATALOG__', () => catalogUrl)
    // Rendered server-side rather than left at 0 for the client to correct.
    // The counters sit inside the search bar and the line under the hero; going
    // from "0 / 0" to "2662 / 2662" on load widened both and reflowed the row
    // around them, which is what made #count the single largest contributor to
    // this site's CLS. The hero total is the full list. The search counter
    // starts at the baked slice so a no-JS visitor is not told every plugin is
    // on the page; the script rewrites it to the full total before first paint.
    .replaceAll('__INDEX_LINE__', () => indexBuilt ? INDEX_LINE : '')
    .replaceAll('__CARD_COUNT__', () => String(N))
    .replaceAll('__FALLBACK_COUNT__', () => String(Math.min(FALLBACK_CARDS, N)))
    .replaceAll(AD_HEAD_TOKEN, () => adHead())
  for (const [k, v] of Object.entries(loc.strings)) page = page.replaceAll(`__T_${k}__`, () => v)
  fs.mkdirSync(loc.out.split('/').slice(0, -1).join('/'), { recursive: true })
  fs.writeFileSync(loc.out, page)
  fs.writeFileSync(loc.out.replace(/index\.html$/, 'catalog.json'), catalogJson)
  console.log(`catalog ${loc.code}: ${catalog.items.length} items, ${(catalogJson.length / 1024).toFixed(0)} KB`)
}

// Category pages: /{cat}/ per locale
const catJsonld = (url, id) => {
  const list = ranked(id)
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Awesome DSH Plugin',
    url,
    numberOfItems: list.length,
    itemListElement: list.slice(0, JSONLD_TOP).map((e, i) => ({ '@type': 'ListItem', position: i + 1, name: e.name, url: e.url })),
  })
}
for (const loc of LOCALES) {
  const catBytes = []
  for (const id of CAT_IDS) {
    const n = ordered.filter((e) => e.cat === id).length
    if (!n) continue
    const flagship = FLAGSHIP_CATS.has(id)
    const catCatalog = catalogPayload(loc, id)
    const catCatalogJson = JSON.stringify(catCatalog)
    const catCatalogUrl = catalogHref(`${loc.urlPath}${id}/catalog.json`, catCatalogJson)
    const url = `${ORIGIN}${loc.urlPath}${id}/`
    const catHreflangs = [
      ...LOCALES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${l.urlPath}${id}/">`),
      `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].urlPath}${id}/">`,
    ].join('\n')
    let page = master
    page = page.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${ldSafe(catJsonld(url, id))}</script>`)
    page = page.replace('data-only=""', `data-only="${id}"`)
    page = page.replace(/(<ol class="dex" id="dex"[^>]*>)[\s\S]*?(<\/ol>)/, (m, a, b) => `${a}\n\n${buildRows(loc, id, FALLBACK_CARDS)}\n\n  ${b}`)
    page = page.replace(/(<div class="filters" id="filters">)[\s\S]*?(<\/div><!--\/filters-->)/, (m, a, b) => `${a}\n${buildChipLinks(loc, id)}\n    ${b}`)
    page = page
      .replaceAll('__LANG__', () => loc.htmlLang)
      .replaceAll('__TITLE__', () => esc(loc.CAT_TITLE.replace('{CAT}', loc.categories[id]).replace('{N}', n)))
      .replaceAll('__DESC__', () => esc(loc.CAT_DESC
        .replace('{CAT}', loc.categories[id])
        .replaceAll('{N}', n)
        .replace('{TOP}', catTop(id, loc))))
      .replaceAll('__ROBOTS__', () => (flagship ? '' : '<meta name="robots" content="noindex, follow">\n'))
      .replaceAll('__URL__', () => url)
      .replaceAll('__HREFLANGS__', () => catHreflangs)
      .replaceAll('__OG_IMAGE__', () => ORIGIN + loc.og)
      .replaceAll('__LOCALE_LINKS__', () => LOCALES.filter((l) => l.code !== loc.code).map((l) => `<a class="lang-btn" href="${l.urlPath}${id}/" hreflang="${l.code}" rel="alternate">${l.label}</a>`).join('\n        '))
      .replaceAll('__SEARCH_PH__', () => loc.SEARCH_PH)
      .replaceAll('__HOME__', () => loc.urlPath)
      .replaceAll('__GUIDES__', () => loc.guidesPath)
      .replaceAll('__ABOUT__', () => loc.aboutPath)
      .replaceAll('__PRIVACY__', () => loc.privacyPath)
      .replaceAll('__EDITORIAL_BAND__', () => (flagship ? buildCategoryEditorialBand(loc, id) : ''))
      .replaceAll('__LANG_REDIRECT__', () => '')
      .replaceAll('__FEED__', () => loc.feed)
      .replaceAll('__CATALOG__', () => catCatalogUrl)
      // A category page renders only its own rows, so its counters start from
      // that number, not the site total. See the index block for why these are
      // server-rendered. The search counter starts at the baked slice.
      .replaceAll('__INDEX_LINE__', () => indexBuilt ? INDEX_LINE : '')
      .replaceAll('__CARD_COUNT__', () => String(n))
      .replaceAll('__FALLBACK_COUNT__', () => String(Math.min(FALLBACK_CARDS, n)))
      .replaceAll(AD_HEAD_TOKEN, () => (flagship ? adHead() : ''))
    for (const [k, v] of Object.entries(loc.strings)) page = page.replaceAll(`__T_${k}__`, () => v)
    const outDir = loc.out.replace(/index\.html$/, '') + id
    fs.mkdirSync(outDir, { recursive: true })
    fs.writeFileSync(`${outDir}/index.html`, page)
    fs.writeFileSync(`${outDir}/catalog.json`, catCatalogJson)
    catBytes.push(catCatalogJson.length)
  }
  if (catBytes.length) {
    const min = Math.min(...catBytes)
    const max = Math.max(...catBytes)
    console.log(`category catalogs ${loc.code}: ${catBytes.length} files, ${(min / 1024).toFixed(0)}–${(max / 1024).toFixed(0)} KB`)
  }
}

// Prose pages: /privacy/ and /about/ per locale. The bodies are prose, not UI
// strings, so each lives in its own per-locale file (site/{privacy,about}.<code>.html)
// referenced from site/locales.mjs.
const privacyMaster = fs.readFileSync('site/privacy-template.html', 'utf8')
function renderProsePage(loc, { bodyFile, pagePath, title, desc, pathFor }) {
  if (!fs.existsSync(bodyFile)) {
    console.error(`${loc.readme}'s locale declares ${bodyFile}, which does not exist`)
    process.exit(1)
  }
  const url = ORIGIN + pagePath
  const pHreflangs = [
    ...LOCALES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${pathFor(l)}">`),
    `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${pathFor(LOCALES[0])}">`,
  ].join('\n')
  let page = privacyMaster
    .replaceAll('__LANG__', () => loc.htmlLang)
    .replaceAll('__TITLE__', () => esc(title))
    .replaceAll('__DESC__', () => esc(desc))
    .replaceAll('__URL__', () => url)
    .replaceAll('__HREFLANGS__', () => pHreflangs)
    .replaceAll('__OG_IMAGE__', () => ORIGIN + loc.og)
    .replaceAll('__HOME__', () => loc.urlPath)
    .replaceAll('__GUIDES__', () => loc.guidesPath)
    .replaceAll('__ABOUT__', () => loc.aboutPath)
    .replaceAll('__PRIVACY__', () => loc.privacyPath)
    .replaceAll('__LOCALE_LINKS__', () => LOCALES.filter((l) => l.code !== loc.code)
      .map((l) => `<a class="lang-btn" href="${pathFor(l)}" hreflang="${l.code}" rel="alternate">${l.label}</a>`).join('\n  '))
    .replaceAll('__PRIVACY_BODY__', () => fs.readFileSync(bodyFile, 'utf8').trimEnd())
  for (const [k, v] of Object.entries(loc.strings)) page = page.replaceAll(`__T_${k}__`, () => v)
  const outDir = 'docs' + pagePath.replace(/\/$/, '')
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(`${outDir}/index.html`, page)
}
for (const loc of LOCALES) {
  renderProsePage(loc, {
    bodyFile: loc.privacyBody,
    pagePath: loc.privacyPath,
    title: loc.PRIVACY_TITLE,
    desc: loc.PRIVACY_DESC,
    pathFor: (l) => l.privacyPath,
  })
  renderProsePage(loc, {
    bodyFile: loc.aboutBody,
    pagePath: loc.aboutPath,
    title: loc.ABOUT_TITLE,
    desc: loc.ABOUT_DESC,
    pathFor: (l) => l.aboutPath,
  })
}

// Editorial Guides hub (/guides/) and individual long-form guide articles (/guides/{slug}/)
const guideMaster = fs.readFileSync('site/guide-template.html', 'utf8')
for (const loc of LOCALES) {
  const indexUrl = `${ORIGIN}${loc.guidesPath}`
  const indexHreflangs = [
    ...LOCALES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${l.guidesPath}">`),
    `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].guidesPath}">`,
  ].join('\n')
  const indexJsonld = JSON.stringify([{
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: loc.GUIDES_H1,
    description: loc.GUIDES_DESC,
    url: indexUrl,
    inLanguage: loc.htmlLang,
  }, datasetJsonld(indexUrl), {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: loc.strings.CRUMB_ALL, item: `${ORIGIN}${loc.urlPath}` },
      { '@type': 'ListItem', position: 2, name: loc.strings.NAV_GUIDES, item: indexUrl },
    ],
  }])
  const guideCards = `<ul class="guide-grid">\n${GUIDES.map((g) => {
    const copy = g[loc.code]
    const href = `${loc.guidesPath}${g.slug}/`
    return `  <li class="guide-card">
    <span class="tag">${esc(g.tag[loc.code])}</span>
    <h2><a href="${href}">${esc(copy.title)}</a></h2>
    <p>${esc(copy.desc)}</p>
    <div class="meta"><span>${esc(g.readMin[loc.code])}</span><span>${esc(g.updated)}</span></div>
  </li>`
  }).join('\n')}\n</ul>`
  let indexPage = guideMaster
    .replaceAll('__LANG__', () => loc.htmlLang)
    .replaceAll('__TITLE__', () => esc(loc.GUIDES_TITLE))
    .replaceAll('__DESC__', () => esc(loc.GUIDES_DESC))
    .replaceAll(AD_HEAD_TOKEN, () => adHead())
    .replaceAll('__URL__', () => indexUrl)
    .replaceAll('__HREFLANGS__', () => indexHreflangs)
    .replaceAll('__OG_TYPE__', () => 'website')
    .replaceAll('__OG_IMAGE__', () => ORIGIN + loc.og)
    .replaceAll('__JSONLD__', () => ldSafe(indexJsonld))
    .replaceAll('__HOME__', () => loc.urlPath)
    .replaceAll('__GUIDES__', () => loc.guidesPath)
    .replaceAll('__ABOUT__', () => loc.aboutPath)
    .replaceAll('__PRIVACY__', () => loc.privacyPath)
    .replaceAll('__LOCALE_LINKS__', () => LOCALES.filter((l) => l.code !== loc.code)
      .map((l) => `<a class="lang-btn" href="${l.guidesPath}" hreflang="${l.code}" rel="alternate">${l.label}</a>`).join('\n    '))
    .replaceAll('__CRUMBS__', () => `<a href="${loc.urlPath}">${loc.strings.CRUMB_ALL}</a><span class="sep">/</span><span>${loc.strings.NAV_GUIDES}</span>`)
    .replaceAll('__KICKER__', () => esc(loc.GUIDES_KICKER))
    .replaceAll('__H1__', () => esc(loc.GUIDES_H1))
    .replaceAll('__LEAD__', () => esc(loc.GUIDES_LEAD))
    .replaceAll('__META_ROW__', () => '')
    .replaceAll('__BODY__', () => guideCards)
    .replaceAll('__FAQ__', () => '')
    .replaceAll('__RELATED__', () => '')
  for (const [k, v] of Object.entries(loc.strings)) indexPage = indexPage.replaceAll(`__T_${k}__`, () => v)
  const indexDir = 'docs' + loc.guidesPath.replace(/\/$/, '')
  fs.mkdirSync(indexDir, { recursive: true })
  fs.writeFileSync(`${indexDir}/index.html`, indexPage)

  for (let i = 0; i < GUIDES.length; i++) {
    const g = GUIDES[i]
    const copy = g[loc.code]
    const pagePath = `${loc.guidesPath}${g.slug}/`
    const url = `${ORIGIN}${pagePath}`
    const gHreflangs = [
      ...LOCALES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${l.guidesPath}${g.slug}/">`),
      `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].guidesPath}${g.slug}/">`,
    ].join('\n')
    const faqs = GUIDE_FAQS[g.slug]?.[loc.code] ?? []
    const articleSchemas = [{
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: copy.title,
      description: copy.desc,
      datePublished: g.updated,
      dateModified: g.updated,
      inLanguage: loc.htmlLang,
      mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'Awesome DSH Plugin', url: ORIGIN },
      publisher: { '@type': 'Organization', name: 'Awesome DSH Plugin', url: ORIGIN },
    }, {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: loc.strings.CRUMB_ALL, item: `${ORIGIN}${loc.urlPath}` },
        { '@type': 'ListItem', position: 2, name: loc.strings.NAV_GUIDES, item: indexUrl },
        { '@type': 'ListItem', position: 3, name: copy.title, item: url },
      ],
    }]
    if (faqs.length) {
      articleSchemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      })
    }
    const articleJsonld = JSON.stringify(articleSchemas)
    const relatedGuides = [
      GUIDES[(i + 1) % GUIDES.length],
      GUIDES[(i + 2) % GUIDES.length],
      GUIDES[(i + 3) % GUIDES.length],
    ]
    const relatedHtml = `<section class="related-box" aria-labelledby="related-guides-title">
  <h2 id="related-guides-title">${esc(loc.strings.GUIDE_RELATED)}</h2>
  <ul class="related-list">
${relatedGuides.map((r) => `    <li><a href="${loc.guidesPath}${r.slug}/">${esc(r[loc.code].title)}</a><p>${esc(r[loc.code].desc)}</p></li>`).join('\n')}
  </ul>
</section>`
    let articlePage = guideMaster
      .replaceAll('__LANG__', () => loc.htmlLang)
      .replaceAll('__TITLE__', () => esc(`${copy.title} — Awesome DSH Plugin`))
      .replaceAll('__DESC__', () => esc(copy.desc))
      .replaceAll(AD_HEAD_TOKEN, () => adHead())
      .replaceAll('__URL__', () => url)
      .replaceAll('__HREFLANGS__', () => gHreflangs)
      .replaceAll('__OG_TYPE__', () => 'article')
      .replaceAll('__OG_IMAGE__', () => ORIGIN + loc.og)
      .replaceAll('__JSONLD__', () => ldSafe(articleJsonld))
      .replaceAll('__HOME__', () => loc.urlPath)
      .replaceAll('__GUIDES__', () => loc.guidesPath)
      .replaceAll('__ABOUT__', () => loc.aboutPath)
      .replaceAll('__PRIVACY__', () => loc.privacyPath)
      .replaceAll('__LOCALE_LINKS__', () => LOCALES.filter((l) => l.code !== loc.code)
        .map((l) => `<a class="lang-btn" href="${l.guidesPath}${g.slug}/" hreflang="${l.code}" rel="alternate">${l.label}</a>`).join('\n    '))
      .replaceAll('__CRUMBS__', () => `<a href="${loc.urlPath}">${loc.strings.CRUMB_ALL}</a><span class="sep">/</span><a href="${loc.guidesPath}">${loc.strings.NAV_GUIDES}</a><span class="sep">/</span><span>${esc(g.tag[loc.code])}</span>`)
      .replaceAll('__KICKER__', () => esc(g.tag[loc.code]))
      .replaceAll('__H1__', () => esc(copy.title))
      .replaceAll('__LEAD__', () => esc(copy.lead))
      .replaceAll('__META_ROW__', () => `<div class="meta-row"><span>${esc(g.readMin[loc.code])}</span><span>${esc(g.updated)}</span></div>`)
      .replaceAll('__BODY__', () => expandGuideBody(copy.body, loc))
      .replaceAll('__FAQ__', () => renderFaqSection(faqs, loc))
      .replaceAll('__RELATED__', () => relatedHtml)
    for (const [k, v] of Object.entries(loc.strings)) articlePage = articlePage.replaceAll(`__T_${k}__`, () => v)
    const outDir = 'docs' + pagePath.replace(/\/$/, '')
    fs.mkdirSync(outDir, { recursive: true })
    fs.writeFileSync(`${outDir}/index.html`, articlePage)
  }
}

// Plugin detail pages: /p/{owner}/{repo}[--subdir]/ per locale
const detailMaster = fs.readFileSync('site/detail-template.html', 'utf8')
const readmes = fs.existsSync('data/readmes.json') ? JSON.parse(fs.readFileSync('data/readmes.json', 'utf8')) : {}
// Update notes (probe-updates.mjs): the latest release's notes and a short
// tail of recent commits, published as docs/updates.json for market-side
// consumers. Kept OUT of plugins.json on purpose: that file is fetched by
// every market on every open, and 1,300 release bodies would multiply its
// size for data only a user opening one update dialog ever reads. Absence is
// normal — repos without releases still carry their commit tail, and an
// entry missing here means "no notes available", never an error downstream.
const updates = fs.existsSync('data/updates.json') ? JSON.parse(fs.readFileSync('data/updates.json', 'utf8')) : {}

// render a plugin README to safe HTML: raw HTML dropped, headings demoted,
// relative links/images resolved against the repo (probe supplies the bases)
function renderReadme(rm) {
  const abs = (href, base, allowData = false) => {
    if (!href || /^(https?:|mailto:|#)/i.test(href)) return href
    if (/^data:/i.test(href)) return allowData ? href : '#'
    return base + href.replace(/^\.\//, '').replace(/^\//, '')
  }
  // A README is third-party markdown, and an <img> in it is a request the
  // visitor's browser makes to whatever host the author named — which is
  // exactly the tracking-pixel vector SCREENSHOT_HOSTS already exists to shut
  // (see data/screenshots.json validation above). The same rule has to apply
  // here or the guarantee is only as strong as its weakest path.
  //
  // The allowlist is GitHub's own hosting, which costs the visitor nothing new:
  // this site is served from GitHub Pages, so GitHub already sees the request
  // for the page itself. Everything else — badge services, CDNs, personal
  // domains — is dropped outright, along with the link and paragraph it leaves
  // behind. Keeping the alt text instead was worse: nearly all of these are
  // status badges, and a row of them collapses into "DSH Node.js JavaScript
  // Cordis Zero deps" — prose the author never wrote, in the position a reader
  // starts reading. The whole README is one click away in either case.
  const imgAllowed = (href) => {
    if (/^data:/i.test(href)) return true // inline bytes, no request leaves
    try { return SCREENSHOT_HOSTS.has(new URL(href).hostname) } catch { return false }
  }
  const md = new Marked({
    walkTokens(t) {
      if (t.type === 'heading') t.depth = Math.min(t.depth + 1, 6)
      else if (t.type === 'image') t.href = abs(t.href, rm.base, true)
      else if (t.type === 'link') t.href = abs(t.href, rm.blobBase)
    },
    renderer: {
      html: () => '',
      image({ href, title, text }) {
        if (!href || !imgAllowed(href)) return ''
        const t = title ? ` title="${esc(title)}"` : ''
        return `<img src="${esc(href)}" alt="${esc(text ?? '')}"${t} loading="lazy" decoding="async" referrerpolicy="no-referrer">`
      },
    },
  })
  try {
    // drop a leading H1 — the page already has one
    const src = rm.md.replace(/^\s*# .*\n/, '')
    // A dropped image leaves debris: first the link that wrapped it, then the
    // paragraph that held only that link. Raw HTML is already stripped, so
    // every anchor and paragraph here came from markdown and had content until
    // we removed the image. Loop because emptying a link empties its paragraph.
    let html = md.parse(src)
    for (let prev = null; prev !== html;) {
      prev = html
      html = html
        .replace(/<a\b[^>]*>\s*<\/a>/g, '')
        .replace(/<p>\s*<\/p>\s*/g, '')
    }
    return html
  } catch {
    return null
  }
}
// Index-quality gate: keep every plugin page live and reachable through direct
// links and in-site search, but only submit high-signal entries to search
// engines and ads. Measured against the live catalog (2026-12-11), even 0-star
// npm packages get a median ~1,100 monthly downloads (p95 ~3,248) from mirror
// and scanner bots, so a low download floor admits thousands of thin entries.
// Requiring >= 15 GitHub stars or >= 5,000 30-day downloads keeps ~1,500
// genuinely active plugins indexable (~90% sitemap reduction) while leaving
// every other plugin live and browsable with noindex, follow.
const MARKET_ORIGIN = 'https://dshmarket.com'
function isIndexablePlugin(e) {
  return (e.stars ?? 0) >= 15 || (e.downloads ?? 0) >= 5000
}
const indexableEntries = ordered.filter(isIndexablePlugin)

for (const loc of LOCALES) {
  const marketBase = `${MARKET_ORIGIN}${loc.urlPath}`
  for (const e of ordered) {
    const indexable = isIndexablePlugin(e)
    const url = `${ORIGIN}${loc.urlPath}p/${slugHref(e.slug)}/`
    const catUrl = `${loc.urlPath}${e.cat}/`
    const dHreflangs = [
      ...LOCALES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${l.urlPath}p/${slugHref(e.slug)}/">`),
      `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].urlPath}p/${slugHref(e.slug)}/">`,
    ].join('\n')
    const desc = e.descs[loc.code]
    // Trim to a boundary rather than mid-word: a description cut at "config" ->
    // "conf…" is the one line a searcher reads before deciding to click. Prefer
    // ending on a sentence, else the last word; CJK has no spaces, so the word
    // fallback simply does not fire there and the hard cut stands.
    const clampMeta = (s) => {
      if (s.length <= 155) return s
      const head = s.slice(0, 152)
      const stop = Math.max(head.lastIndexOf('. '), head.lastIndexOf('。'), head.lastIndexOf('；'), head.lastIndexOf('; '))
      if (stop > 90) return s.slice(0, stop + 1).trim()
      const space = head.lastIndexOf(' ')
      return (space > 90 ? head.slice(0, space) : head).trimEnd() + '…'
    }
    // A twelve-character description is a fine list entry but a bare meta
    // description — Bing flags 162 of them as too short. Below the threshold,
    // wrap it in the locale's context sentence (what this is, what the page
    // offers); at or above it, the description stands on its own as before.
    const metaDesc = clampMeta(
      desc.length < 60
        ? loc.P_META_SHORT.replace('{DESC}', desc).replace('{NAME}', shortName(e.name)).replace('{CAT}', loc.categories[e.cat])
        : desc,
    )

    const short = shortName(e.name)
    const h1 = `<span class="owner">${esc(e.owner)}/</span><wbr><span class="name">${esc(short)}</span>`

    const specs = [
      e.stars != null ? `<span>${loc.strings.P_STARS} <b>★ ${e.stars}</b></span>` : '',
      // Only when the number exists. An entry with no npm package has no
      // download figure to report, and printing "0" would read as a measured
      // result rather than an absent one.
      e.downloads != null ? `<span>${loc.strings.P_DOWNLOADS} <b translate="no">${fmtNum(e.downloads)}</b></span>` : '',
      `<span>${loc.strings.P_CAT} <a href="${catUrl}">${loc.categories[e.cat]}</a></span>`,
      `<span>${loc.strings.P_ADDED} <b>${e.added}</b></span>`,
      e.npm ? `<span>npm <a href="https://www.npmjs.com/package/${e.npm}" rel="noopener" translate="no">${esc(e.npm)}</a></span>` : '',
    ].filter(Boolean).join('\n        ')

    const cmds = []
    if (e.npm) cmds.push({ cmd: `dsh plugin --profile web add ${e.npm}`, note: loc.strings.NPM_C })
    if (e.cmdTarball) cmds.push({ cmd: e.cmdTarball, note: loc.strings.TGZ_C })
    cmds.push({ cmd: e.cmdGit, note: loc.strings.GH_C })
    const install = cmds.map(({ cmd, note }) => `<p class="note" style="margin:.2rem 0 .45rem"># ${note}</p>
    <div class="cmd"><pre translate="no">${esc(cmd)}</pre><button type="button" data-cmd="${esc(cmd)}" aria-label="${loc.COPY_LABEL}">${loc.COPY_TEXT}</button></div>`).join('\n    ')

    const links = [
      `<a href="${e.url}" rel="noopener">${loc.strings.P_GH}</a>`,
      e.npm ? `<a href="https://www.npmjs.com/package/${e.npm}" rel="noopener">${loc.strings.P_NPM}</a>` : '',
      `<a href="${marketBase}" rel="noopener">${loc.strings.P_MARKET} ↗</a>`,
      `<a href="${marketBase}install/" rel="noopener">${loc.strings.P_INSTALL_GUIDE}</a>`,
      `<a href="${marketBase}guides/permission-labels/" rel="noopener">${loc.strings.P_PERM_GUIDE}</a>`,
      `<a href="${marketBase}categories/${e.cat}/" rel="noopener">${loc.strings.P_CAT_STATS}</a>`,
    ].filter(Boolean).join('\n      ')

    const related = ordered
      .filter((r) => r.cat === e.cat && r.url !== e.url)
      .sort((a, b) => (b.stars ?? -1) - (a.stars ?? -1))
      .slice(0, 6)
      .map((r) => `      <li><h3><a href="${loc.urlPath}p/${slugHref(r.slug)}/" translate="no">${esc(r.name)}</a>${r.stars != null ? `<span class="stars" translate="no">★ ${r.stars}</span>` : ''}</h3><a class="desc-link" href="${loc.urlPath}p/${slugHref(r.slug)}/" tabindex="-1"><p>${esc(r.descs[loc.code])}</p></a></li>`)
      .join('\n')

    // Map a plugin, rather than a rendered URL, to its Discussion. This keeps
    // /p/... and /zh/p/... in one conversation and survives future route or
    // domain changes. The IDs in COMMENTS are public, but the script itself is
    // not injected until the visitor asks to load comments.
    const commentsId = `comments-${e.slug.replace(/[^a-z0-9-]/gi, '-')}`
    const commentsConfig = commentsEnabled ? {
      repo: COMMENTS.repo,
      repoId: COMMENTS.repoId,
      category: COMMENTS.category,
      categoryId: COMMENTS.categoryId,
      term: termOf(e.slug),
      lang: loc.giscusLang,
    } : null
    const commentsSection = commentsConfig ? `<section class="panel comments" aria-labelledby="${commentsId}-title">
    <h2 id="${commentsId}-title">${loc.strings.P_COMMENTS}</h2>
    <p class="note">${loc.strings.P_COMMENTS_NOTE}</p>
    <p class="comments-status" role="status" aria-live="polite"></p>
    <div class="comments-mount giscus" id="${commentsId}-mount" data-comments="${esc(JSON.stringify(commentsConfig))}" data-loading="${esc(loc.strings.P_COMMENTS_LOADING)}" data-ready="${esc(loc.strings.P_COMMENTS_READY)}" data-error="${esc(loc.strings.P_COMMENTS_ERROR)}" data-retry="${esc(loc.strings.P_COMMENTS_RETRY)}"></div>
    <noscript><p class="note"><a href="https://github.com/${COMMENTS.repo}/discussions" rel="noopener">${loc.strings.P_COMMENTS_FALLBACK}</a></p></noscript>
  </section>` : ''

    const jsonldDetail = JSON.stringify([{
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: e.name,
      url,
      description: desc,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'DeepSeek Harness',
      sameAs: [e.url, e.npm ? `https://www.npmjs.com/package/${e.npm}` : null].filter(Boolean),
    }, {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: loc.strings.CRUMB_ALL, item: `${ORIGIN}${loc.urlPath}` },
        { '@type': 'ListItem', position: 2, name: loc.categories[e.cat], item: `${ORIGIN}${catUrl}` },
        { '@type': 'ListItem', position: 3, name: e.name, item: url },
      ],
    }])

    // Pick the README matching the page locale, falling back to whatever the
    // project actually published. Roughly a third of entries ship only one
    // language, so the fallback fires on hundreds of pages: rendering it is
    // still right (documentation in the wrong language beats none), but the
    // block must then carry its own `lang` — a page that declares lang="en"
    // around Chinese prose is lying to every consumer that reads it, from
    // screen readers to search engines, and there is no upside to that.
    const entry = readmes[e.url]
    let rm = null
    let rmLang = null
    if (entry) {
      for (const code of [loc.code, ...LOCALES.map((l) => l.code)]) {
        if (entry[code]) { rm = entry[code]; rmLang = code; break }
      }
      // legacy shape: the README sat directly on the entry, with no locale key
      if (!rm && entry.md) { rm = entry; rmLang = loc.code }
    }
    const readmeHtml = rm ? renderReadme(rm) : null
    const rmLocale = LOCALES.find((l) => l.code === rmLang)
    const rmMismatch = rm != null && rmLang !== loc.code
    const rmNote = rmMismatch
      ? `\n    <p class="note">${esc(loc.strings.P_README_ONLY.replace('{LANG}', loc.langNames[rmLang] ?? rmLang))}</p>`
      : ''
    // #19425 proposal B: show when this README snapshot was fetched so a
    // weeks-old copy is not mistaken for current documentation. probe-readmes
    // stores a date-only ISO string at the entry top level (next to the locale
    // keys), not inside the locale object; legacy rows lack it.
    const fetched = typeof entry?.fetchedAt === 'string' && entry.fetchedAt
      ? entry.fetchedAt.slice(0, 10)
      : null
    const rmFetched = fetched
      ? `\n    <p class="note">${loc.strings.P_README_FETCHED.replace('{DATE}', esc(fetched))}</p>`
      : ''
    const readmeSection = readmeHtml ? `<section class="panel readme">
    <h2>README</h2>${rmNote}${rmFetched}
    <div class="md" lang="${rmLocale?.htmlLang ?? loc.htmlLang}" translate="no">
${readmeHtml}
    </div>
    <p class="note"><a href="${rm.htmlUrl}" rel="noopener">${loc.strings.P_README_SRC}</a></p>
  </section>` : ''

    const capRecord = capabilitiesMap[e.url]
    const distLine = e.npm
      ? `${esc(loc.strings.P_AUDIT_NPM_VERIFIED)}${e.version ? ` (<code translate="no">v${esc(e.version)}</code>)` : ''}`
      : e.tarball
        ? esc(loc.strings.P_AUDIT_TARBALL)
        : esc(loc.strings.P_AUDIT_GH_ONLY)
    const capHtml = capRecord === undefined
      ? esc(loc.strings.P_AUDIT_CAPS_UNSCANNED)
      : capRecord.capabilities.length === 0
        ? esc(loc.strings.P_AUDIT_CAPS_NONE)
        : `<ul class="cap-chips">${capRecord.capabilities.map((cap) => {
            const meta = CAPABILITY_LABELS[cap]?.[loc.code]
            const label = meta ? meta.name : cap
            const tip = meta ? ` title="${esc(meta.desc)}"` : ''
            return `<li${tip}>${esc(label)}</li>`
          }).join('')}</ul>`
    const redlines = (capRecord?.redLines ?? []).filter((r) => !/reads credentials\/secrets AND has network access/i.test(r))
    const redlinesRow = redlines.length > 0
      ? `\n      <dt>${esc(loc.strings.P_AUDIT_REDLINES)}</dt>\n      <dd><ul class="audit-redlines">${redlines.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></dd>`
      : ''
    const scannedRow = capRecord?.scannedAt
      ? `\n      <dt>${esc(loc.strings.P_AUDIT_SCANNED_AT)}</dt>\n      <dd>${esc(String(capRecord.scannedAt).slice(0, 10))}</dd>`
      : ''
    const distPlain = e.npm
      ? `${loc.strings.P_AUDIT_NPM_VERIFIED}${e.version ? ` (v${e.version})` : ''}`
      : e.tarball
        ? loc.strings.P_AUDIT_TARBALL
        : loc.strings.P_AUDIT_GH_ONLY
    const capsPlain = capRecord === undefined
      ? loc.strings.P_AUDIT_CAPS_UNSCANNED
      : capRecord.capabilities.length === 0
        ? loc.strings.P_AUDIT_CAPS_NONE
        : capRecord.capabilities.map((cap) => CAPABILITY_LABELS[cap]?.[loc.code]?.name ?? cap).join(', ')
    const shareAuditText = `${e.name} — ${distPlain} | ${loc.strings.P_AUDIT_CAPS}: ${capsPlain} | ${url}`
    const stackAddHref = `${loc.urlPath}?stack=${encodeURIComponent(e.slug)}&stackOnly=1`
    const auditSection = `<section class="panel" aria-labelledby="audit-heading">
    <h2 id="audit-heading">${esc(loc.strings.P_AUDIT)}</h2>
    <dl class="audit-dl">
      <dt>${esc(loc.strings.P_AUDIT_SOURCE)}</dt>
      <dd>${distLine}</dd>
      <dt>${esc(loc.strings.P_AUDIT_CAPS)}</dt>
      <dd>${capHtml}</dd>${redlinesRow}${scannedRow}
    </dl>
    <div class="audit-actions">
      <button type="button" data-copy-text="${esc(shareAuditText)}">${esc(loc.strings.P_AUDIT_COPY)}</button>
      <a href="${stackAddHref}">${esc(loc.strings.P_AUDIT_STACK)}</a>
    </div>
    <p class="audit-note">${esc(loc.strings.P_AUDIT_DISCLAIMER)} <a href="${loc.guidesPath}dsh-plugin-security-model/">${esc(loc.strings.NAV_GUIDES)} →</a></p>
  </section>`

    let page = detailMaster
    page = page
      .replaceAll('__P_AUDIT_SECTION__', () => auditSection)
      .replaceAll('__P_README_SECTION__', () => readmeSection)
      .replaceAll('__P_COMMENTS_SECTION__', () => commentsSection)
      .replaceAll('__LANG__', () => loc.htmlLang)
      // Compound entry names (owner/repo#subpath) push some titles past what a
      // result page shows — Bing flags them and search engines truncate mid-
      // name. Fall back through progressively shorter forms of the name until
      // the title fits: full name, then without the owner, then the bare
      // package name after '#' — which is what plugin-name queries actually
      // contain. The owner stays in the URL and on the page either way.
      .replaceAll('__TITLE__', () => {
        const render = (n) => loc.P_TITLE.replace('{NAME}', n).replace('{CAT}', loc.categories[e.cat])
        const candidates = [e.name, short, short.split('#').pop()]
        return esc(render(candidates.find((n) => render(n).length <= 65) ?? candidates[candidates.length - 1]))
      })
      .replaceAll('__DESC__', () => esc(metaDesc))
      .replaceAll('__ROBOTS__', () => (indexable ? '' : '<meta name="robots" content="noindex, follow">\n'))
      .replaceAll('__URL__', () => url)
      .replaceAll('__HREFLANGS__', () => dHreflangs)
      .replaceAll('__OG_IMAGE__', () => ORIGIN + loc.og)
      .replaceAll('__JSONLD__', () => ldSafe(jsonldDetail))
      .replaceAll('__HOME__', () => loc.urlPath)
      .replaceAll('__GUIDES__', () => loc.guidesPath)
      .replaceAll('__ABOUT__', () => loc.aboutPath)
      .replaceAll('__PRIVACY__', () => loc.privacyPath)
      .replaceAll('__LOCALE_LINKS__', () => LOCALES.filter((l) => l.code !== loc.code).map((l) => `<a class="lang-btn" href="${l.urlPath}p/${slugHref(e.slug)}/" hreflang="${l.code}" rel="alternate">${l.label}</a>`).join('\n        '))
      .replaceAll('__CAT_URL__', () => catUrl)
      // Plugin detail pages embed third-party GitHub READMEs, so they deliberately
      // carry no AdSense script — ads only run on our own original editorial and
      // flagship category pages.
      .replaceAll(AD_HEAD_TOKEN, () => '')
      .replaceAll('__CAT_NAME__', () => loc.categories[e.cat])
      .replaceAll('__P_SHORT__', () => esc(short))
      .replaceAll('__P_H1__', () => h1)
      .replaceAll('__P_SPECS__', () => specs)
      .replaceAll('__P_DESC__', () => esc(desc))
      .replaceAll('__P_INSTALL__', () => install)
      .replaceAll('__P_INSTALL_NOTE__', () => loc.strings.INSTALL_NOTE)
      .replaceAll('__P_LINKS__', () => links)
      .replaceAll('__P_RELATED__', () => related)
    for (const [k, v] of Object.entries(loc.strings)) page = page.replaceAll(`__T_${k}__`, () => v)
    const outDir = `${loc.out.replace(/index\.html$/, '')}p/${e.slug}`
    fs.mkdirSync(outDir, { recursive: true })
    fs.writeFileSync(`${outDir}/index.html`, page)
  }
}

// Prune detail pages for entries no longer listed — otherwise a removed or
// renamed plugin leaves a live orphan page behind.
{
  const liveSlugs = new Set(ordered.map((e) => e.slug.toLowerCase()))
  for (const loc of LOCALES) {
    const pRoot = `${loc.out.replace(/index\.html$/, '')}p`
    if (!fs.existsSync(pRoot)) continue
    for (const owner of fs.readdirSync(pRoot)) {
      const ownerDir = `${pRoot}/${owner}`
      if (!fs.statSync(ownerDir).isDirectory()) continue
      for (const name of fs.readdirSync(ownerDir)) {
        if (!fs.statSync(`${ownerDir}/${name}`).isDirectory()) continue
        if (!liveSlugs.has(`${owner}/${name}`.toLowerCase())) {
          fs.rmSync(`${ownerDir}/${name}`, { recursive: true, force: true })
          console.log(`pruned stale detail page ${ownerDir}/${name}`)
        }
      }
      if (fs.readdirSync(ownerDir).length === 0) fs.rmdirSync(ownerDir)
    }
  }
}

// Atom feeds: newest 30 entries per locale
for (const loc of LOCALES) {
  const recent = [...ordered].sort((a, b2) => b2.addedAt < a.addedAt ? -1 : b2.addedAt > a.addedAt ? 1 : 0).slice(0, 30)
  const feed = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(loc.TITLE)}</title>
  <id>${ORIGIN}${loc.urlPath}</id>
  <link href="${ORIGIN}${loc.urlPath}"/>
  <link rel="self" href="${ORIGIN}${loc.feed}"/>
  <updated>${isoTs([...ordered].map((e) => e.addedAt).sort().pop())}</updated>
${recent.map((e) => `  <entry>
    <title>${esc(e.name)}</title>
    <id>${esc(e.url)}</id>
    <link href="${esc(e.url)}"/>
    <updated>${isoTs(e.addedAt)}</updated>
    <summary>${esc(e.descs[loc.code])}</summary>
  </entry>`).join('\n')}
</feed>
`
  fs.writeFileSync(loc.feedOut, feed)
}

// Public registry API: /plugins.json — deterministic; consumed by the find
// plugin, the site, and any third-party storefront (Pages serves CORS *).
const registry = {
  name: 'awesome-dsh-plugin',
  url: ORIGIN,
  source: 'https://github.com/awesome-dsh-plugin/awesome-dsh-plugin',
  updated: [...ordered].map((e) => e.added).sort().pop(),
  count: N,
  categories: Object.fromEntries(CAT_IDS.map((id) => [id, Object.fromEntries(LOCALES.map((l) => [l.code, l.categories[id]]))])),
  plugins: ordered.map((e) => {
    // Registry installs beat full-repo GitHub tarballs (smaller, prebuilt, CDN);
    // the probe (scripts/probe-npm.mjs) only maps packages whose repository
    // field points back at the listed repo.
    return {
      // READMEs render "owner/name" for human disambiguation; machine
      // consumers (find-plugin, dsh-market) match on the bare plugin name,
      // with `owner` as its own field.
      name: shortName(e.name),
      owner: e.owner,
      url: e.url,
      page: `${ORIGIN}/p/${slugHref(e.slug)}/`,
      category: e.cat,
      description: Object.fromEntries(LOCALES.map((l) => [l.code, e.descs[l.code]])),
      npm: e.npm,
      // The author-declared release asset, when there is one. `install` folds
      // it into a display string, but a consumer that only reads `npm` sees
      // null and falls back to `github:owner/repo` — a different artifact from
      // the one the listing tells a human to install, and for a plugin that
      // ships no built output, one that does not install at all. Recovering it
      // by parsing the command string is not a contract worth offering, so the
      // field is published directly. Omitted when absent, like `screenshots`.
      tarball: e.tarball ?? undefined,
      // Current npm `latest` when known. null = github-only (`npm` null) or
      // probed with no latest tag. Not the same signal as `downloads`.
      version: e.version,
      // When the npm version above was last checked, aligned with the other
      // *CheckedAt fields (#19425 proposal A). null when the entry is not on
      // npm or has not been probed yet. probe-npm.mjs writes a date and
      // probe-versions.mjs a full timestamp; both are ISO-parseable.
      versionCheckedAt: e.npm ? (npmMap[e.url]?.checkedAt ?? null) : null,
      stars: e.stars,
      starsCheckedAt: starsMap[e.url]?.checkedAt ?? null,
      ...e.releaseMetadata,
      downloads: e.downloads,
      ...(Number.isSafeInteger(downloadsMap[e.url]?.npm) && Number.isSafeInteger(downloadsMap[e.url]?.npmmirror)
        ? {
            downloadsNpm: downloadsMap[e.url].npm,
            downloadsNpmmirror: downloadsMap[e.url].npmmirror,
          }
        : {}),
      downloadsStart: downloadsMap[e.url]?.start ?? null,
      downloadsEnd: downloadsMap[e.url]?.end ?? null,
      downloadsCheckedAt: downloadsMap[e.url]?.checkedAt ?? null,
      // Capability disclosure (#401). Omitted entirely when the entry was not
      // scanned, so a consumer cannot read "absent" as "empty" — the market
      // renders a missing pair as 未检出 / not checked.
      ...(capabilitiesMap[e.url] === undefined ? {} : {
        capabilities: capabilitiesMap[e.url].capabilities,
        capabilityRedLines: capabilitiesMap[e.url].redLines,
        capabilityCheckedAt: capabilitiesMap[e.url].scannedAt,
      }),
      install: cardCmd(e),
      added: e.added,
      // Optional, author-declared storefront tile; omitted when absent so the
      // payload stays lean and a consumer falls back to the owner avatar.
      ...(iconMap[e.url] === undefined ? {} : { icon: iconMap[e.url] }),
      // Optional, author-maintained (data/screenshots.json); omitted when
      // absent so the payload stays lean. Storefronts fall back to their own
      // README extraction (dsh-market #61). Each URL carries a `v` parameter
      // derived from the image's ETag so a replaced picture gets a new URL —
      // without it the resize cache and the visitor's browser both keep serving
      // the old bytes for a year, because the URL never moved. See
      // lib/screenshot-bust.mjs.
      screenshots: versionShots(shotsMap[e.url], verdicts),
    }
  }),
}
fs.writeFileSync('docs/plugins.json', JSON.stringify(registry, null, 1) + '\n')

// Public README payload: /readmes.json — the markdown the detail pages render,
// keyed by entry URL like the registry. Published so a storefront can build
// plugin pages with the same body text instead of re-probing GitHub for it:
// the probe costs ~700 API calls, and two independent copies would drift.
//
// Only listed entries are included, so a delisted plugin disappears here the
// same build it disappears everywhere else. Large — a few MB before the
// compression Pages applies — which is why it is one file a build fetches
// once rather than 1,300 a build fetches individually.
{
  const payload = buildReadmesPayload({
    readmes, ordered, locales: LOCALES, origin: ORIGIN, updated: registry.updated,
  })
  fs.writeFileSync('docs/readmes.json', JSON.stringify(payload) + '\n')
  console.log(`readmes.json: ${payload.count} entries, ${(fs.statSync('docs/readmes.json').size / 1048576).toFixed(1)} MB`)
}

// Public update-notes payload: /updates.json — what a consumer needs to show
// "what changed" between an installed version and HEAD without touching the
// GitHub API (whose anonymous budget is shared per egress IP and unusable
// behind common proxies). One file fetched once per consumer, like readmes;
// only listed entries, so delisting removes the notes the same build it
// removes everything else about a plugin.
{
  const listed = new Set(ordered.map((e) => e.url))
  const history = updates[HISTORY_CACHE_KEY] ?? {}
  // Pages limits the whole site to 1 GB. Keep space for the update manifest,
  // sitemap and artifact metadata as well as the existing catalog pages.
  const currentBytes = Object.keys(history).length === 0 ? 0
    : fs.readdirSync('docs', { recursive: true, withFileTypes: true })
      .reduce((bytes, file) => file.isFile() ? bytes + fs.statSync(`${file.parentPath}/${file.name}`).size : bytes, 0)
  const { repositories: publishedHistory, publishedBytes, skipped } = publishReleaseHistory(ordered, history, 'docs', 900_000_000 - currentBytes)
  const payload = {
    name: 'awesome-dsh-plugin',
    url: ORIGIN,
    updated: registry.updated,
    count: 0,
    updates: {},
  }
  for (const [url, entry] of Object.entries(updates)) {
    if (!listed.has(url)) continue
    payload.updates[url] = publishedHistory.has(catalogRepo(url))
      ? { ...entry, releaseHistory: true }
      : entry
    payload.count++
  }
  for (const url of [...listed].sort()) {
    if (payload.updates[url] || !publishedHistory.has(catalogRepo(url))) continue
    payload.updates[url] = { releaseHistory: true }
    payload.count++
  }
  fs.writeFileSync('docs/updates.json', JSON.stringify(payload) + '\n')
  console.log(`updates.json: ${payload.count} entries, ${(fs.statSync('docs/updates.json').size / 1024).toFixed(0)} KB`)
  console.log(`release history: ${publishedHistory.size} repository fragments, ${publishedBytes} bytes, ${skipped} over the Pages budget`)
}

const lastAdded = [...ordered].map((e) => e.added).sort().pop()

// The privacy page changes on the order of once a year, so its lastmod comes
// from the commit that last touched its sources rather than from build time.
// A lastmod that moves every night without the page changing is worse than
// none: it teaches a crawler to stop believing every lastmod on the site.
// Empty only before these files are first committed, where today is correct.
const PRIVACY_LASTMOD = (() => {
  const sources = ['site/privacy-template.html', ...LOCALES.map((l) => l.privacyBody)]
  const out = execSync(`git log -1 --format=%cs -- ${sources.join(' ')}`, { encoding: 'utf8' }).trim()
  return out || new Date().toISOString().slice(0, 10)
})()
const ABOUT_LASTMOD = (() => {
  const sources = ['site/privacy-template.html', ...LOCALES.map((l) => l.aboutBody)]
  const out = execSync(`git log -1 --format=%cs -- ${sources.join(' ')}`, { encoding: 'utf8' }).trim()
  return out || new Date().toISOString().slice(0, 10)
})()
const GUIDES_LASTMOD = GUIDES.map((g) => g.updated).sort().pop() || lastAdded
const FLAGSHIP_CAT_LIST = CAT_IDS.filter((id) => FLAGSHIP_CATS.has(id))
const alternates = [
  ...LOCALES.map((l) => `      <xhtml:link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${l.urlPath}"/>`),
  `      <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].urlPath}"/>`,
].join('\n')
fs.writeFileSync('docs/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LOCALES.map((l) => `  <url>
    <loc>${ORIGIN}${l.urlPath}</loc>
    <lastmod>${lastAdded}</lastmod>
    <changefreq>daily</changefreq>
${alternates}
  </url>`).join('\n')}
${LOCALES.map((l) => `  <url>
    <loc>${ORIGIN}${l.guidesPath}</loc>
    <lastmod>${GUIDES_LASTMOD}</lastmod>
    <changefreq>weekly</changefreq>
${[...LOCALES.map((l2) => `      <xhtml:link rel="alternate" hreflang="${l2.code}" href="${ORIGIN}${l2.guidesPath}"/>`), `      <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].guidesPath}"/>`].join('\n')}
  </url>`).join('\n')}
${LOCALES.flatMap((l) => GUIDES.map((g) => `  <url>
    <loc>${ORIGIN}${l.guidesPath}${g.slug}/</loc>
    <lastmod>${g.updated}</lastmod>
    <changefreq>monthly</changefreq>
${[...LOCALES.map((l2) => `      <xhtml:link rel="alternate" hreflang="${l2.code}" href="${ORIGIN}${l2.guidesPath}${g.slug}/"/>`), `      <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].guidesPath}${g.slug}/"/>`].join('\n')}
  </url>`)).join('\n')}
${LOCALES.flatMap((l) => FLAGSHIP_CAT_LIST.map((id) => `  <url>
    <loc>${ORIGIN}${l.urlPath}${id}/</loc>
    <lastmod>${lastAdded}</lastmod>
    <changefreq>daily</changefreq>
${[...LOCALES.map((l2) => `      <xhtml:link rel="alternate" hreflang="${l2.code}" href="${ORIGIN}${l2.urlPath}${id}/"/>`), `      <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].urlPath}${id}/"/>`].join('\n')}
  </url>`)).join('\n')}
${LOCALES.map((l) => `  <url>
    <loc>${ORIGIN}${l.aboutPath}</loc>
    <lastmod>${ABOUT_LASTMOD}</lastmod>
    <changefreq>yearly</changefreq>
${[...LOCALES.map((l2) => `      <xhtml:link rel="alternate" hreflang="${l2.code}" href="${ORIGIN}${l2.aboutPath}"/>`), `      <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].aboutPath}"/>`].join('\n')}
  </url>`).join('\n')}
${LOCALES.map((l) => `  <url>
    <loc>${ORIGIN}${l.privacyPath}</loc>
    <lastmod>${PRIVACY_LASTMOD}</lastmod>
    <changefreq>yearly</changefreq>
${[...LOCALES.map((l2) => `      <xhtml:link rel="alternate" hreflang="${l2.code}" href="${ORIGIN}${l2.privacyPath}"/>`), `      <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].privacyPath}"/>`].join('\n')}
  </url>`).join('\n')}
${LOCALES.flatMap((l) => indexableEntries.map((e) => `  <url>
    <loc>${ORIGIN}${l.urlPath}p/${slugHref(e.slug)}/</loc>
    <lastmod>${e.added}</lastmod>
    <changefreq>weekly</changefreq>
${[...LOCALES.map((l2) => `      <xhtml:link rel="alternate" hreflang="${l2.code}" href="${ORIGIN}${l2.urlPath}p/${slugHref(e.slug)}/"/>`), `      <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${LOCALES[0].urlPath}p/${slugHref(e.slug)}/"/>`].join('\n')}
  </url>`)).join('\n')}
</urlset>
`)

// shields.io endpoint badge — the READMEs embed this instead of a hand-written
// count, so the build never has to touch source files.
//
// cacheSeconds is how long shields' CDN serves a stale count: the badge sits
// directly above a list whose length anyone can count, so an hour of drift
// reads as a bug in the list. 300 is shields' floor for endpoint badges.
fs.writeFileSync('docs/count.json', JSON.stringify({
  schemaVersion: 1, label: 'plugins', message: String(N), color: 'c0392b', cacheSeconds: 300,
}) + '\n')

console.log(`site built: ${N} rows (${indexableEntries.length} indexable in sitemap) × ${LOCALES.length} locales + sitemap + count badge`)
