import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  SCANNER_SCHEMA, factsFromScan, rememberPrevious, repoOf, scanDirectory, scanSourceFor, shouldRescan, subdirOf,
} from './lib/capabilities.mjs'

// The values in these tests are not invented: the scanner responses are the
// shape `dsh-trust-check@0.1.13 --json` actually printed for
// @anionex/dsh-vision-toolkit and for a quiet theme package, measured
// 2026-09-24. A test that restated the docs instead would have passed while
// the five fields below were wrong.

test('names the repository and the subdirectory a URL points at', () => {
  assert.equal(repoOf('https://github.com/omdsh-dev/dsh-mnemon'), 'omdsh-dev/dsh-mnemon')
  assert.equal(repoOf('https://github.com/zhu1090093659/dsh-web/tree/main/packages/dsh-task-board'), 'zhu1090093659/dsh-web')
  assert.equal(repoOf('https://github.com/'), null)
  assert.equal(subdirOf('https://github.com/zhu1090093659/dsh-web/tree/main/packages/dsh-task-board'), 'packages/dsh-task-board')
  assert.equal(subdirOf('https://github.com/o/r/tree/main/plugins/tree/dsh'), 'plugins/tree/dsh')
  assert.equal(subdirOf('https://github.com/omdsh-dev/dsh-mnemon'), null)
})

test('prefers the npm package, then the author tarball, then the repository', () => {
  const url = 'https://github.com/anionex/dsh-vision-toolkit'
  assert.deepEqual(
    scanSourceFor({ url }, { [url]: { npm: '@anionex/dsh-vision-toolkit', version: '0.1.45' } }),
    {
      kind: 'npm',
      url: 'https://registry.npmjs.org/@anionex/dsh-vision-toolkit/-/dsh-vision-toolkit-0.1.45.tgz',
      spec: 'npm:@anionex/dsh-vision-toolkit@0.1.45',
      version: '0.1.45',
    },
  )
  // A prebuilt release with no npm package: the author's tarball IS the
  // distribution, so scanning the repository instead would describe source
  // nobody installs.
  assert.deepEqual(
    scanSourceFor({ url }, {}, { [url]: 'https://github.com/o/r/releases/latest/download/x.tgz' }),
    { kind: 'tarball', url: 'https://github.com/o/r/releases/latest/download/x.tgz', spec: `tarball:${url}`, version: null },
  )
  // Neither: the same artifact pnpm fetches for a `github:` spec, with HEAD so
  // no branch name (or API call) is needed.
  assert.deepEqual(
    scanSourceFor({ url }),
    { kind: 'github', url: 'https://codeload.github.com/anionex/dsh-vision-toolkit/tar.gz/HEAD', spec: 'github:anionex/dsh-vision-toolkit', version: null },
  )
})

function archiveRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'capabilities-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

test('npm and release tarballs already contain the package at their root', (t) => {
  const root = archiveRoot(t)
  const url = 'https://github.com/o/r/tree/main/plugins/dsh'
  const npm = scanSourceFor({ url }, { [url]: { npm: 'dsh-example', version: '1.0.0' } })
  const release = scanSourceFor({ url }, {}, { [url]: { tarball: 'https://github.com/o/r/releases/download/v1/plugin.tgz' } })
  assert.equal(scanDirectory(root, url, npm.kind), root)
  assert.equal(scanDirectory(root, url, release.kind), root)
})

test('GitHub archives require the exact listed directory and never follow links', (t) => {
  const root = archiveRoot(t)
  const repo = 'https://github.com/o/r'
  const url = `${repo}/tree/main/plugins/dsh`
  const { kind } = scanSourceFor({ url })
  assert.equal(scanDirectory(root, repo, kind), root)
  assert.throws(() => scanDirectory(root, url, kind), /no such subdirectory/)
  mkdirSync(join(root, 'plugins', 'dsh'), { recursive: true })
  assert.equal(scanDirectory(root, url, kind), join(root, 'plugins', 'dsh'))
  for (const sub of ['plugins/..', '../outside', 'plugins/../plugins/dsh', '..\\\\outside', '/absolute', 'C:/absolute']) {
    assert.throws(() => scanDirectory(root, `${repo}/tree/main/${sub}`, kind), /invalid subdirectory/)
  }
  symlinkSync(join(root, 'plugins'), join(root, 'alias'), 'junction')
  assert.throws(() => scanDirectory(root, `${repo}/tree/main/alias/dsh`, kind), /no such subdirectory/)
  assert.throws(() => scanDirectory(join(root, 'alias'), url, 'npm'), /invalid archive root/)
})

test('rescan decisions follow the release, then age', () => {
  const stored = { version: '0.1.45', scannedAt: '2026-09-24T00:00:00Z' }
  const now = Date.parse('2026-09-24T12:00:00Z')
  // Same release, npm source: the facts still describe what would be installed.
  assert.equal(shouldRescan(stored, { version: '0.1.45' }, now, 7), false)
  // A new release invalidates them — they describe a build nobody installs.
  assert.equal(shouldRescan(stored, { version: '0.1.46' }, now, 7), true)
  // No record at all is always a scan.
  assert.equal(shouldRescan(undefined, { version: null }, now, 7), true)
  // A branch source has no version to compare, so it expires by AGE: three
  // days inside a seven-day window is fresh, thirty days is not.
  assert.equal(shouldRescan(stored, { version: null }, now, 7), false)
  assert.equal(shouldRescan(stored, { version: null }, Date.parse('2026-10-24T00:00:00Z'), 7), true)
  // An unreadable timestamp is not evidence of freshness.
  assert.equal(shouldRescan({ version: null, scannedAt: 'not a date' }, { version: null }, now, 7), true)
})

test('stores the capability shape the scanner printed, and nothing else', () => {
  const facts = factsFromScan({
    schemaVersion: SCANNER_SCHEMA,
    plugins: [{
      name: '@anionex/dsh-vision-toolkit',
      version: '0.1.45',
      spec: 'npm:@anionex/dsh-vision-toolkit@0.1.45',
      capabilities: ['shell', 'fs-write', 'fs-read', 'network', 'credentials', 'env', 'host-runtime', 'shell', ''],
      redLines: ['reads credentials/secrets AND has network access'],
      score: 28,
      band: 'red',
    }],
  }, { spec: 'fallback', version: null, tool: 'dsh-trust-check@0.2.1', now: '2026-09-24T12:00:00Z' })

  assert.deepEqual(facts, {
    version: '0.1.45',
    spec: 'npm:@anionex/dsh-vision-toolkit@0.1.45',
    capabilities: ['shell', 'fs-write', 'fs-read', 'network', 'credentials', 'env', 'host-runtime'],
    redLines: ['reads credentials/secrets AND has network access'],
    scannedAt: '2026-09-24T12:00:00Z',
    tool: 'dsh-trust-check@0.2.1',
  })
  // `score` and `band` are dropped on purpose: upstream says the band is not a
  // pre-install verdict, and a number ranking plugins safe/unsafe is the badge
  // this feature exists to avoid. A surface cannot render what never arrives.
  assert.equal('score' in facts, false)
  assert.equal('band' in facts, false)
})

test('a quiet package stores empty lists, not a clean verdict', () => {
  const facts = factsFromScan({ schemaVersion: 1, plugins: [{ name: 'skin', version: '1.1.0', capabilities: [], redLines: [] }] },
    { spec: 'npm:skin@1.1.0', version: '1.1.0', tool: 't', now: 'n' })
  assert.deepEqual(facts?.capabilities, [])
  assert.deepEqual(facts?.redLines, [])
  // The record says what was DETECTED; "nothing detected" is the scanner's
  // own wording upstream, and the surfaces print it as 未检出 for the same
  // reason: it is not a claim that there is nothing to find.
})

test('copies a provenance claim and drops one that is not that shape', () => {
  const fallback = { spec: 'npm:semver@7.8.5', version: '7.8.5', tool: 't', now: 'n' }
  const claim = {
    present: true,
    signatureChecked: false,
    repository: 'https://github.com/npm/node-semver',
    commit: 'abc',
    repositoryMatches: true,
  }
  const facts = factsFromScan({
    schemaVersion: 1,
    provenance: claim,
    plugins: [{ version: '7.8.5', capabilities: [], redLines: [] }],
  }, fallback)
  assert.deepEqual(facts?.provenance, claim)
  const dropped = factsFromScan({
    schemaVersion: 1,
    provenance: { present: true },
    plugins: [{ version: '7.8.5', capabilities: [], redLines: [] }],
  }, fallback)
  assert.equal(dropped?.provenance, undefined)
})

test('a literal IP that is only compared is not an outbound target', () => {
  // dsh-trust-check 0.2.1 on dsh-whale-widget@0.4.2 (2026-10-20): the address
  // appears once, inside the SSRF deny branch, and the scanner itself marks
  // its only site `usage: "compare"`. The string-matched red line reads the
  // opposite of the code.
  const fallback = { spec: 'npm:dsh-whale-widget@0.4.2', version: '0.4.2', tool: 'dsh-trust-check@0.2.1', now: 'n' }
  const facts = factsFromScan({
    schemaVersion: 2,
    plugins: [{
      version: '0.4.2',
      capabilities: ['network', 'credentials'],
      redLines: [
        'reads credentials/secrets AND has network access',
        'uses literal IP 100.100.100.200 for network access',
        'uses literal IP 169.254.169.254 for network access',
      ],
      destinations: [
        { kind: 'ip', value: '100.100.100.200', sites: [{ file: 'lib/index.js', line: 2236, usage: 'compare' }] },
        { kind: 'ip', value: '169.254.169.254', sites: [{ file: 'lib/index.js', line: 2240, usage: 'assigned' }] },
      ],
    }],
  }, fallback)
  assert.deepEqual(facts?.redLines, [
    'reads credentials/secrets AND has network access',
    'uses literal IP 169.254.169.254 for network access',
  ])
  // A mix of compare and real use keeps the red line: the address is still dialled.
  const mixed = factsFromScan({
    schemaVersion: 2,
    plugins: [{
      version: '1', capabilities: ['network'], redLines: ['uses literal IP 10.0.0.1 for network access'],
      destinations: [{ kind: 'ip', value: '10.0.0.1', sites: [{ usage: 'compare' }, { usage: 'assigned' }] }],
    }],
  }, fallback)
  assert.deepEqual(mixed?.redLines, ['uses literal IP 10.0.0.1 for network access'])
})

test('a new release keeps the previous capabilities and red lines', () => {
  const next = {
    version: '1.1.0', spec: 'npm:x@1.1.0', capabilities: ['network'], redLines: [],
    scannedAt: 'n', tool: 't',
  }
  const stored = {
    version: '1.0.0', spec: 'npm:x@1.0.0', capabilities: ['shell'], redLines: ['runs code at install time (install)'],
    scannedAt: 'o', tool: 't',
  }
  const remembered = rememberPrevious(stored, next)
  assert.deepEqual(remembered?.previous, {
    version: '1.0.0',
    capabilities: ['shell'],
    redLines: ['runs code at install time (install)'],
  })
  // Same release keeps the older previous instead of pointing at itself.
  const again = rememberPrevious(remembered, { ...next, scannedAt: 'later' })
  assert.equal(again?.previous?.version, '1.0.0')
})

test('cannot read a shape it does not understand, and says so by returning nothing', () => {
  const fallback = { spec: 's', version: null, tool: 't', now: 'n' }
  assert.equal(factsFromScan({ schemaVersion: 3, plugins: [{}] }, fallback), null)
  assert.notEqual(factsFromScan({ schemaVersion: 2, plugins: [{ version: '1', capabilities: ['shell'], redLines: [] }] }, fallback), null)
  assert.equal(factsFromScan({ plugins: [{}] }, fallback), null)
  assert.equal(factsFromScan({ schemaVersion: 1, plugins: [] }, fallback), null)
  assert.equal(factsFromScan({ schemaVersion: 1, errors: ['boom'] }, fallback), null)
  assert.equal(factsFromScan(null, fallback), null)
  assert.equal(factsFromScan('scan failed', fallback), null)
})
