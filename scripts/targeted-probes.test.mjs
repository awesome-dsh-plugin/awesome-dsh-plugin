import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { selectProbeUrls } from './lib/probe-target.mjs'
import { activeNpmData, readEntries } from './lib/entries.mjs'
import { releaseMetadataFor } from './lib/release-manifest.mjs'

const scripts = fileURLToPath(new URL('.', import.meta.url))
const FRESH_DATE = new Date().toISOString().slice(0, 10)
const ROOT = 'https://github.com/Owner/repo'
const SUB = `${ROOT}/tree/main/packages/plugin`
const OTHER = 'https://github.com/Other/repo'
const lines = [ROOT, SUB, OTHER].map((url) => `- [plugin](${url}) - Description.`).join('\n') + '\n'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'targeted-probes-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, 'data'))
  writeFileSync(join(dir, 'README.md'), lines)
  writeFileSync(join(dir, 'fetch-stub.mjs'), `
    import fs from 'node:fs'
    const replies = JSON.parse(fs.readFileSync('replies.json', 'utf8'))
    globalThis.fetch = async (url, options) => {
      fs.appendFileSync('requests.jsonl', JSON.stringify({ url: String(url), body: options?.body }) + '\\n')
      const reply = replies[String(url)]
      const response = reply ?? { status: 404 }
      return { ok: response.status === 200, status: response.status,
        json: async () => response.body, text: async () => response.body }
    }
  `)
  // A manual workflow exports these switches to every step. The synthetic
  // target should see only switches a test explicitly supplies.
  const childEnv = (env) => ({ ...process.env, GITHUB_TOKEN: 'test-token', PROBE_TARGET_REPO: 'Owner/repo',
    TARGET_PROBE_ALL: '', TARGET_SKIP_PROBES: '', PROBE_ALL: '', ...env })
  const run = (script, env = {}) => execFileSync(process.execPath, ['--import', pathToFileURL(join(dir, 'fetch-stub.mjs')).href, join(scripts, script)], {
    cwd: dir, encoding: 'utf8', env: childEnv(env),
  })
  const fail = (script, env = {}, args = []) => spawnSync(process.execPath, [join(scripts, script), ...args], {
    cwd: dir, encoding: 'utf8', env: childEnv(env),
  })
  const requests = () => readFileSync(join(dir, 'requests.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)
  return { dir, run, fail, requests, put: (name, data) => writeFileSync(join(dir, name), JSON.stringify(data)),
    get: (name) => JSON.parse(readFileSync(join(dir, name), 'utf8')) }
}

test('targeted npm refresh selects only the exact root entry and preserves all other rows', (t) => {
  const f = fixture(t)
  f.put('data/npm-map.json', {
    [ROOT]: { npm: 'root-pkg', version: '1.0.0', checkedAt: FRESH_DATE },
    [SUB]: { npm: 'sub-pkg', version: '1.0.0', checkedAt: FRESH_DATE },
    [OTHER]: { npm: 'other-pkg', version: '9.0.0', checkedAt: FRESH_DATE },
    'https://github.com/Removed/repo': { npm: 'old-pkg', version: '3.0.0' },
  })
  f.put('replies.json', {
    'https://raw.githubusercontent.com/Owner/repo/HEAD/package.json': { status: 200, body: { name: 'root-pkg' } },
    'https://raw.githubusercontent.com/Owner/repo/HEAD/packages/plugin/package.json': { status: 200, body: { name: 'sub-pkg' } },
    'https://registry.npmjs.org/root-pkg': { status: 200, body: { 'dist-tags': { latest: '2.0.0' }, repository: 'github:Owner/repo' } },
    'https://registry.npmjs.org/sub-pkg': { status: 200, body: { 'dist-tags': { latest: '2.1.0' }, repository: 'github:Owner/repo' } },
  })
  f.run('probe-npm.mjs')
  const map = f.get('data/npm-map.json')
  assert.equal(map[ROOT].version, '2.0.0')
  assert.equal(map[SUB].version, '1.0.0')
  assert.deepEqual(map[OTHER], { npm: 'other-pkg', version: '9.0.0', checkedAt: FRESH_DATE })
  assert.equal(map['https://github.com/Removed/repo'].version, '3.0.0')
  assert.equal(f.requests().length, 2)
  assert.equal(f.requests().some(({ url }) => url.includes('/packages/plugin/')), false)
})

test('targeted README refresh selects only the exact root entry and preserves all other rows', (t) => {
  const f = fixture(t)
  f.put('data/readmes.json', {
    [ROOT]: { en: { md: 'old root' }, fetchedAt: FRESH_DATE },
    [SUB]: { en: { md: 'old sub' }, fetchedAt: FRESH_DATE },
    [OTHER]: { en: { md: 'other' }, fetchedAt: FRESH_DATE },
    'https://github.com/Removed/repo': { en: { md: 'removed' } },
  })
  f.put('replies.json', {
    'https://api.github.com/graphql': { status: 200, body: { data: {
      r0: { object: { entries: [{ name: 'README.md' }] } },
      r1: { object: { entries: [{ name: 'README.md' }] } },
    } } },
    'https://raw.githubusercontent.com/Owner/repo/HEAD/README.md': { status: 200, body: 'new root' },
    'https://raw.githubusercontent.com/Owner/repo/HEAD/packages/plugin/README.md': { status: 200, body: 'new sub' },
    'https://raw.githubusercontent.com/Owner/repo/HEAD/README.zh.md': { status: 404 },
  })
  f.run('probe-readmes.mjs')
  const map = f.get('data/readmes.json')
  assert.equal(map[ROOT].en.md, 'new root')
  assert.equal(map[SUB].en.md, 'old sub')
  assert.equal(map[OTHER].en.md, 'other')
  assert.equal(map['https://github.com/Removed/repo'].en.md, 'removed')
  assert.equal(f.requests().filter((r) => r.url.includes('Other/')).length, 0)
  assert.equal(f.requests().some(({ url }) => url.includes('/packages/plugin')), false)
})

test('an exact full root URL targets the root key only', () => {
  assert.deepEqual(selectProbeUrls([ROOT, SUB, OTHER], ROOT), { targeted: true, urls: [ROOT] })
})

test('an empty target leaves ordinary full passes unchanged', () => {
  const urls = [ROOT, SUB, OTHER]
  assert.deepEqual(selectProbeUrls(urls), { targeted: false, urls })
})

test('an exact listed subpackage URL refreshes only that entry', (t) => {
  const f = fixture(t)
  f.put('data/npm-map.json', {
    [ROOT]: { npm: 'root-pkg', version: '1.0.0', checkedAt: FRESH_DATE },
    [SUB]: { npm: 'sub-pkg', version: '1.0.0', checkedAt: FRESH_DATE },
    [OTHER]: { npm: 'other-pkg', version: '9.0.0', checkedAt: FRESH_DATE },
  })
  f.put('data/readmes.json', {
    [ROOT]: { en: { md: 'old root' }, fetchedAt: FRESH_DATE },
    [SUB]: { en: { md: 'old sub' }, fetchedAt: FRESH_DATE },
    [OTHER]: { en: { md: 'other' }, fetchedAt: FRESH_DATE },
  })
  f.put('replies.json', {
    'https://raw.githubusercontent.com/Owner/repo/HEAD/packages/plugin/package.json': { status: 200, body: { name: 'sub-pkg' } },
    'https://registry.npmjs.org/sub-pkg': { status: 200, body: {
      'dist-tags': { latest: '2.1.0' }, repository: 'github:Owner/repo',
      time: { '2.1.0': '2026-10-24T10:00:00.000Z' },
      versions: { '2.1.0': { engines: { dsh: '^2.0.0' } } },
    } },
    'https://api.github.com/graphql': { status: 200, body: { data: {
      r0: { object: { entries: [{ name: 'README.md' }] } },
    } } },
    'https://raw.githubusercontent.com/Owner/repo/HEAD/packages/plugin/README.md': { status: 200, body: 'new sub' },
    'https://raw.githubusercontent.com/Owner/repo/HEAD/packages/plugin/README.zh.md': { status: 404 },
  })
  f.run('probe-npm.mjs', { PROBE_TARGET_REPO: SUB })
  const npmMap = f.get('data/npm-map.json')
  assert.equal(npmMap[SUB].version, '2.1.0')
  assert.equal(npmMap[SUB].publishedAt, Math.floor(Date.parse('2026-10-24T10:00:00.000Z') / 1000))
  assert.equal(npmMap[SUB].enginesDsh, '^2.0.0')
  assert.equal(npmMap[SUB].checkedAt, new Date().toISOString().slice(0, 10))
  assert.deepEqual(npmMap[ROOT], { npm: 'root-pkg', version: '1.0.0', checkedAt: FRESH_DATE })
  assert.deepEqual(npmMap[OTHER], { npm: 'other-pkg', version: '9.0.0', checkedAt: FRESH_DATE })
  const before = readFileSync(join(f.dir, 'data/readmes.json'), 'utf8')
  f.run('probe-readmes.mjs', { PROBE_TARGET_REPO: SUB })
  const readmeMap = f.get('data/readmes.json')
  assert.equal(readmeMap[SUB].en.md, 'new sub')
  assert.equal(readmeMap[ROOT].en.md, 'old root')
  assert.equal(readmeMap[OTHER].en.md, 'other')
  assert.equal(f.requests().some(({ url }) => url.includes('Owner/repo/HEAD/package.json')), false)
  assert.equal(f.requests().some(({ url }) => url.includes('packages/plugin')), true)
  assert.equal(before.includes('old root'), true)
  assert.equal(readFileSync(join(f.dir, 'data/readmes.json'), 'utf8').endsWith('\n'), true)
  assert.equal(readFileSync(join(f.dir, 'data/readmes.json'), 'utf8').includes('\n  '), false,
    'README cache retains compact JSON serialization')
})

test('an unlisted repository root is rejected when only its subpackage is listed', (t) => {
  const f = fixture(t)
  writeFileSync(join(f.dir, 'README.md'), `- [plugin](${SUB}) - Description.\n`)
  const npmBefore = '{\n "https://github.com/Owner/repo/tree/main/packages/plugin": {\n  "npm": "pkg"\n }\n}\n'
  const readmeBefore = '{"https://github.com/Owner/repo/tree/main/packages/plugin":{"en":{"md":"kept"}}}\n'
  writeFileSync(join(f.dir, 'data/npm-map.json'), npmBefore)
  writeFileSync(join(f.dir, 'data/readmes.json'), readmeBefore)
  for (const script of ['probe-npm.mjs', 'probe-readmes.mjs']) {
    assert.notEqual(f.fail(script, { PROBE_TARGET_REPO: 'Owner/repo' }).status, 0)
  }
  assert.equal(readFileSync(join(f.dir, 'data/npm-map.json'), 'utf8'), npmBefore)
  assert.equal(readFileSync(join(f.dir, 'data/readmes.json'), 'utf8'), readmeBefore)
  assert.throws(() => readFileSync(join(f.dir, 'requests.jsonl')), /ENOENT/)
})

test('a query or fragment is invalid even when the malformed URL appears in the listing', (t) => {
  const f = fixture(t)
  const malformed = [`${ROOT}?tab=readme`, `${ROOT}#readme`, `${SUB}?tab=readme`, `${SUB}#readme`]
  writeFileSync(join(f.dir, 'README.md'), malformed.map((url) => `- [plugin](${url}) - Description.`).join('\n') + '\n')
  f.put('data/npm-map.json', {})
  f.put('data/readmes.json', {})
  for (const target of malformed) {
    assert.notEqual(f.fail('probe-npm.mjs', { PROBE_TARGET_REPO: target }).status, 0)
    assert.notEqual(f.fail('probe-readmes.mjs', { PROBE_TARGET_REPO: target }).status, 0)
  }
  assert.deepEqual(f.get('data/npm-map.json'), {})
  assert.deepEqual(f.get('data/readmes.json'), {})
  assert.throws(() => readFileSync(join(f.dir, 'requests.jsonl')), /ENOENT/)
})

test('unknown and malformed targets fail before network or cache writes', (t) => {
  const f = fixture(t)
  f.put('data/npm-map.json', { [OTHER]: { npm: 'other-pkg' } })
  f.put('replies.json', {})
  const original = readFileSync(join(f.dir, 'data/npm-map.json'), 'utf8')
  for (const target of [
    'Missing/repo', 'Owner/repo;echo bad', 'https://github.com/Owner/other',
    'Owner/repo?x=1', 'Owner/repo#x', 'Owner/repo/path',
    'https://example.com/Owner/repo', `${ROOT}?tab=readme`, `${ROOT}#readme`, `${ROOT}/issues`,
    `${ROOT}/tree/main/packages/unlisted`,
  ]) {
    assert.notEqual(f.fail('probe-npm.mjs', { PROBE_TARGET_REPO: target }).status, 0)
    assert.notEqual(f.fail('probe-readmes.mjs', { PROBE_TARGET_REPO: target }).status, 0)
    assert.equal(readFileSync(join(f.dir, 'data/npm-map.json'), 'utf8'), original)
  }
  assert.throws(() => readFileSync(join(f.dir, 'requests.jsonl')), /ENOENT/)
})

test('preflight rejects conflicting switches and missing cache before probing', (t) => {
  const f = fixture(t)
  assert.notEqual(f.fail('check-probe-target.mjs', { TARGET_PROBE_ALL: 'true' }).status, 0)
  assert.notEqual(f.fail('check-probe-target.mjs', { TARGET_SKIP_PROBES: 'true' }).status, 0)
  assert.notEqual(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0)
  f.put('data/npm-map.json', {})
  f.put('data/readmes.json', {})
  assert.notEqual(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0)
  f.put('data/npm-map.json', { [ROOT]: { npm: 'root-pkg' }, [SUB]: { npm: 'sub-pkg' } })
  f.put('data/readmes.json', { [ROOT]: { en: { md: 'root' } }, [SUB]: { en: { md: 'sub' } } })
  assert.notEqual(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0,
    'a target-only cache would drop all unrelated data from publication')
  f.put('data/npm-map.json', { [SUB]: { npm: 'sub-pkg' }, [OTHER]: { npm: null, checkedAt: FRESH_DATE } })
  f.put('data/readmes.json', {
    [SUB]: { en: { md: 'sub' }, fetchedAt: FRESH_DATE },
    [OTHER]: { en: { md: 'other' }, fetchedAt: FRESH_DATE },
  })
  assert.equal(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0)
  writeFileSync(join(f.dir, 'data/readmes.json'), '{')
  assert.notEqual(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0)
})

test('preflight requires restored coverage while allowing sparse README caches', (t) => {
  const f = fixture(t)
  const otherUrls = Array.from({ length: 4 }, (_, i) => `https://github.com/Other/repo-${i}`)
  writeFileSync(join(f.dir, 'README.md'), [ROOT, SUB, ...otherUrls]
    .map((url) => `- [plugin](${url}) - Description.`).join('\n') + '\n')
  f.put('data/npm-map.json', Object.fromEntries([SUB, ...otherUrls].map((url) => [url, { npm: null }])))
  f.put('data/readmes.json', { [otherUrls[0]]: { en: { md: 'one' } } })
  assert.notEqual(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0)
  f.put('data/readmes.json', Object.fromEntries([SUB, ...otherUrls.slice(0, 2)].map((url) => [url, { en: { md: 'content' } }])))
  assert.equal(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0)
  f.put('data/npm-map.json', Object.fromEntries([SUB, ...otherUrls.slice(0, 2)].map((url) => [url, { npm: null }])))
  assert.notEqual(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0)
  f.put('data/npm-map.json', Object.fromEntries([SUB, ...otherUrls].map((url) => [url, { npm: null }])))
  f.put('data/readmes.json', Object.fromEntries([SUB, ...otherUrls].map((url) => [url, { en: { md: '' } }])))
  assert.notEqual(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0)
  f.put('data/npm-map.json', ['not a cache map'])
  assert.notEqual(f.fail('check-probe-target.mjs', {}, ['--require-cache']).status, 0)
})

test('ordinary npm pass still removes unlisted rows and skips fresh published versions', (t) => {
  const f = fixture(t)
  f.put('data/npm-map.json', {
    [ROOT]: { npm: 'root-pkg', version: '1.0.0', publishedAt: null, checkedAt: FRESH_DATE },
    [SUB]: { npm: 'sub-pkg', version: '1.0.0', publishedAt: null, checkedAt: FRESH_DATE },
    [OTHER]: { npm: 'other-pkg', version: '9.0.0', publishedAt: null, checkedAt: FRESH_DATE },
    'https://github.com/Removed/repo': { npm: 'old-pkg' },
  })
  f.put('replies.json', {})
  f.run('probe-npm.mjs', { PROBE_TARGET_REPO: '' })
  const map = f.get('data/npm-map.json')
  assert.equal(map[ROOT].version, '1.0.0')
  assert.equal(map[OTHER].version, '9.0.0')
  assert.equal('https://github.com/Removed/repo' in map, false)
  assert.throws(() => readFileSync(join(f.dir, 'requests.jsonl')), /ENOENT/)
})

test('ordinary README pass still removes unlisted rows and skips fresh content', (t) => {
  const f = fixture(t)
  f.put('data/readmes.json', {
    [ROOT]: { en: { md: 'root' }, fetchedAt: FRESH_DATE },
    [SUB]: { en: { md: 'sub' }, fetchedAt: FRESH_DATE },
    [OTHER]: { en: { md: 'other' }, fetchedAt: FRESH_DATE },
    'https://github.com/Removed/repo': { en: { md: 'removed' } },
  })
  f.put('replies.json', {})
  f.run('probe-readmes.mjs', { PROBE_TARGET_REPO: '' })
  const map = f.get('data/readmes.json')
  assert.equal(map[ROOT].en.md, 'root')
  assert.equal(map[OTHER].en.md, 'other')
  assert.equal('https://github.com/Removed/repo' in map, false)
  assert.throws(() => readFileSync(join(f.dir, 'requests.jsonl')), /ENOENT/)
})

test('npm compat backfill derives enginesDsh from peerDependencies once and skips already-populated rows', (t) => {
  const f = fixture(t)
  f.put('data/npm-map.json', {
    [ROOT]: { npm: 'root-pkg', version: '1.0.0', publishedAt: 1700000000, enginesDsh: null, checkedAt: FRESH_DATE },
    [SUB]: { npm: 'sub-pkg', version: '1.0.0', publishedAt: 1700000000, enginesDsh: '^0.2.0', checkedAt: FRESH_DATE },
    [OTHER]: { npm: 'other-pkg', version: '1.0.0', publishedAt: 1700000000, enginesDsh: null, checkedAt: FRESH_DATE },
  })
  f.put('replies.json', {
    'https://registry.npmjs.org/root-pkg': { status: 200, body: {
      'dist-tags': { latest: '1.0.0' },
      time: { '1.0.0': '2026-11-01T00:00:00.000Z' },
      versions: { '1.0.0': { peerDependencies: { '@deepseek-ai/dsh-tools': '>=0.2.2-rc.1 <0.3.0-0' } } },
    } },
    'https://registry.npmjs.org/other-pkg': { status: 200, body: {
      'dist-tags': { latest: '1.0.0' },
      time: { '1.0.0': '2026-11-01T00:00:00.000Z' },
      versions: { '1.0.0': { peerDependencies: { react: '^19.0.0' } } },
    } },
  })
  f.run('probe-npm.mjs', { PROBE_TARGET_REPO: '' })
  const map = f.get('data/npm-map.json')
  assert.equal(map[ROOT].enginesDsh, '>=0.2.2-rc.1 <0.3.0-0')
  assert.equal(map[ROOT].enginesSource, 'peers')
  assert.equal(map[SUB].enginesDsh, '^0.2.0')
  assert.equal(map[OTHER].enginesDsh, null)
  assert.equal(map[OTHER].enginesSource, null)
  assert.equal(f.requests().length, 2, 'sub-pkg already had enginesDsh and must not be refetched')

  // Second pass must make zero requests now that enginesSource is recorded.
  rmSync(join(f.dir, 'requests.jsonl'))
  f.run('probe-npm.mjs', { PROBE_TARGET_REPO: '' })
  assert.throws(() => readFileSync(join(f.dir, 'requests.jsonl')), /ENOENT/)
})

// Scoped Release probing uses real entry files and the CLI, not just helper calls.
{
const script = fileURLToPath(new URL('./probe-releases.mjs', import.meta.url))
const ROOT = 'https://github.com/Owner/voice'
const OTHER = 'https://github.com/Other/ordinary'
const OPT_IN = 'https://github.com/Other/opt-in'
const SUB = ROOT + '/tree/main/packages/sub'
const asset = url => url.split('/tree/')[0] + '/releases/latest/download/plugin.tgz'
const npm = Object.fromEntries([ROOT, OTHER, OPT_IN, SUB].map(url => [url, { npm: url.split('/').pop(), version: '1.0.0' }]))
const untouched = { statistics: { downloads: 23, checkedAt: '2026-01-01T00:00:00Z' } }

test('scheduled opt-in refresh bypasses retained npm; targeted refresh preserves every unrelated cache row', t => {
  const dir = mkdtempSync(join(tmpdir(), 'release-probe-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, 'data', 'plugins'), { recursive: true })
  const put = (name, data) => writeFileSync(join(dir, name), JSON.stringify(data))
  const get = name => JSON.parse(readFileSync(join(dir, name), 'utf8'))
  for (const [i, url] of [ROOT, OTHER, OPT_IN, SUB].entries()) {
    writeFileSync(join(dir, 'data', 'plugins', `entry-${i}.yml`),
      `url: ${url}\nname: plugin-${i}\ncategory: voice\ndescription:\n  en: Plugin.\ntarball: ${asset(url)}\npreferTarball: ${url !== OTHER}\n`)
  }
  put('data/npm-map.json', npm)
  put('data/releases.json', { [OTHER]: untouched, [OPT_IN]: untouched, [SUB]: untouched })
  writeFileSync(join(dir, 'fetch-stub.mjs'), `
    import fs from 'node:fs'
    const replies = JSON.parse(fs.readFileSync('replies.json', 'utf8'))
    globalThis.fetch = async url => {
      fs.appendFileSync('requests.jsonl', JSON.stringify(String(url)) + '\\n')
      const body = replies[String(url)]
      return new Response(JSON.stringify(body ?? {}), { status: body ? 200 : 404 })
    }
  `)
  const release = (tag, id) => ({ draft: false, prerelease: false, tag_name: tag, assets: [{ id, name: 'plugin.tgz', state: 'uploaded' }] })
  const manifest = version => ({ name: 'plugin', version, dsh: { bundle: { patch: './cordis.patch.yml' } } })
  const run = (target, replies) => {
    put('replies.json', replies)
    writeFileSync(join(dir, 'requests.jsonl'), '')
    execFileSync(process.execPath, ['--import', pathToFileURL(join(dir, 'fetch-stub.mjs')).href, script, '--prefer-tarball-only'], {
      cwd: dir, env: { ...process.env, GITHUB_TOKEN: '', PROBE_TARGET_REPO: target, RELEASE_METADATA_OUTPUT: 'data/releases.json' },
      encoding: 'utf8',
    })
    return readFileSync(join(dir, 'requests.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)
  }
  const own = tag => ({ 'https://api.github.com/repos/Owner/voice/releases/latest': release(tag, 1),
    [`https://raw.githubusercontent.com/Owner/voice/${tag}/package.json`]: manifest(tag.slice(1)),
    [`https://raw.githubusercontent.com/Owner/voice/${tag}/packages/sub/package.json`]: manifest(tag.slice(1)) })
  const calls = run('Owner/voice', own('v1.2.0'))
  assert.deepEqual(calls, ['https://api.github.com/repos/Owner/voice/releases/latest', 'https://raw.githubusercontent.com/Owner/voice/v1.2.0/package.json'])
  let cache = get('data/releases.json')
  assert.deepEqual(cache[OTHER], untouched)
  assert.deepEqual(cache[OPT_IN], untouched)
  assert.deepEqual(cache[SUB], untouched)
  assert.equal(cache[ROOT].manifest.version, '1.2.0')
  assert.deepEqual(get('data/npm-map.json'), npm)
  const entries = readEntries(join(dir, 'data', 'plugins'))
  const effective = activeNpmData(entries, npm)
  assert.equal(effective[ROOT], undefined)
  assert.deepEqual(effective[OTHER], npm[OTHER])
  assert.equal(releaseMetadataFor(entries.find(e => e.url === ROOT), cache[ROOT]).releaseManifest.version, '1.2.0')

  const full = run('', { ...own('v1.3.0'),
    'https://api.github.com/repos/Other/opt-in/releases/latest': release('v2.0.0', 2),
    'https://raw.githubusercontent.com/Other/opt-in/v2.0.0/package.json': manifest('2.0.0') })
  cache = get('data/releases.json')
  assert.equal(cache[ROOT].manifest.version, '1.3.0')
  assert.equal(cache[SUB].manifest.version, '1.3.0')
  assert.equal(cache[OPT_IN].manifest.version, '2.0.0')
  assert.deepEqual(cache[OTHER], untouched)
  assert.ok(!full.some(url => url.includes('/Other/ordinary/')))
  assert.deepEqual(get('data/npm-map.json'), npm)
})
}
