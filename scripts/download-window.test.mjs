import test from 'node:test'
import assert from 'node:assert/strict'
import {
  downloadWindow,
  downloadResult,
  npmmirrorDownloadResult,
  existingNpmEntry,
  combineDownloads,
} from './download-window.mjs'

test('30 inclusive UTC days ending yesterday, including leap/year boundaries', () => {
  assert.deepEqual(downloadWindow(new Date('2026-09-17T01:00:00Z')), { start: '2026-08-18', end: '2026-09-16' })
  assert.deepEqual(downloadWindow(new Date('2024-03-01T00:00:00Z')), { start: '2024-01-31', end: '2024-02-29' })
  assert.deepEqual(downloadWindow(new Date('2026-01-01T00:00:00Z')), { start: '2025-12-02', end: '2025-12-31' })
})
const window = { start: '2026-08-18', end: '2026-09-16' }
const row = { ...window, package: 'example', downloads: 0 }
test('single and bulk shapes preserve genuine zero and period', () => {
  const expected = { ...window, downloads: 0, checkedAt: '2026-09-17' }
  assert.deepEqual(downloadResult(row, 'example', window, '2026-09-17'), expected)
  assert.deepEqual(downloadResult({ example: row }, 'example', window, '2026-09-17'), expected)
})
test('missing, stale, mismatched and malformed statistics fail instead of inventing zero', () => {
  for (const body of [null, {}, { example: null }, { error: 'not found' },
    { ...row, end: '2026-09-11' }, { ...row, package: 'other' },
    ...[-1, 1.5, NaN, Infinity, '3'].map(downloads => ({ ...row, downloads }))]) {
    assert.throws(() => downloadResult(body, 'example', window, '2026-09-17'))
  }
})

test('npmmirrorDownloadResult treats 404 as genuine zero and validates 200 payloads strictly', () => {
  assert.equal(npmmirrorDownloadResult(404, { error: '[NOT_FOUND]' }, 'example', window), 0)
  assert.equal(npmmirrorDownloadResult(200, { ...window, package: 'example', downloads: 420 }, 'example', window), 420)
  assert.equal(npmmirrorDownloadResult(200, { ...window, package: '@scope/pkg', downloads: 0 }, '@scope/pkg', window), 0)
  for (const [status, body] of [
    [500, null],
    [200, null],
    [200, { ...window, package: 'other', downloads: 5 }],
    [200, { ...window, end: '2026-09-10', package: 'example', downloads: 5 }],
    [200, { ...window, package: 'example', downloads: -1 }],
  ]) {
    assert.throws(() => npmmirrorDownloadResult(status, body, 'example', window))
  }
})

test('combineDownloads adds npm + npmmirror, carries forward same-window mirror cache, and never invents zero on failure', () => {
  const npmEntry = { downloads: 1000, checkedAt: '2026-09-17', ...window }
  assert.deepEqual(combineDownloads(npmEntry, 750), {
    downloads: 1750,
    npm: 1000,
    npmmirror: 750,
    checkedAt: '2026-09-17',
    ...window,
  })
  // Mirror probe failed, same-window previous entry has cached mirror count -> carry forward.
  assert.deepEqual(combineDownloads(npmEntry, null, { ...window, npmmirror: 600 }), {
    downloads: 1600,
    npm: 1000,
    npmmirror: 600,
    checkedAt: '2026-09-17',
    ...window,
  })
  // Mirror probe failed, no same-window cache -> omit npmmirror instead of fabricating 0.
  assert.deepEqual(combineDownloads(npmEntry, null, { start: '2026-08-01', end: '2026-08-30', npmmirror: 600 }), {
    downloads: 1000,
    npm: 1000,
    checkedAt: '2026-09-17',
    ...window,
  })
  assert.deepEqual(existingNpmEntry({ downloads: 1000, checkedAt: '2026-09-17', ...window }, window), npmEntry)
  assert.deepEqual(existingNpmEntry({ downloads: 1750, npm: 1000, npmmirror: 750, checkedAt: '2026-09-17', ...window }, window), npmEntry)
})
