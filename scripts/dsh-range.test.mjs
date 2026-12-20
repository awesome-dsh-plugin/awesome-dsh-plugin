import assert from 'node:assert/strict'
import test from 'node:test'
import { dshRangeOf, peerDshRange } from './lib/dsh-range.mjs'

const manifest = (peerDependencies, engines) => ({
  ...(peerDependencies === undefined ? {} : { peerDependencies }),
  ...(engines === undefined ? {} : { engines }),
})

test('takes the lockstep peer range when the manifest declares no engines.dsh', () => {
  assert.equal(peerDshRange(manifest({ '@deepseek-ai/dsh-settings': '^0.2.2-rc.1' })), '^0.2.2-rc.1')
  assert.equal(peerDshRange(manifest({ '@deepseek-ai/dsh': '>=0.2.2-rc.1 <0.4.0-0' })), '>=0.2.2-rc.1 <0.4.0-0')
})

test('ignores peers that are not on the lockstep release line', () => {
  // cordis 4.x and schemastery 3.x are host packages but not dsh versions.
  assert.equal(peerDshRange(manifest({ '@deepseek-ai/cordis': '^4.0.1', '@deepseek-ai/schemastery': '^3.18.1' })), null)
  assert.equal(peerDshRange(manifest({ react: '^19.0.0' })), null)
  assert.equal(peerDshRange(manifest({})), null)
  assert.equal(peerDshRange(undefined), null)
})

test('returns the shared range when every lockstep peer agrees', () => {
  assert.equal(peerDshRange(manifest({
    '@deepseek-ai/dsh-settings': '^0.2.2-rc.1',
    '@deepseek-ai/dsh-web': '^0.2.2-rc.1',
  })), '^0.2.2-rc.1')
})

test('returns nothing when lockstep peers disagree instead of guessing a narrower range', () => {
  // `^0.2.2-rc.1 || ^0.3.0-rc.1` AND `^0.3.0-rc.1` is a conjunction format 1
  // cannot write; publishing either half would pass for the wrong host.
  assert.equal(peerDshRange(manifest({
    '@deepseek-ai/dsh-settings': '^0.2.2-rc.1 || ^0.3.0-rc.1',
    '@deepseek-ai/dsh-web': '^0.3.0-rc.1',
  })), null)
})

test('drops workspace links and unparseable ranges', () => {
  assert.equal(peerDshRange(manifest({ '@deepseek-ai/dsh-settings': 'workspace:*' })), null)
  assert.equal(peerDshRange(manifest({ '@deepseek-ai/dsh-settings': 'not a range' })), null)
})

test('prefers the manifest engine over the peer range', () => {
  assert.equal(dshRangeOf({ enginesDsh: '>=0.3.0-0 <0.4.0-0', peerDsh: '^0.2.2-rc.1' }), '>=0.3.0-0 <0.4.0-0')
})

test('falls back to the peer range when engines.dsh is absent or null', () => {
  // The probe records a known-absent engine as null, not as a missing key.
  assert.equal(dshRangeOf({ enginesDsh: null, peerDsh: '^0.2.2-rc.1' }), '^0.2.2-rc.1')
  assert.equal(dshRangeOf({ peerDsh: '^0.2.2-rc.1' }), '^0.2.2-rc.1')
})

test('declares nothing when neither field holds a usable range', () => {
  assert.equal(dshRangeOf({}), undefined)
  assert.equal(dshRangeOf({ enginesDsh: null, peerDsh: null }), undefined)
  assert.equal(dshRangeOf({ enginesDsh: 'nonsense', peerDsh: 'also nonsense' }), undefined)
  // A malformed engine must not shadow a usable peer range.
  assert.equal(dshRangeOf({ enginesDsh: 'workspace:*', peerDsh: '^0.3.0-rc.1' }), '^0.3.0-rc.1')
})
