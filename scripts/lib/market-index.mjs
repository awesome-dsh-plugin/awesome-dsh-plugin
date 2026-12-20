/**
 * Build the DSH plugin market index (format 1) from this list's own data.
 *
 * dsh 0.2.1 added "plugin market indexes": a JSON document a host can read as
 * a market source, browsed in the official Plugins → Discover tab and by the
 * `plugin_market` agent tool. The format is defined and validated by
 * @deepseek-ai/dsh-plugin-market-index, which this module uses as the single
 * rule set — an index is built, then validated with the same parser every
 * host uses, so a document that leaves here cannot be one DSH rejects.
 *
 * What can be listed: an entry needs an npm package, an exact version, and
 * that version's publish time. The GitHub-only half of the list cannot be
 * expressed yet — format 1 wants a commit SHA per Git version, and this
 * repository records none.
 */
import semver from 'semver'
import { parseMarketIndex } from '@deepseek-ai/dsh-plugin-market-index'
import { slugOf, slugHref } from './terms.mjs'
import { dshRangeOf } from './dsh-range.mjs'

export const INDEX_ORIGIN = 'https://awesome-dsh-plugin.com'

/** Declaration groups shared by every plugin: the list's own categories. */
function categoryDeclarations(locales) {
  const categories = {}
  for (const locale of locales) {
    for (const [id, title] of Object.entries(locale.categories ?? {})) {
      if (typeof title !== 'string' || title === '') continue
      categories[id] ??= { title: {} }
      categories[id].title[locale.code] = title
    }
  }
  return categories
}

/** `owner/repo` and the optional `tree/<branch>/<dir>` subdirectory of one entry. */
function repositoryOf(url) {
  const path = url.replace('https://github.com/', '')
  const [owner, repo, ...rest] = path.split('/')
  const raw = rest[0] === 'tree' ? rest.slice(2).join('/') : ''
  // The format's directory grammar has no percent-escapes and no spaces; a
  // source URL may carry either (`DSH-based%20Agent Service`). The repository
  // link stays useful without the subdirectory, so an inexpressible one is
  // dropped rather than costing the whole plugin.
  let directory = ''
  try {
    directory = raw.split('/').map(decodeURIComponent).join('/')
  } catch {
    directory = ''
  }
  const expressible = directory !== '' && directory.split('/').every((segment) => /^[A-Za-z0-9._@+-]+$/.test(segment))
  return {
    url: `https://github.com/${owner}/${repo}`,
    ...expressible ? { directory } : {},
  }
}

/**
 * How much of a description the index carries, per language.
 *
 * The host fetches the whole document inside a fixed 15 s budget (dsh 0.2.1
 * `fetchTimeoutMs`), and the list's descriptions run to 4,480 characters —
 * 1.5 MB of the file for text no card renders past the first few lines.
 * 160 characters keeps the sentence that says what a plugin does and drops
 * the rest; the full text stays on the plugin's own page.
 */
const DESCRIPTION_LIMIT = 160

/** Cut at a word boundary where one is close enough, else exactly at the limit. */
function truncate(text) {
  if (text.length <= DESCRIPTION_LIMIT) return text
  const cut = text.slice(0, DESCRIPTION_LIMIT)
  const space = cut.lastIndexOf(' ')
  // A CJK description has no spaces at all; cutting mid-character is correct
  // there, so only use the word boundary when it is not leaving a stump.
  return `${space > DESCRIPTION_LIMIT - 24 ? cut.slice(0, space) : cut}…`
}

/** A LocalizedText value, or undefined when the entry has no usable text. */
function localized(description) {
  if (typeof description === 'string' && description.trim() !== '') return truncate(description.trim())
  if (typeof description !== 'object' || description === null) return undefined
  const text = {}
  for (const [language, value] of Object.entries(description)) {
    if (typeof value === 'string' && value.trim() !== '') text[language] = truncate(value.trim())
  }
  // The format requires `en` in an object form; a lone translation stays usable
  // as a plain string instead of dropping the description entirely.
  if (typeof text.en === 'string') return text
  return Object.values(text)[0]
}

/**
 * @param entries - one record per list entry (`url`, `name`, `category`, `description`).
 * @param npmMap - data/npm-map.json: url → { npm, version, publishedAt, enginesDsh }.
 * @param locales - site/locales.mjs: category titles per language.
 * @param origin - the site the index is served from.
 * @param downloads - data/downloads.json: url → { downloads } (last 30 days, npm).
 * @param stars - data/stars.json: url → { stars } (GitHub).
 * @returns the validated index plus coverage counts and per-entry refusals.
 */
export function buildMarketIndex({ entries, npmMap, locales, origin = INDEX_ORIGIN, downloads = {}, stars = {} }) {
  const categories = categoryDeclarations(locales)
  const spec = {
    format: 1,
    title: { en: 'Awesome DSH Plugin', zh: 'Awesome DSH Plugin 插件精选' },
    description: {
      en: 'Community-curated DeepSeek Harness (dsh) plugins, from the awesome-dsh-plugin.com list.',
      zh: '来自 awesome-dsh-plugin.com 的社区 DeepSeek Harness（dsh）插件精选。',
    },
    // Declared up front because format 1 refuses a plugin sort value whose key
    // this object does not declare. The Discover tab sorts by a declared key,
    // and without these a reader of 8,400 entries can only page through them in
    // list order or search — there is no "most used first".
    metadata: {
      categories,
      sortKeys: {
        downloads: { title: { en: 'npm downloads (30 days)', zh: 'npm 下载量（30 天）' }, order: 'desc' },
        stars: { title: { en: 'GitHub stars', zh: 'GitHub Star' }, order: 'desc' },
        updated: { title: { en: 'Last published', zh: '最近发布' }, order: 'desc' },
      },
    },
    plugins: [],
  }
  const indexUrl = `${origin}/index.json`
  const skipped = { noNpm: 0, noVersion: 0, noPublishTime: 0, refused: 0 }
  const refused = []
  // Which entry claimed each npm name. Format 1 keys plugins by name, so a
  // monorepo root and one of its subdirectories that resolve to the same
  // package can only be listed once - that row is spent, not the whole index.
  const claimed = new Map()

  for (const entry of entries) {
    const record = npmMap[entry.url]
    if (typeof record?.npm !== 'string' || record.npm === '') { skipped.noNpm += 1; continue }
    if (typeof record.version !== 'string' || record.version === '') { skipped.noVersion += 1; continue }
    if (!Number.isInteger(record.publishedAt)) { skipped.noPublishTime += 1; continue }

    const dsh = dshRangeOf(record)
    // Only the keys that hold a measurement: an absent value is omitted, while
    // a real zero stays (zero downloads is a fact, not a missing field).
    const sortKeys = {}
    const measured = (value) => typeof value === 'number' && Number.isFinite(value)
    const downloads30 = downloads[entry.url]?.downloads
    if (measured(downloads30)) sortKeys.downloads = downloads30
    const starCount = stars[entry.url]?.stars
    if (measured(starCount)) sortKeys.stars = starCount
    sortKeys.updated = record.publishedAt
    const description = localized(entry.description)
    const plugin = {
      name: record.npm,
      title: entry.name,
      ...(description === undefined ? {} : { description }),
      homepage: `${origin}/p/${slugHref(slugOf(entry.url))}/`,
      repository: repositoryOf(entry.url),
      // Everything the format defaults is left out: `keywords: []` and
      // `engines: {}` cost bytes in every one of ~3,000 entries and say
      // nothing. The parser fills both back in.
      metadata: { category: entry.category, sortKeys },
      versions: [{
        version: record.version,
        publishTimestamp: record.publishedAt,
        source: { type: 'npm' },
        ...(dsh === undefined ? {} : { engines: { dsh } }),
      }],
    }
    // A monorepo root and one of its subdirectories can resolve to the same
    // package (dsh-dots and dsh-dots/packages/dsh-dot-mcp both resolve to
    // dsh-dot-mcp), and format 1 keys plugins by name: the parser rejects the
    // document, not the second row. First entry in list order keeps the name.
    const owner = claimed.get(plugin.name)
    if (owner !== undefined) {
      skipped.refused += 1
      refused.push(`${entry.url}: ${plugin.name} is already listed by ${owner}`)
      continue
    }
    // Validate one plugin at a time so a single bad row costs that row, not
    // the whole index; the caller sees exactly which entry and why.
    try {
      parseMarketIndex({ ...spec, plugins: [plugin] }, indexUrl)
      spec.plugins.push(plugin)
      claimed.set(plugin.name, entry.url)
    } catch (error) {
      skipped.refused += 1
      refused.push(`${entry.url}: ${error.message}`)
    }
  }

  // The document as a whole, which is what a host actually parses.
  const index = parseMarketIndex(spec, indexUrl)
  return { index, skipped, refused }
}
