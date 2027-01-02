import test from 'node:test'
import assert from 'node:assert/strict'
import { rcPins, rowsOf, evaluate } from './check-engines.mjs'

const rows = (...ranges) => ranges.map((dsh, i) => ({ name: `p${i}`, version: '1.0.0', range: dsh }))

test('a declared range that covers the target is left alone', () => {
  const { summary, refused } = evaluate(rows('>=0.3.0-0 <0.4.0-0', '>=0.2.2-rc.1 || >=0.3.0-0 <0.4.0-0'), '0.3.0-rc.3')
  assert.equal(summary.refused, 0)
  assert.deepEqual(refused, [])
})

test('a declared range that excludes the target is refused — that is the install failure', () => {
  const { summary, refused } = evaluate(rows('>=0.2.2-rc.1 <0.3.0-0'), '0.3.0-rc.3')
  assert.equal(summary.refused, 1)
  assert.equal(summary.declareRange, 1)
  assert.equal(summary.refusedShare, 100)
  assert.equal(refused[0].range, '>=0.2.2-rc.1 <0.3.0-0')
})

// 两种「没声明」必须分开：运行时在有 peer 时还会查 peer，只有两者都没有才放行。
// dshmarket@1.69.0 就是被 peer 挡住的（没有 engines.dsh）。
test('no engines and no dsh peer is let through', () => {
  const rows = [
    { name: 'a', version: '1.0.0', range: null },
    { name: 'b', version: '1.0.0', range: null, peers: {} },
    { name: 'c', version: '1.0.0', range: null, peers: { react: '^18' } },
  ]
  const { summary, refused } = evaluate(rows, '0.3.0-rc.3')
  assert.equal(summary.nothingDeclared, 3)
  assert.equal(summary.peerDeclared, 0)
  assert.equal(summary.refused, 0)
  assert.deepEqual(refused, [])
})

test('no engines but an unmet @deepseek-ai/dsh* peer is refused, and the peer is named', () => {
  const rows = [{ name: 'dshmarket', version: '1.69.0', range: null, peers: { '@deepseek-ai/dsh-settings': '>=0.1.0 <0.3.0-0' } }]
  const { summary, refused } = evaluate(rows, '0.3.0-rc.3')
  assert.equal(summary.refused, 1)
  assert.equal(summary.refusedByPeers, 1)
  assert.equal(summary.refusedByEngines, 0)
  assert.equal(refused[0].by, 'peerDependencies')
  assert.equal(refused[0].unmet[0].dep, '@deepseek-ai/dsh-settings')
})

test('a satisfied dsh peer is let through, and a non-dsh peer is ignored', () => {
  const rows = [
    { name: 'ok', version: '1.0.0', range: null, peers: { '@deepseek-ai/dsh-llm': '>=0.3.0-0 <0.4.0-0' } },
    { name: 'other', version: '1.0.0', range: null, peers: { react: '^18' } },
  ]
  const { summary } = evaluate(rows, '0.3.0-rc.3')
  assert.equal(summary.refused, 0)
  assert.equal(summary.peerDeclared, 1)
  assert.equal(summary.nothingDeclared, 1)
})

// 有 engines.dsh 时运行时忽略 peer，这里也必须忽略——否则会报一个运行时根本不管的失败。
test('engines.dsh decides alone even when a peer would also fail', () => {
  const rows = [{ name: 'x', version: '1.0.0', range: '>=0.3.0-0 <0.4.0-0', peers: { '@deepseek-ai/dsh-llm': '0.1.x' } }]
  const { summary } = evaluate(rows, '0.3.0-rc.3')
  assert.equal(summary.refused, 0)
})

// A range semver cannot read is a data fault, not a compatibility verdict. Folding
// it into `refused` would inflate the number maintainers are asked to act on.
test('an unparsable range is counted on its own, not as a refusal', () => {
  const { summary, refused } = evaluate(rows('not a range'), '0.3.0-rc.3')
  assert.equal(summary.malformedRange, 1)
  assert.equal(summary.refused, 0)
  assert.deepEqual(refused, [])
})

// Enumerating pre-releases is the failure mode that repeats without anyone
// touching the package: it was installable on rc.2 and refused on rc.3.
test('two or more rc pins are reported as the rebroken pattern, one pin is not', () => {
  assert.deepEqual(rcPins('0.3.0-rc.1 || 0.3.0-rc.2'), ['0.3.0-rc.1', '0.3.0-rc.2'])
  const many = evaluate(rows('0.3.0-rc.1 || 0.3.0-rc.2'), '0.3.0-rc.3')
  assert.equal(many.summary.rcPinned, 1)
  assert.deepEqual(many.refused[0].rcPinned, ['0.3.0-rc.1', '0.3.0-rc.2'])
  const one = evaluate(rows('0.3.0-rc.1'), '0.3.0-rc.3')
  assert.equal(one.summary.rcPinned, 0)
  assert.equal(one.summary.refused, 1)
})

test('rowsOf reads the published document shape and keeps entries without a version', () => {
  const doc = {
    plugins: [
      { name: 'a', title: 'o/a', versions: [{ version: '1.0.0', engines: { dsh: '>=0.3.0-0 <0.4.0-0' } }], metadata: { category: 'ui' } },
      { name: 'b', title: 'o/b', versions: [{}] },
    ],
  }
  const out = rowsOf(doc)
  assert.equal(out.length, 2)
  assert.equal(out[0].range, '>=0.3.0-0 <0.4.0-0')
  assert.equal(out[0].category, 'ui')
  assert.equal(out[1].range, null)
  assert.equal(out[1].version, null)
})
