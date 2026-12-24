import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fillMissingAddedDates, firstAddedDate, syncAddedDates } from './lib/added-dates.mjs'

function repository(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'awesome-added-date-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', windowsHide: true })
  git('init', '-q', '-b', 'main')
  git('config', 'user.name', 'Date fixture')
  git('config', 'user.email', 'fixture@example.invalid')
  const commit = (date) => execFileSync('git', ['commit', '-qm', 'fixture'], {
    cwd, windowsHide: true,
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  })
  writeFileSync(join(cwd, 'base'), 'base')
  git('add', 'base')
  commit('2026-08-01T00:00:00Z')
  return { cwd, git, commit }
}

test('finds an entry renamed to its canonical path in a merge resolution', t => {
  const { cwd, git, commit } = repository(t)
  git('switch', '-qc', 'topic')
  writeFileSync(join(cwd, 'old.yml'), 'url: https://github.com/owner/repo')
  git('add', 'old.yml')
  commit('2026-08-02T00:00:00Z')
  git('switch', '-q', 'main')
  git('merge', '--no-ff', '--no-commit', 'topic')
  git('mv', 'old.yml', 'canonical.yml')
  commit('2026-08-03T00:00:00Z')
  assert.equal(git('log', '--diff-filter=A', '--format=%cI', '--', 'canonical.yml').trim(), '')
  assert.equal(firstAddedDate('canonical.yml', cwd), '2026-08-03T00:00:00.000Z')
})

test('keeps the original topic-branch date for a normal merged addition', t => {
  const { cwd, git, commit } = repository(t)
  git('switch', '-qc', 'topic')
  writeFileSync(join(cwd, 'plugin.yml'), 'entry')
  git('add', 'plugin.yml')
  commit('2026-08-02T00:00:00Z')
  git('switch', '-q', 'main')
  git('merge', '--no-ff', '--no-commit', 'topic')
  commit('2026-08-03T00:00:00Z')
  assert.equal(firstAddedDate('plugin.yml', cwd), '2026-08-02T00:00:00.000Z')
})

test('does not invent dates for uncommitted files', t => {
  const { cwd } = repository(t)
  writeFileSync(join(cwd, 'pending.yml'), 'entry')
  assert.equal(firstAddedDate('pending.yml', cwd), null)
})

test('fillMissingAddedDates skips full-history walk for small undated sets', () => {
  let fullHistoryCalls = 0
  const dates = { 'https://github.com/a/pinned': '2026-08-14' }
  const ordered = [
    { url: 'https://github.com/a/pinned' },
    { url: 'https://github.com/b/new-one' },
  ]
  const entryFiles = {
    'https://github.com/a/pinned': 'data/plugins/a__pinned.yml',
    'https://github.com/b/new-one': 'data/plugins/b__new-one.yml',
  }
  const lookedUp = []
  const remaining = fillMissingAddedDates({
    ordered,
    dates,
    entryFiles,
    deriveFullHistory: () => { fullHistoryCalls++ },
    lookupFile: (f) => { lookedUp.push(f); return '2026-12-23T12:00:00.000Z' },
    smallLimit: 50,
  })
  assert.equal(fullHistoryCalls, 0)
  assert.deepEqual(lookedUp, ['data/plugins/b__new-one.yml'])
  assert.deepEqual(remaining, [])
  assert.equal(dates['https://github.com/a/pinned'], '2026-08-14')
  assert.equal(dates['https://github.com/b/new-one'], '2026-12-23T12:00:00.000Z')
})

test('fillMissingAddedDates falls back to full-history walk above smallLimit', () => {
  let fullHistoryCalls = 0
  const dates = {}
  const ordered = [
    { url: 'https://github.com/a/one' },
    { url: 'https://github.com/b/two' },
    { url: 'https://github.com/c/three' },
  ]
  const entryFiles = {
    'https://github.com/a/one': 'data/plugins/a__one.yml',
    'https://github.com/b/two': 'data/plugins/b__two.yml',
    'https://github.com/c/three': 'data/plugins/c__three.yml',
  }
  const remaining = fillMissingAddedDates({
    ordered,
    dates,
    entryFiles,
    deriveFullHistory: () => {
      fullHistoryCalls++
      dates['https://github.com/a/one'] = '2026-09-01T00:00:00.000Z'
      dates['https://github.com/b/two'] = '2026-09-02T00:00:00.000Z'
    },
    lookupFile: () => '2026-09-03T00:00:00.000Z',
    smallLimit: 2,
  })
  assert.equal(fullHistoryCalls, 1)
  assert.deepEqual(remaining, [])
  assert.equal(dates['https://github.com/a/one'], '2026-09-01T00:00:00.000Z')
  assert.equal(dates['https://github.com/c/three'], '2026-09-03T00:00:00.000Z')
})

test('fillMissingAddedDates returns uncommitted entries as still undated', () => {
  const dates = {}
  const ordered = [{ url: 'https://github.com/x/uncommitted' }]
  const remaining = fillMissingAddedDates({
    ordered,
    dates,
    entryFiles: { 'https://github.com/x/uncommitted': 'data/plugins/x__uncommitted.yml' },
    deriveFullHistory: () => {},
    lookupFile: () => null,
  })
  assert.equal(remaining.length, 1)
  assert.equal(remaining[0].url, 'https://github.com/x/uncommitted')
})

test('syncAddedDates appends missing dates without overwriting existing pins', () => {
  const existingDates = { 'https://github.com/a/pinned': '2026-08-14' }
  const entries = [
    { url: 'https://github.com/a/pinned', file: 'data/plugins/a__pinned.yml' },
    { url: 'https://github.com/b/new', file: 'data/plugins/b__new.yml' },
    { url: 'https://github.com/c/uncommitted', file: 'data/plugins/c__uncommitted.yml' },
  ]
  const { dates, added } = syncAddedDates({
    entries,
    existingDates,
    lookupFile: (f) => (f.includes('b__new') ? '2026-12-23T10:00:00.000Z' : null),
  })
  assert.equal(dates['https://github.com/a/pinned'], '2026-08-14')
  assert.equal(dates['https://github.com/b/new'], '2026-12-23T10:00:00.000Z')
  assert.equal(dates['https://github.com/c/uncommitted'], undefined)
  assert.equal(added.length, 1)
  assert.equal(added[0].url, 'https://github.com/b/new')
})
