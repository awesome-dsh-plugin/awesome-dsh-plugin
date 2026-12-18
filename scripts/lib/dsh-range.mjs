/**
 * Which DSH version range a published plugin declares.
 *
 * A package may state it in `engines.dsh`, or leave that out and support a
 * different slice of dsh releases through its `@deepseek-ai/dsh*` peers. dsh's
 * install gate reads both: `engines.dsh` when present, otherwise the peers on
 * the lockstep `@deepseek-ai/dsh` packages, and a package that declares
 * neither is let through. The plugin market index has one field,
 * `versions[].engines.dsh`, so this module decides which declaration fills it.
 *
 * The two functions are deliberately separate: one runs while probing a
 * registry document, the other while building the index from the recorded
 * facts, and a test can check each without a network.
 */
import semver from 'semver'

/** Packages that ship on dsh's lockstep release line, so their peer range reads as a dsh range. */
const LOCKSTEP = /^@deepseek-ai\/dsh(?:-|$)/

/** A usable range, or null: malformed declarations and workspace links say nothing about a released host. */
function usable(range) {
  return typeof range === 'string' && !range.startsWith('workspace:') && semver.validRange(range) !== null ? range : null
}

/**
 * The lockstep peer range of one manifest, for the packages that declare no
 * `engines.dsh` at all.
 *
 * Only an unambiguous answer is returned. When several lockstep peers
 * disagree, the range that satisfies all of them is a conjunction this format
 * cannot express, so null is returned and the index keeps declaring nothing —
 * the same status quo a reader had before, instead of a range that would pass
 * for the wrong host. In the 2026-12-17 catalog 91 of 1,720 peer-only packages
 * are in that state; the other 1,629 resolve to one range.
 *
 * @param manifest - a registry or repository package manifest.
 * @returns the peer range to publish, or null.
 */
export function peerDshRange(manifest) {
  const peers = manifest?.peerDependencies
  if (typeof peers !== 'object' || peers === null) return null
  const ranges = Object.entries(peers)
    .filter(([name]) => LOCKSTEP.test(name))
    .map(([, range]) => usable(range))
    .filter((range) => range !== null)
  if (ranges.length === 0) return null
  return new Set(ranges).size === 1 ? ranges[0] : null
}

/**
 * The DSH range to publish for one entry: the manifest's own `engines.dsh`,
 * else the recorded lockstep peer range.
 *
 * An empty `engines` says "any DSH version", so the peer fallback is what makes
 * the index agree with the gate for the roughly 1.6k peer-only packages in the
 * list. `semver.validRange` still has the last word, so a malformed recorded
 * value degrades to "declares nothing" rather than a document the host refuses.
 *
 * @param record - one `data/npm-map.json` row.
 * @returns the range to publish, or undefined when the entry declares none.
 */
export function dshRangeOf(record) {
  for (const candidate of [record?.enginesDsh, record?.peerDsh]) {
    const range = usable(candidate)
    if (range !== null) return range
  }
  return undefined
}
