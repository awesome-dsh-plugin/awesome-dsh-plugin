import assert from 'node:assert/strict'
import test from 'node:test'
import LOCALES from '../site/locales.mjs'
import {
  CATALOG_INDEX_FILE,
  LLMS_FILE,
  REPO_RAW_BASE,
  catalogFile,
  categoryHeading,
  entryLine,
  renderCatalogIndex,
  renderCategoryFile,
  renderLlms,
  renderReadmeCatalog,
  usedCategories,
} from './lib/catalog.mjs'

const [en, zh] = LOCALES

const entries = [
  {
    url: 'https://github.com/acme/dsh-first',
    name: 'acme/dsh-first',
    category: 'ui',
    description: {
      en: 'First UI plugin, with a [Shot 1] marker.',
      zh: '第一个 UI 插件。',
    },
  },
  {
    url: 'https://github.com/acme/dsh-second',
    name: 'acme/dsh-second',
    category: 'tools',
    description: {
      en: 'Second tools plugin.',
      zh: '第二个工具插件。',
    },
  },
  {
    url: 'https://github.com/acme/dsh-third',
    name: 'acme/dsh-third',
    category: 'ui',
    description: { en: 'Untranslated UI plugin.' },
  },
]

test('entryLine shares the README row format and escapes stray references', () => {
  assert.equal(
    entryLine(en, entries[0]),
    '- [acme/dsh-first](https://github.com/acme/dsh-first) - First UI plugin, with a \\[Shot 1] marker.',
  )
  assert.equal(
    entryLine(zh, entries[0]),
    '- [acme/dsh-first](https://github.com/acme/dsh-first) — 第一个 UI 插件。',
  )
})

test('untranslated entries fall back to the base locale in category files', () => {
  const file = renderCategoryFile(zh, 'ui', entries)
  assert.match(file, /^- \[acme\/dsh-third\]\(https:\/\/github\.com\/acme\/dsh-third\) — Untranslated UI plugin\.$/m)
  assert.ok(!file.includes('acme/dsh-second'), 'entries from other categories are excluded')
})

test('category files carry heading, count, backlinks and only their own entries', () => {
  const file = renderCategoryFile(en, 'ui', entries)
  assert.ok(file.startsWith('# UI Enhancements\n\n'))
  assert.match(file, /\[README\]\(\.\.\/\.\.\/README\.md\)/)
  assert.match(file, /\[Catalog index\]\(\.\.\/\.\.\/llms\.txt\)/)
  assert.match(file, /\[Web view\]\(https:\/\/awesome-dsh-plugin\.com\/ui\/\)/)
  assert.match(file, /\n2 plugins\.\n\n/)
  assert.equal((file.match(/^- \[/gm) ?? []).length, 2)
  assert.ok(!file.includes('acme/dsh-second'))

  const zhFile = renderCategoryFile(zh, 'ui', entries)
  assert.ok(zhFile.startsWith(`# ${categoryHeading(zh, 'ui')}\n\n`))
  assert.match(zhFile, /\[README\]\(\.\.\/\.\.\/README\.zh\.md\)/)
  assert.match(zhFile, /共 2 个插件。/)
})

test('catalog file paths are per-locale and category', () => {
  assert.equal(catalogFile(en, 'ui'), 'catalog/en/ui.md')
  assert.equal(catalogFile(zh, 'tools'), 'catalog/zh/tools.md')
})

test('usedCategories keeps canonical order and skips empty categories', () => {
  assert.deepEqual(usedCategories(entries), ['ui', 'tools'])
})

test('JSON index lists both locales with absolute URLs and counts', () => {
  const doc = JSON.parse(renderCatalogIndex(LOCALES, entries))
  assert.equal(doc.entries, 3)
  assert.equal(doc.categories, 2)
  assert.equal(doc.locales.length, 2)
  const enUi = doc.locales[0].categories.find((c) => c.id === 'ui')
  assert.deepEqual(enUi, {
    id: 'ui',
    name: en.categories.ui,
    count: 2,
    file: 'catalog/en/ui.md',
    url: `${REPO_RAW_BASE}/catalog/en/ui.md`,
    site: 'https://awesome-dsh-plugin.com/ui/',
  })
  const zhTools = doc.locales[1].categories.find((c) => c.id === 'tools')
  assert.equal(zhTools.site, 'https://awesome-dsh-plugin.com/zh/tools/')
})

test('llms.txt indexes the category files for every locale', () => {
  const text = renderLlms(LOCALES, entries)
  assert.match(text, /^# Awesome DSH Plugin\n\n> A curated list of 3 community plugins/)
  assert.ok(text.includes(`${REPO_RAW_BASE}/catalog/en/ui.md`) && text.includes('2 plugins'))
  assert.ok(text.includes(`${REPO_RAW_BASE}/catalog/zh/ui.md`) && text.includes('2 个插件'))
  assert.ok(text.includes(`${REPO_RAW_BASE}/${CATALOG_INDEX_FILE}`))
})

test('README catalog table links every category file and aligns its pipes', () => {
  for (const loc of LOCALES) {
    const block = renderReadmeCatalog(loc, entries)
    assert.ok(block.includes(`[catalog/${loc.code}/ui.md](catalog/${loc.code}/ui.md)`))
    assert.ok(block.includes(`[catalog/${loc.code}/tools.md](catalog/${loc.code}/tools.md)`))
    const rows = block.split('\n').filter((line) => line.startsWith('|'))
    const pipeColumns = rows.map((line) => [...line].flatMap((ch, i) => (ch === '|' ? [i] : [])))
    assert.ok(pipeColumns.every((cols) => cols.join(',') === pipeColumns[0].join(',')), 'table pipes align')
  }
})
