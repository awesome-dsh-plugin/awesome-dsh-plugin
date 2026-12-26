import assert from 'node:assert/strict'
import test from 'node:test'
import LOCALES from '../site/locales.mjs'
import { buildMarketIndex } from './lib/market-index.mjs'

// The names below are the ones the 2026-11-15 nightly tripped over: the list
// carries `Tests4gptplay/dsh-dots` and `Tests4gptplay/dsh-dots#dsh-dot-mcp`,
// and both repositories' package.json say `name: dsh-dot-mcp`. Format 1 keys
// plugins by name, so the parser refuses the whole document over the second
// row while every other row in it is fine.
const ROOT = 'https://github.com/Tests4gptplay/dsh-dots'
const SUBDIR = 'https://github.com/Tests4gptplay/dsh-dots/tree/main/packages/dsh-dot-mcp'

const entry = (url, name, category = 'tools') => ({ url, name, category, description: { en: `${name} in one line.` } })
const record = (npm, version = '1.0.1') => ({ npm, version, publishedAt: 1763200000 })

const build = (entries, npmMap) => buildMarketIndex({ entries, npmMap, locales: LOCALES })

test('lists a monorepo root and its subdirectory once when they resolve to the same package', () => {
  const { index, skipped, refused } = build(
    [entry(ROOT, 'Tests4gptplay/dsh-dots', 'browser'), entry(SUBDIR, 'Tests4gptplay/dsh-dots#dsh-dot-mcp')],
    { [ROOT]: record('dsh-dot-mcp'), [SUBDIR]: record('dsh-dot-mcp') },
  )
  assert.deepEqual(index.plugins.map((plugin) => plugin.name), ['dsh-dot-mcp'])
  assert.equal(skipped.refused, 1)
  assert.equal(refused.length, 1)
  // The row that loses says which entry kept the name, so the fix (one entry
  // too many, or a package renamed) is visible in the build log.
  assert.match(refused[0], /is already listed by https:\/\/github\.com\/Tests4gptplay\/dsh-dots$/)
})

test('keeps the entry that comes first in list order', () => {
  const first = build(
    [entry(SUBDIR, 'Tests4gptplay/dsh-dots#dsh-dot-mcp'), entry(ROOT, 'Tests4gptplay/dsh-dots')],
    { [ROOT]: record('dsh-dot-mcp'), [SUBDIR]: record('dsh-dot-mcp') },
  )
  assert.deepEqual(first.index.plugins.map((plugin) => plugin.title), ['Tests4gptplay/dsh-dots#dsh-dot-mcp'])
})

test('a row refused on its own merits does not hold the name', () => {
  // The first row is unusable (not an exact version), so the second — which
  // is fine — still gets listed under that name.
  const { index, skipped } = build(
    [entry(ROOT, 'Tests4gptplay/dsh-dots'), entry(SUBDIR, 'Tests4gptplay/dsh-dots#dsh-dot-mcp')],
    { [ROOT]: record('dsh-dot-mcp', 'not-a-version'), [SUBDIR]: record('dsh-dot-mcp') },
  )
  assert.deepEqual(index.plugins.map((plugin) => plugin.title), ['Tests4gptplay/dsh-dots#dsh-dot-mcp'])
  assert.equal(skipped.refused, 1)
})

test('leaves entries with different packages alone', () => {
  const { index, skipped } = build(
    [entry(ROOT, 'Tests4gptplay/dsh-dots'), entry(SUBDIR, 'Tests4gptplay/dsh-dots#dsh-dot-mcp')],
    { [ROOT]: record('dsh-dots'), [SUBDIR]: record('dsh-dot-mcp') },
  )
  assert.deepEqual(index.plugins.map((plugin) => plugin.name), ['dsh-dots', 'dsh-dot-mcp'])
  assert.equal(skipped.refused, 0)
})

test('the listed count still matches what build-index expects', () => {
  // build-index.mjs derives `listable` from the skipped counters and throws
  // when the document disagrees; a de-duplicated row has to count as refused.
  const entries = [entry(ROOT, 'Tests4gptplay/dsh-dots'), entry(SUBDIR, 'Tests4gptplay/dsh-dots#dsh-dot-mcp')]
  const npmMap = { [ROOT]: record('dsh-dot-mcp'), [SUBDIR]: record('dsh-dot-mcp') }
  const { index, skipped } = build(entries, npmMap)
  const listable = entries.length - skipped.noNpm - skipped.noVersion - skipped.noPublishTime - skipped.refused
  assert.equal(index.plugins.length, listable)
})

test('declares github_stars and downloads_30d sortKeys, keeps real zero, omits missing or invalid values', () => {
  const U_ZERO = 'https://github.com/a/zero'
  const U_VAL = 'https://github.com/a/val'
  const U_BAD = 'https://github.com/a/bad'
  const entries = [entry(U_ZERO, 'a/zero'), entry(U_VAL, 'a/val'), entry(U_BAD, 'a/bad')]
  const npmMap = {
    [U_ZERO]: record('pkg-zero'),
    [U_VAL]: record('pkg-val'),
    [U_BAD]: record('pkg-bad'),
  }
  const starsMap = {
    [U_ZERO]: { stars: 0 },
    [U_VAL]: { stars: 1234 },
    [U_BAD]: { stars: -5 },
  }
  const downloadsMap = {
    [U_ZERO]: { downloads: 0 },
    [U_VAL]: { downloads: null },
    [U_BAD]: { downloads: Number.NaN },
  }
  const { index } = buildMarketIndex({ entries, npmMap, starsMap, downloadsMap, locales: LOCALES })
  assert.deepEqual(index.metadata.sortKeys, {
    github_stars: { title: { en: 'GitHub Stars', zh: 'GitHub Star 数' }, order: 'desc' },
    downloads_30d: { title: { en: '30-day Downloads', zh: '近 30 天下载量' }, order: 'desc' },
  })
  const byName = Object.fromEntries(index.plugins.map((p) => [p.name, p.metadata.sortKeys]))
  assert.deepEqual(byName['pkg-zero'], { github_stars: 0, downloads_30d: 0 })
  assert.deepEqual(byName['pkg-val'], { github_stars: 1234 })
  assert.deepEqual(byName['pkg-bad'], {})
})

test('downloads_30d sortKey uses npmjs-only rankDownloads and omits anomaly-flagged entries', () => {
  const U_NORM = 'https://github.com/a/norm'
  const U_CAP = 'https://github.com/a/cap'
  const U_ANOM = 'https://github.com/a/anom'
  const entries = [entry(U_NORM, 'a/norm'), entry(U_CAP, 'a/cap'), entry(U_ANOM, 'a/anom')]
  const npmMap = {
    [U_NORM]: record('pkg-norm'),
    [U_CAP]: record('pkg-cap'),
    [U_ANOM]: record('pkg-anom'),
  }
  const starsMap = {
    [U_NORM]: { stars: 100 },
    [U_CAP]: { stars: 1000 },
    [U_ANOM]: { stars: 8 },
  }
  const downloadsMap = {
    [U_NORM]: { downloads: 80_000, npm: 30_000, npmmirror: 50_000 },
    [U_CAP]: { downloads: 12_200_000, npm: 12_100_000, npmmirror: 100_000, rankDownloads: 2_000_000 },
    [U_ANOM]: { downloads: 900_000, npm: 200_000, npmmirror: 700_000, rankDownloads: 180_000, anomaly: 'version_fanout' },
  }
  const { index } = buildMarketIndex({ entries, npmMap, starsMap, downloadsMap, locales: LOCALES })
  const byName = Object.fromEntries(index.plugins.map((p) => [p.name, p.metadata.sortKeys]))
  assert.deepEqual(byName['pkg-norm'], { github_stars: 100, downloads_30d: 30_000 })
  assert.deepEqual(byName['pkg-cap'], { github_stars: 1000, downloads_30d: 2_000_000 })
  assert.deepEqual(byName['pkg-anom'], { github_stars: 8 })
})


test('native npm-only index skips retired npm distribution even with populated probe cache', () => {
  const githubOnly = { ...entry(ROOT, 'Tests4gptplay/dsh-dots'), tarball: ROOT + '/releases/latest/download/dots.tgz', preferTarball: true }
  const { index, skipped } = build([githubOnly, entry(SUBDIR, 'Tests4gptplay/dsh-dots#dsh-dot-mcp')], {
    [ROOT]: record('old-root-package'), [SUBDIR]: record('dsh-dot-mcp'),
  })
  assert.deepEqual(index.plugins.map(p => p.name), ['dsh-dot-mcp'])
  assert.equal(skipped.noNpm, 1)
})
