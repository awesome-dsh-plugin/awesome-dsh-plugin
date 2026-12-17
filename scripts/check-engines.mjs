// Which listed plugins declare a dsh range that excludes the harness version in use?
//
// `probe-npm.mjs` records each package's `engines.dsh`, and `market-index.mjs`
// copies it into `index.json` untouched. Nothing evaluates it. Since 0.3.0 the
// runtime does, and at install time it refuses:
//
//   dsh: installation rejected: Plugin dsh-remote@1.6.11 is incompatible with
//   dsh 0.3.0-rc.3: requirements {"engines.dsh":"... || 0.3.0-rc.1 || 0.3.0-rc.2"}
//   dsh: nothing was installed.
//
// A package that declares no `engines.dsh` is let through, so "no range" is not
// a failure and is not counted as one.
//
// Usage:
//   node scripts/check-engines.mjs                       # published index.json
//   node scripts/check-engines.mjs --json                # machine-readable
//   DSH_TARGET=0.3.0 node scripts/check-engines.mjs      # judge a stable line
//   node scripts/check-engines.mjs --from-index ./index.json
//   node scripts/check-engines.mjs --fail-over 800       # opt-in gate
//
// Exit code is 0: this measures, it does not judge. --fail-over makes it exit 1
// above a threshold for a workflow that wants a gate.
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import semver from 'semver'

const PKG = 'dsh-plugin-catalog'

// Ranges that name individual pre-releases leave the installable set each time a
// new `rc` ships. `0.3.0-rc.1 || 0.3.0-rc.2` was installable on 12-14 and
// refused on 12-16; two or more such pins is the pattern worth reporting.
const RC_PIN = /^0?\.\d+\.\d+-rc\.\d+$/

export function rcPins(range) {
  if (typeof range !== 'string') return []
  return range
    .split('||')
    .map((part) => part.trim())
    .filter((part) => RC_PIN.test(part))
}

// `index.json` → one row per entry, keeping the fields the verdict needs.
export function rowsOf(doc) {
  const entries = Array.isArray(doc?.plugins) ? doc.plugins : []
  return entries.map((plugin) => {
    const version = plugin.versions?.[0] ?? {}
    return {
      name: plugin.name,
      version: version.version ?? null,
      range: version.engines?.dsh ?? null,
      entry: plugin.title ?? plugin.homepage ?? plugin.name,
      category: plugin.metadata?.category ?? null,
    }
  })
}

/**
 * Evaluate every entry against one harness version.
 *
 * Three outcomes, and the difference matters:
 *   no range        → installable; the runtime only validates a declared range
 *   unreadable      → counted separately, not as a refusal (it is a data fault)
 *   out of range    → refused, which is what a user sees as "cannot install"
 */
export function evaluate(rows, target) {
  const declared = rows.filter((row) => typeof row.range === 'string' && row.range !== '')
  const refused = []
  let malformed = 0
  for (const row of declared) {
    if (semver.validRange(row.range) === null) {
      malformed += 1
      continue
    }
    if (semver.satisfies(target, row.range, { includePrerelease: true })) continue
    const pins = rcPins(row.range)
    refused.push({ ...row, rcPinned: pins.length >= 2 ? pins : null })
  }
  refused.sort((a, b) => a.name.localeCompare(b.name))
  return {
    summary: {
      target,
      entries: rows.length,
      declareRange: declared.length,
      noRange: rows.length - declared.length,
      malformedRange: malformed,
      refused: refused.length,
      refusedShare: declared.length === 0 ? 0 : +((refused.length / declared.length) * 100).toFixed(1),
      rcPinned: refused.filter((row) => row.rcPinned).length,
    },
    refused,
  }
}

// The default source is what a reader of the site actually receives: the
// published index document, not the local probe cache. `data/npm-map.json` is
// git-ignored and only exists after a probe run, so a check that needed it could
// not run in CI without re-probing the whole catalog first.
export async function readPublishedIndex(fetchImpl = fetch) {
  const meta = await fetchImpl(`https://registry.npmjs.org/${PKG}/latest`, { headers: { accept: 'application/json' } })
  if (!meta.ok) throw new Error(`registry answered ${meta.status} for ${PKG}`)
  const manifest = await meta.json()
  const indexUrl = `https://cdn.jsdelivr.net/npm/${PKG}@${manifest.version}/index.json`
  const res = await fetchImpl(indexUrl)
  if (!res.ok) throw new Error(`index fetch answered ${res.status} for ${indexUrl}`)
  return { doc: await res.json(), source: `${PKG}@${manifest.version}/index.json` }
}

function report({ summary, refused }, source) {
  const lines = [
    `${summary.refused} of ${summary.declareRange} entries that declare engines.dsh refuse DSH ${summary.target} ` +
      `(${summary.refusedShare}%); ${summary.noRange} declare none and are let through; ` +
      `${summary.malformedRange} declare a range semver cannot read.`,
  ]
  if (summary.rcPinned > 0) {
    lines.push('', `${summary.rcPinned} pin individual pre-releases, so they drop out again on every rc release:`)
    for (const row of refused.filter((r) => r.rcPinned).slice(0, 10)) {
      lines.push(`  ${row.name}@${row.version ?? '?'}  ${row.rcPinned.join(' || ')}`)
    }
  }
  if (refused.length > 0) {
    lines.push('', `Refused (first 40 of ${refused.length}):`)
    for (const row of refused.slice(0, 40)) lines.push(`  ${row.name}@${row.version ?? '?'}  ${row.range}`)
    if (refused.length > 40) lines.push(`  … and ${refused.length - 40} more (--json for all)`)
  }
  lines.push('', `source: ${source}`)
  return lines.join('\n')
}

async function main() {
  const args = process.argv.slice(2)
  const has = (flag) => args.includes(flag)
  const valueOf = (flag) => {
    const i = args.indexOf(flag)
    return i >= 0 ? args[i + 1] : undefined
  }
  const target = process.env.DSH_TARGET ?? '0.3.0-rc.3'
  const fromIndex = valueOf('--from-index')
  const failOver = valueOf('--fail-over')

  let doc
  let source
  if (fromIndex) {
    doc = JSON.parse(fs.readFileSync(fromIndex, 'utf8'))
    source = fromIndex
  } else {
    const read = await readPublishedIndex()
    doc = read.doc
    source = read.source
  }

  const result = evaluate(rowsOf(doc), target)
  if (has('--json')) console.log(JSON.stringify({ ...result.summary, source, rows: result.refused }, null, 1))
  else console.log(report(result, source))

  if (failOver !== undefined) {
    const limit = Number(failOver)
    if (!Number.isFinite(limit)) {
      console.error('--fail-over expects a number')
      process.exit(2)
    }
    if (result.summary.refused > limit) process.exit(1)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
