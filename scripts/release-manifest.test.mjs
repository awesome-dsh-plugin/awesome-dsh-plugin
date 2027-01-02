import test from 'node:test'
import assert from 'node:assert/strict'
import { releaseManifestUrl, releaseManifestFacts, releaseMetadataFor } from './lib/release-manifest.mjs'

const entry = { url: 'https://github.com/owner/plugin', tarball: 'https://github.com/owner/plugin/releases/download/v1.3.0/plugin-1.3.0.tgz' }
const facts = { version: '1.3.0', enginesDsh: '0.2.1-rc.5', peerDependencies: { '@deepseek-ai/dsh-tools': '0.2.1-rc.5' } }

test('release manifests follow the pinned tag and selected subpackage', () => {
  assert.equal(releaseManifestUrl(entry), 'https://raw.githubusercontent.com/owner/plugin/v1.3.0/package.json')
  assert.equal(releaseManifestUrl({ ...entry, url: entry.url + '/tree/main/packages/plugin' }), 'https://raw.githubusercontent.com/owner/plugin/v1.3.0/packages/plugin/package.json')
  for (const tarball of [entry.tarball.replace('/owner/', '/other/'), entry.tarball.replace('/download/v1.3.0/', '/latest/download/'), entry.tarball.replace('/v1.3.0/', '/%2E%2E/'), 'file:///package.tgz'])
    assert.equal(releaseManifestUrl({ ...entry, tarball }), null)
})

test('only package version and declared host facts are retained, including nested engines', () => {
  const manifest = { name: 'plugin', version: '1.3.0', dsh: { bundle: { patch: './cordis.patch.yml' }, engines: { dsh: '0.2.1-rc.5' } }, peerDependencies: { ...facts.peerDependencies, other: '*', '@deepseek-ai/invalid': 17 }, scripts: { postinstall: 'never executed' } }
  assert.deepEqual(releaseManifestFacts(manifest), facts)
  assert.throws(() => releaseManifestFacts({ ...manifest, dsh: {} }), /installable/)
})

test('new install URLs cannot inherit the old version or host range; counts retain their own timestamp', () => {
  const stored = { statistics: { downloads: 7000, checkedAt: '2026-10-31T08:35:00.000Z' }, manifest: { ...facts, tarball: entry.tarball, checkedAt: '2026-10-31T08:35:00.000Z' } }
  const value = releaseMetadataFor(entry, stored)
  assert.equal(value.releaseManifest.version, '1.3.0')
  assert.equal(value.githubReleaseDownloads, 7000)
  assert.equal(value.githubReleaseDownloadsCheckedAt, stored.statistics.checkedAt)
  const updated = releaseMetadataFor({ ...entry, tarball: entry.tarball.replaceAll('1.3.0', '1.4.0') }, stored)
  assert.equal(updated.releaseManifest, undefined)
  assert.equal(updated.githubReleaseDownloads, 7000)
  assert.deepEqual(releaseMetadataFor(entry, undefined), {})
})

const floating = { ...entry, tarball: entry.url + '/releases/latest/download/plugin.tgz', preferTarball: true }
const latest = (tag = 'v1.3.0', id = 10) => ({ tag_name: tag, draft: false, prerelease: false,
  assets: [{ name: 'plugin.tgz', state: 'uploaded', id }] })
const packageFacts = version => ({ name: 'plugin', version, dsh: { bundle: { patch: './cordis.patch.yml' } } })
const json = (value, status = 200) => new Response(JSON.stringify(value), { status })

test('latest Release resolves only a stable same-repo exact uploaded asset', async () => {
  const { resolveLatestRelease } = await import('./lib/release-manifest.mjs')
  assert.deepEqual(resolveLatestRelease(floating, latest()), {
    tag: 'v1.3.0', assetId: 10, tarball: entry.url + '/releases/download/v1.3.0/plugin.tgz',
    url: 'https://raw.githubusercontent.com/owner/plugin/v1.3.0/package.json',
  })
  for (const release of [null, { ...latest(), draft: true }, { ...latest(), prerelease: true },
    { ...latest(), assets: [] }, { ...latest(), assets: [{ ...latest().assets[0], name: 'other.tgz' }] },
    { ...latest(), assets: [{ ...latest().assets[0], state: 'new' }] }, latest('../bad')])
    assert.equal(resolveLatestRelease(floating, release), null)
  assert.equal(resolveLatestRelease({ ...floating, tarball: floating.tarball.replace('/owner/', '/other/') }, latest()), null)
})

test('floating manifest follows new tags despite an unchanged install URL; credentials stay on API host', async () => {
  const { probeLatestManifest } = await import('./lib/release-manifest.mjs')
  let tag = 'v1.3.0', id = 10, checkedAt = '2027-01-02T00:00:00Z'
  const calls = []
  const request = async (url, options) => {
    calls.push([url, options])
    return url.startsWith('https://api.github.com/') ? json(latest(tag, id)) : json(packageFacts(tag.slice(1)))
  }
  const first = await probeLatestManifest(floating, undefined, { request, token: 'secret', now: () => checkedAt })
  assert.equal(first.manifest.version, '1.3.0')
  assert.equal(releaseMetadataFor(floating, first).releaseManifest.version, '1.3.0')
  assert.match(calls[0][0], /repos\/owner\/plugin\/releases\/latest$/)
  assert.equal(calls[0][1].headers.authorization, 'Bearer secret')
  assert.equal(calls[1][1].headers, undefined)
  assert.equal(calls[1][1].redirect, 'error')
  tag = 'v1.4.0'; id = 11; checkedAt = '2027-01-03T00:00:00Z'
  const second = await probeLatestManifest(floating, first.manifest, { request, now: () => checkedAt })
  assert.equal(second.manifest.version, '1.4.0')
  assert.equal(second.manifest.tarball, first.manifest.tarball)
  assert.notEqual(second.manifest.resolvedTarball, first.manifest.resolvedTarball)
  assert.equal(releaseMetadataFor(floating, second).releaseManifest.version, '1.4.0')
  assert.equal(releaseMetadataFor({ ...floating, tarball: floating.tarball.replace('plugin.tgz', 'other.tgz') }, second).releaseManifest, undefined)
  assert.equal(releaseMetadataFor(floating, { manifest: { ...second.manifest, resolvedTarball: second.manifest.resolvedTarball.replace('/owner/', '/else/') } }).releaseManifest, undefined)
  assert.equal(releaseMetadataFor(floating, { manifest: { ...facts, tarball: floating.tarball } }).releaseManifest, undefined)
})

test('latest failures retain only verified observations, never inherit a version after release changes', async () => {
  const { probeLatestManifest } = await import('./lib/release-manifest.mjs')
  const first = await probeLatestManifest(floating, null, {
    request: async url => json(url.includes('api.github.com') ? latest() : packageFacts('1.3.0')),
    now: () => '2027-01-02T00:00:00Z',
  })
  const prev = first.manifest
  const run = request => probeLatestManifest(floating, prev, { request })
  assert.deepEqual((await run(async () => json({}, 503))).manifest, prev)
  assert.equal((await run(async () => json({}, 404))).manifest, null)
  assert.equal((await run(async () => json({ ...latest(), assets: [] }))).manifest, null)
  assert.deepEqual((await run(async url => url.includes('api.github.com') ? json(latest()) : json({}, 503))).manifest, prev)
  assert.equal((await run(async url => url.includes('api.github.com') ? json(latest('v1.4.0', 11)) : json({}, 503))).manifest, null)
  assert.equal((await run(async url => url.includes('api.github.com') ? json(latest('v1.4.0', 11)) : json(packageFacts('1.3.0')))).manifest, null)
  assert.equal((await run(async url => url.includes('api.github.com') ? json(latest('v1.3.0', 12)) : json({}, 503))).manifest, null)
})
