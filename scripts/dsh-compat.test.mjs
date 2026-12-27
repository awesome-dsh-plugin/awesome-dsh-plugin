import assert from 'node:assert/strict'
import test from 'node:test'
import semver from 'semver'
import { resolveDshCompat, resolveEnginesDsh } from './lib/dsh-compat.mjs'

test('uses engines.dsh directly and ignores peerDependencies when present', () => {
  const res = resolveDshCompat({
    engines: { dsh: '>=0.3.0-rc.1' },
    peerDependencies: { '@deepseek-ai/dsh-tools': '>=0.2.0 <0.3.0-0' },
  })
  assert.deepEqual(res, { enginesDsh: '>=0.3.0-rc.1', enginesSource: 'engines' })
})

test('does not fall back to peerDependencies when own engines.dsh is invalid or workspace', () => {
  assert.deepEqual(resolveDshCompat({
    engines: { dsh: 'workspace:^' },
    peerDependencies: { '@deepseek-ai/dsh-tools': '^0.2.0' },
  }), { enginesDsh: null, enginesSource: 'engines' })
  assert.deepEqual(resolveDshCompat({
    engines: { dsh: '' },
    peerDependencies: { '@deepseek-ai/dsh-tools': '^0.2.0' },
  }), { enginesDsh: null, enginesSource: 'engines' })
})

test('derives single shared range from @deepseek-ai/dsh and @deepseek-ai/dsh-* peerDependencies', () => {
  const res = resolveDshCompat({
    peerDependencies: {
      react: '^19.0.0',
      '@deepseek-ai/dsh-tools': '^0.1.0-rc.6 || ^0.2.0-rc.2',
      '@deepseek-ai/dsh-llm': '^0.1.0-rc.6 || ^0.2.0-rc.2',
    },
  })
  assert.deepEqual(res, { enginesDsh: '^0.1.0-rc.6 || ^0.2.0-rc.2', enginesSource: 'peers' })
  assert.equal(semver.satisfies('0.2.3', res.enginesDsh, { includePrerelease: true }), true)
  assert.equal(semver.satisfies('0.3.0-rc.4', res.enginesDsh, { includePrerelease: true }), false)
})

test('merges distinct peerDependencies ranges as exact conjunction matching DSH runtime', () => {
  const manifest = {
    peerDependencies: {
      '@deepseek-ai/dsh': '>=0.2.0-rc.1 <0.4.0-0',
      '@deepseek-ai/dsh-tools': '^0.1.0-rc.6 || ^0.2.0-rc.2',
    },
  }
  const res = resolveDshCompat(manifest)
  assert.equal(res.enginesSource, 'peers')
  assert.ok(res.enginesDsh && semver.validRange(res.enginesDsh) !== null)
  for (const v of ['0.1.5', '0.2.0-rc.1', '0.2.0-rc.2', '0.2.3', '0.3.0-rc.4']) {
    const runtimeAllows = Object.values(manifest.peerDependencies)
      .every((r) => semver.satisfies(v, r, { includePrerelease: true }))
    const derivedAllows = semver.satisfies(v, res.enginesDsh, { includePrerelease: true })
    assert.equal(derivedAllows, runtimeAllows, `mismatch for runtime ${v} with derived "${res.enginesDsh}"`)
  }
})

test('skips workspace:* / workspace:^ / workspace:~ and universal * peer ranges', () => {
  assert.deepEqual(resolveDshCompat({
    peerDependencies: {
      '@deepseek-ai/dsh-tools': 'workspace:^',
      '@deepseek-ai/dsh-llm': 'workspace:~',
      '@deepseek-ai/dsh-ui': 'workspace:*',
      '@deepseek-ai/dsh-session': '*',
    },
  }), { enginesDsh: null, enginesSource: null })

  assert.deepEqual(resolveDshCompat({
    peerDependencies: {
      '@deepseek-ai/dsh-tools': 'workspace:^',
      '@deepseek-ai/dsh-llm': '>=0.2.2-rc.1 <0.3.0-0',
    },
  }), { enginesDsh: '>=0.2.2-rc.1 <0.3.0-0', enginesSource: 'peers' })
})

test('abandons synthesis when any dsh peer range is invalid or non-string', () => {
  assert.equal(resolveEnginesDsh({
    peerDependencies: {
      '@deepseek-ai/dsh-tools': '^0.2.0',
      '@deepseek-ai/dsh-llm': 'not-a-semver-range',
    },
  }), null)
  assert.equal(resolveEnginesDsh({
    peerDependencies: { '@deepseek-ai/dsh': '' },
  }), null)
  assert.equal(resolveEnginesDsh({
    peerDependencies: { '@deepseek-ai/dsh': 123 },
  }), null)
})

test('ignores non-dsh peerDependencies and handles empty/missing manifests', () => {
  assert.deepEqual(resolveDshCompat(null), { enginesDsh: null, enginesSource: null })
  assert.deepEqual(resolveDshCompat({}), { enginesDsh: null, enginesSource: null })
  assert.deepEqual(resolveDshCompat({
    peerDependencies: { '@deepseek-ai/cordis': '^1.0.0', react: '^19.0.0' },
  }), { enginesDsh: null, enginesSource: null })
})

// Mirror of `@deepseek-ai/dsh-app-boot`'s `unmetRequirements` for differential testing.
function runtimeAllows(manifest, runtimeVersion) {
  const satisfies = (range) => range.trim() !== '' && semver.satisfies(runtimeVersion, range, { includePrerelease: true })
  if (manifest.engines && Object.hasOwn(manifest.engines, 'dsh')) {
    return satisfies(manifest.engines.dsh)
  }
  if (!manifest.peerDependencies) return true
  for (const [name, range] of Object.entries(manifest.peerDependencies)) {
    if (name !== '@deepseek-ai/dsh' && !name.startsWith('@deepseek-ai/dsh-')) continue
    const req = ['workspace:^', 'workspace:~', 'workspace:*'].includes(range) ? runtimeVersion : range
    if (!satisfies(req)) return false
  }
  return true
}

test('preserves prerelease semantics when merging incomplete SemVer peer ranges', () => {
  const runtimes = ['0.1.9', '0.2.0-rc.1', '0.2.3', '0.3.0-rc.1', '0.3.0-rc.4', '0.3.0', '0.3.1', '0.4.0-rc.1']
  const cases = [
    { peerDependencies: { '@deepseek-ai/dsh-tools': '^0.3', '@deepseek-ai/dsh': '>=0.2' } },
    { peerDependencies: { '@deepseek-ai/dsh-tools': '0.3.x', '@deepseek-ai/dsh': '>=0.2' } },
    { peerDependencies: { '@deepseek-ai/dsh-tools': '~0.3', '@deepseek-ai/dsh': '>=0.3' } },
    { peerDependencies: { '@deepseek-ai/dsh-tools': '0.3 - 0.4', '@deepseek-ai/dsh': '>=0.2 <0.4' } },
    { peerDependencies: { '@deepseek-ai/dsh-tools': '^0.2 || ^0.3', '@deepseek-ai/dsh': '>=0.3' } },
  ]
  for (const manifest of cases) {
    const res = resolveDshCompat(manifest)
    assert.equal(res.enginesSource, 'peers')
    assert.ok(res.enginesDsh && semver.validRange(res.enginesDsh) !== null)
    for (const rv of runtimes) {
      const expected = runtimeAllows(manifest, rv)
      const actual = semver.satisfies(rv, res.enginesDsh, { includePrerelease: true })
      assert.equal(actual, expected, `mismatch for ${JSON.stringify(manifest.peerDependencies)} on ${rv}: derived="${res.enginesDsh}"`)
    }
  }
})

test('does not treat whitespace-padded workspace ranges as valid workspace placeholders', () => {
  assert.deepEqual(resolveDshCompat({
    peerDependencies: { '@deepseek-ai/dsh-tools': ' workspace:*', '@deepseek-ai/dsh': '^0.3.0' },
  }), { enginesDsh: null, enginesSource: null })
})
