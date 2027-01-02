// Per-category Markdown catalog and machine-readable indexes.
//
// The READMEs are generated from data/plugins/*.yml and stay the canonical
// awesome-list document. These files are the same catalog split by category:
// small enough to open quickly or hand to an AI agent without loading the
// multi-megabyte READMEs. Keeping them in the generator means they can never
// drift from the entries the READMEs list.

import { BASE_LOCALE, CAT_EMOJI, CAT_IDS } from './entries.mjs'

export const CATALOG_DIR = 'catalog'
export const CATALOG_INDEX_FILE = 'catalog/index.json'
export const LLMS_FILE = 'llms.txt'

export const SITE_ORIGIN = 'https://awesome-dsh-plugin.com'
export const REPO_RAW_BASE = 'https://raw.githubusercontent.com/awesome-dsh-plugin/awesome-dsh-plugin/main'

/**
 * A description is prose supplied by a contributor, but it lands in a Markdown
 * document, and `[like this]` is a link reference there. remark-lint fails the
 * whole README on one — "expected corresponding definition", the entire
 * awesome-lint step red for everybody — so a plugin that says its marker looks
 * like [Shot N HH:mm] takes CI down and the author has no way to know why.
 *
 * Escape the opening bracket, but only where it really is a stray reference:
 *
 *   `[存档 N]`        inside a code span — remark ignores it, and a backslash
 *                     there would RENDER, so code spans are skipped entirely
 *   [label](url)      a real inline link; three entries depend on these
 *   \[ENGRAM\]        the author escaped it by hand already
 */
export const escapeRefs = (s) =>
  s
    .split(/(`[^`]*`)/)
    .map((part, i) => (i % 2 ? part : part.replace(/(^|[^\\])\[(?![^\]]*\]\()/g, '$1\\[')))
    .join('')

/** Translated categories carry an emoji prefix on headings; English does not. */
export function categoryHeading(loc, id) {
  const name = loc.categories[id]
  return loc.code === 'en' ? name : `${CAT_EMOJI[id]} ${name}`
}

/** One plugin row, shared by the READMEs and the per-category files. */
export function entryLine(loc, e) {
  const d = e.description[loc.code] ?? e.description[BASE_LOCALE]
  return `- [${e.name}](${e.url}) ${loc.sep} ${escapeRefs(d)}`
}

export function usedCategories(ordered) {
  return CAT_IDS.filter((id) => ordered.some((e) => e.category === id))
}

export function catalogFile(loc, id) {
  return `${CATALOG_DIR}/${loc.code}/${id}.md`
}

export function renderCategoryFile(loc, id, ordered) {
  const items = ordered.filter((e) => e.category === id)
  const back =
    loc.code === 'zh'
      ? `[README](../../${loc.readme}) · [全部分类索引](../../${LLMS_FILE}) · [网页版](${SITE_ORIGIN}${loc.urlPath}${id}/)`
      : `[README](../../${loc.readme}) · [Catalog index](../../${LLMS_FILE}) · [Web view](${SITE_ORIGIN}${loc.urlPath}${id}/)`
  const summary = loc.code === 'zh' ? `共 ${items.length} 个插件。` : `${items.length} plugins.`
  const rows = items.map((e) => entryLine(loc, e)).join('\n')
  return `# ${categoryHeading(loc, id)}\n\n${back}\n\n${summary}\n\n${rows}\n`
}

export function renderCatalogIndex(locales, ordered) {
  const used = usedCategories(ordered)
  const doc = {
    name: 'Awesome DSH Plugin',
    description: 'A curated list of DeepSeek Harness (dsh) plugins, split into one Markdown file per category.',
    homepage: SITE_ORIGIN,
    schemaVersion: 1,
    entries: ordered.length,
    categories: used.length,
    source: 'data/plugins/<owner>__<repo>.yml',
    locales: locales.map((loc) => ({
      code: loc.code,
      readme: loc.readme,
      categories: used.map((id) => ({
        id,
        name: loc.categories[id],
        count: ordered.filter((e) => e.category === id).length,
        file: catalogFile(loc, id),
        url: `${REPO_RAW_BASE}/${catalogFile(loc, id)}`,
        site: `${SITE_ORIGIN}${loc.urlPath}${id}/`,
      })),
    })),
  }
  return `${JSON.stringify(doc, null, 2)}\n`
}

export function renderLlms(locales, ordered) {
  const used = usedCategories(ordered)
  const lines = [
    '# Awesome DSH Plugin',
    '',
    `> A curated list of ${ordered.length} community plugins for DeepSeek Harness (dsh), published as one Markdown file per category for fast reading and retrieval.`,
    '',
    'The canonical data is one YAML file per plugin under `data/plugins/`. Category files list one plugin per line as `- [name](url) - description`; Chinese files use an em dash as the separator.',
    '',
    '## Start here',
    '',
    `- [Website](${SITE_ORIGIN}/) — searchable catalog with install commands`,
    `- [English README](${REPO_RAW_BASE}/README.md)`,
    `- [中文 README](${REPO_RAW_BASE}/README.zh.md)`,
    `- [Catalog index (JSON)](${REPO_RAW_BASE}/${CATALOG_INDEX_FILE}) — per-category counts, file paths and absolute URLs`,
    '- [Source entries](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/tree/main/data/plugins) — one YAML per plugin',
    '',
  ]
  for (const loc of locales) {
    lines.push(loc.code === 'zh' ? '## 中文分类' : '## English catalog', '')
    for (const id of used) {
      const n = ordered.filter((e) => e.category === id).length
      const label = loc.code === 'zh' ? `${n} 个插件` : `${n} plugins`
      lines.push(`- [${categoryHeading(loc, id)}](${REPO_RAW_BASE}/${catalogFile(loc, id)}) — ${label}`)
    }
    lines.push('')
  }
  return lines.join('\n')
}

export function renderReadmeCatalog(loc, ordered) {
  const used = usedCategories(ordered)
  const head = loc.code === 'zh' ? ['分类', '插件数', '独立文件'] : ['Category', 'Plugins', 'Standalone file']
  const cells = used.map((id) => {
    const n = ordered.filter((e) => e.category === id).length
    const file = catalogFile(loc, id)
    return [loc.categories[id], String(n), `[${file}](${file})`]
  })
  // awesome-lint enforces aligned table pipes, so pad every column to its
  // widest cell. Display-width helpers are unnecessary here: the linter
  // compares the source strings cell by cell.
  const widths = head.map((h, i) => Math.max(h.length, ...cells.map((row) => row[i].length)))
  const row = (cols) => `| ${cols.map((c, i) => c.padEnd(widths[i])).join(' | ')} |`
  const intro =
    loc.code === 'zh'
      ? `**想按分类单独看？** 每个分类也会单独发布成一个 Markdown 文件，方便快速打开和 AI/agent 检索；完整索引见 [${LLMS_FILE}](${LLMS_FILE})。`
      : `**Prefer one file per category?** Each category is also published as a standalone Markdown file for faster reading and AI/agent retrieval; see [${LLMS_FILE}](${LLMS_FILE}) for the full index.`
  const separator = widths.map((w) => '-'.repeat(w))
  const table = [row(head), row(separator), ...cells.map(row)].join('\n')
  return `${intro}\n\n${table}`
}
