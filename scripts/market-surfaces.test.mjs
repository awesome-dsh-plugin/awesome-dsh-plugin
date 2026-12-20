import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from 'js-yaml'
import LOCALES from '../site/locales.mjs'
import { dumpEntry, validateEntries } from './lib/entries.mjs'
import { buildMarketIndex } from './lib/market-index.mjs'

const entry = {
  url: 'https://github.com/example/dsh-tool',
  name: 'example/dsh-tool',
  category: 'tools',
  description: { en: 'Provides a tool.' },
}
const npmMap = { [entry.url]: { npm: 'dsh-tool', version: '1.0.0', publishedAt: 1763200000 } }

test('declared surfaces survive YAML and the format-1 parser as labels', () => {
  const declared = { ...entry, surfaces: ['acp', 'headless'] }
  assert.deepEqual(validateEntries([declared]), [])
  const saved = load(dumpEntry(declared))
  assert.deepEqual(saved.surfaces, declared.surfaces)
  const { index } = buildMarketIndex({ entries: [saved], npmMap, locales: LOCALES })
  assert.deepEqual(index.plugins[0].metadata.labels, ['surface-acp', 'surface-headless'])
  assert.equal(index.metadata.labels['surface-acp'].title.en, 'ACP')
})

test('a missing declaration leaves support unknown', () => {
  const { index } = buildMarketIndex({ entries: [entry], npmMap, locales: LOCALES })
  assert.deepEqual(index.plugins[0].metadata.labels, [])
})

test('surfaces must be a non-empty list of distinct supported names', () => {
  for (const surfaces of [null, 'web', [], ['web', 'web'], ['desktop'], [['sdk']]]) {
    assert.match(validateEntries([{ ...entry, surfaces }]).join('\n'), /"surfaces" must/)
  }
})
