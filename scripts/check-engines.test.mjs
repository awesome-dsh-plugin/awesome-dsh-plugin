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

// The distinction that decides whether this check is useful: no range is not a
// failure. The runtime only validates a declared range, and a package without
// one installs (verified against dsh-pet, which has no engines.dsh).
test('no range is let through and is never counted as a refusal', () => {
  const { summary, refused } = evaluate(rows(null, undefined, ''), '0.3.0-rc.3')
  assert.equal(summary.noRange, 3)
  assert.equal(summary.declareRange, 0)
  assert.equal(summary.refused, 0)
  assert.deepEqual(refused, [])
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
