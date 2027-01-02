import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { load as yamlLoad } from 'js-yaml'
import { dumpEntry, readEntries, validateEntries } from './lib/entries.mjs'

const ENTRY = [
  'url: https://github.com/owner/repo',
  'name: owner/repo',
  'category: tools',
  'description:',
  '  en: One line.',
  '',
].join('\n')

const posix = (p) => p.split(sep).join('/')

// An entry's `file` is compared against `git diff --name-only` output and
// echoed into `::error file=…` annotations, both of which are POSIX on every
// platform. While it carried the host separator, check-submission.mjs on
// Windows found no entry in the diff and reported "no entry files added or
// changed — nothing to verify" for a pull request that plainly added one.
test('reports the entry path the way git prints it', t => {
  const dir = mkdtempSync(join(tmpdir(), 'awesome-entry-path-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(join(dir, 'owner__repo.yml'), ENTRY)

  const [entry] = readEntries(dir)
  assert.ok(entry, 'the fixture entry must load')
  assert.equal(entry.file, posix(join(dir, 'owner__repo.yml')))
  assert.equal(entry.file.includes('\\'), false, `entry.file must not carry a host separator: ${entry.file}`)

  // Exactly the comparison check-submission.mjs runs.
  const changed = new Set([posix(join(dir, 'owner__repo.yml'))])
  assert.equal(changed.has(entry.file), true, 'the diff/entry comparison must match')
})

// The shape that actually runs: PLUGINS_DIR is relative, and the diff prints
// `data/plugins/owner__repo.yml`.
test('a relative plugins directory compares equal to the diff', t => {
  const cwd = process.cwd()
  const dir = mkdtempSync(join(tmpdir(), 'awesome-entry-rel-'))
  mkdirSync(join(dir, 'data', 'plugins'), { recursive: true })
  writeFileSync(join(dir, 'data', 'plugins', 'owner__repo.yml'), ENTRY)
  process.chdir(dir)
  t.after(() => {
    process.chdir(cwd)
    rmSync(dir, { recursive: true, force: true })
  })

  const [entry] = readEntries()
  assert.equal(entry.file, 'data/plugins/owner__repo.yml')
  assert.equal(new Set(['data/plugins/owner__repo.yml']).has(entry.file), true)
})

test('icon: a GitHub-hosted raster tile is accepted, foreign hosts and SVG are refused', () => {
  const base = { url: 'https://github.com/owner/repo', name: 'owner/repo', category: 'ui', description: { en: 'One line.' } }
  const ok = validateEntries([{ ...base, icon: 'https://raw.githubusercontent.com/owner/repo/main/assets/icon-180.png' }])
  assert.deepEqual(ok, [])
  const foreign = validateEntries([{ ...base, icon: 'https://evil.example/icon.png' }])
  assert.equal(foreign.some((p) => p.includes('"icon" must be hosted on GitHub')), true, foreign.join('\n'))
  const svg = validateEntries([{ ...base, icon: 'https://raw.githubusercontent.com/owner/repo/main/assets/icon.svg' }])
  assert.equal(svg.some((p) => p.includes('raster image')), true, svg.join('\n'))
})

test('dumpEntry preserves icon and tarball fields on round-trip', () => {
  const entry = {
    url: 'https://github.com/owner/repo',
    name: 'owner/repo',
    category: 'ui',
    description: { en: 'One line.' },
    icon: 'https://raw.githubusercontent.com/owner/repo/main/assets/icon.png',
    tarball: 'https://github.com/owner/repo/releases/download/v1.0.0/pkg.tgz',
  }
  const dumped = dumpEntry(entry)
  assert.equal(dumped.includes('icon: https://raw.githubusercontent.com/owner/repo/main/assets/icon.png'), true, dumped)
  assert.equal(dumped.includes('tarball: https://github.com/owner/repo/releases/download/v1.0.0/pkg.tgz'), true, dumped)
  const parsed = yamlLoad(dumped)
  assert.equal(parsed.icon, entry.icon)
  assert.equal(parsed.tarball, entry.tarball)
  assert.deepEqual(validateEntries([parsed]), [])
})

test('validateEntries catches duplicate URLs that differ only by owner/repo case or trailing slash', () => {
  const a = { url: 'https://github.com/Owner/Repo', name: 'Owner/Repo', category: 'ui', description: { en: 'One.' }, file: 'data/plugins/Owner__Repo.yml' }
  const b = { url: 'https://github.com/owner/repo/', name: 'owner/repo', category: 'ui', description: { en: 'Two.' }, file: 'data/plugins/owner__repo.yml' }
  const problems = validateEntries([a, b])
  assert.equal(problems.some((p) => p.includes('duplicate url')), true, problems.join('\n'))
})

test('validateEntries keeps distinct monorepo subpath casing, queries, and fragments separate', () => {
  const subA = { url: 'https://github.com/owner/repo/tree/main/packages/Foo', name: 'owner/repo#Foo', category: 'ui', description: { en: 'Foo.' }, file: 'data/plugins/owner__repo--packages-Foo.yml' }
  const subB = { url: 'https://github.com/owner/repo/tree/main/packages/foo', name: 'owner/repo#foo', category: 'ui', description: { en: 'foo.' }, file: 'data/plugins/owner__repo--packages-foo.yml' }
  const problemsSub = validateEntries([subA, subB])
  assert.equal(problemsSub.some((p) => p.includes('duplicate url')), false, problemsSub.join('\n'))

  const qA = { url: 'https://github.com/owner/repo?variant=a', name: 'owner/repo', category: 'ui', description: { en: 'A.' } }
  const qB = { url: 'https://github.com/owner/repo?variant=b', name: 'owner/repo', category: 'ui', description: { en: 'B.' } }
  assert.equal(validateEntries([qA, qB]).some((p) => p.includes('duplicate url')), false)

  const hA = { url: 'https://github.com/owner/repo#one', name: 'owner/repo', category: 'ui', description: { en: 'One.' } }
  const hB = { url: 'https://github.com/owner/repo#two', name: 'owner/repo', category: 'ui', description: { en: 'Two.' } }
  assert.equal(validateEntries([hA, hB]).some((p) => p.includes('duplicate url')), false)
})
