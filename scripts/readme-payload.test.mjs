import assert from 'node:assert/strict'
import test from 'node:test'
import { buildReadmesPayload } from './lib/readme-payload.mjs'

const locales = [{ code: 'en' }, { code: 'zh' }]
const ordered = [{ url: 'https://github.com/o/r' }]
const base = { readmes: {}, ordered, locales, origin: 'https://example.test', updated: 'now' }

test('entry objects contain only locale keys — fetchedAt is a sibling top-level map', () => {
  const url = ordered[0].url
  const payload = buildReadmesPayload({
    ...base,
    readmes: { [url]: { en: { md: '# hi' }, zh: { md: '# 你好' }, fetchedAt: '2026-11-27' } },
  })
  assert.deepEqual(Object.keys(payload.readmes[url]).sort(), ['en', 'zh'])
  assert.equal(payload.fetchedAt[url], '2026-11-27')
})

test('unlisted entries are excluded from both maps', () => {
  const listed = ordered[0].url
  const other = 'https://github.com/other/repo'
  const payload = buildReadmesPayload({
    ...base,
    readmes: {
      [listed]: { en: { md: 'a' }, fetchedAt: '2026-11-27' },
      [other]: { en: { md: 'b' }, fetchedAt: '2026-11-26' },
    },
  })
  assert.deepEqual(Object.keys(payload.readmes), [listed])
  assert.deepEqual(Object.keys(payload.fetchedAt), [listed])
})

test('a legacy row without fetchedAt records null, keeping the key present', () => {
  const url = ordered[0].url
  const payload = buildReadmesPayload({ ...base, readmes: { [url]: { en: { md: 'a' } } } })
  assert.ok(Object.hasOwn(payload.fetchedAt, url))
  assert.equal(payload.fetchedAt[url], null)
})

test('entries with no README in any locale are skipped entirely', () => {
  const url = ordered[0].url
  const payload = buildReadmesPayload({ ...base, readmes: { [url]: { ja: { md: 'x' }, fetchedAt: '2026-11-27' } } })
  assert.equal(payload.count, 0)
  assert.deepEqual(payload.readmes, {})
  assert.deepEqual(payload.fetchedAt, {})
})