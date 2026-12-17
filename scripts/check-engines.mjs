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
// A package that declares no `engines.dsh` is *not* automatically fine: the
// runtime then checks every `@deepseek-ai/dsh*` peerDependency against the same
// version and refuses on an unmet peer. `dshmarket@1.69.0` was blocked exactly
// that way (`peerDependencies["@deepseek-ai/dsh-settings"]: 0.2.x`, no engines).
// Only an entry that declares neither is let through.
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
    // peerDependencies 只在输入带它时才存在；已发布的 index.json 不带，这正是「只读 index
    // 算不出真实结论」的原因（见 README 的更正段）。
    const peers = version.peerDependencies
    return {
      name: plugin.name,
      version: version.version ?? null,
      range: version.engines?.dsh ?? null,
      ...(peers !== undefined && peers !== null && typeof peers === 'object' ? { peers } : {}),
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
  const withEngines = rows.filter((row) => typeof row.range === 'string' && row.range !== '')
  const refused = []
  let malformed = 0
  let peerDeclared = 0
  let nothingDeclared = 0

  const peerRefusal = (peers) => {
    const unmet = []
    for (const [dep, range] of Object.entries(peers ?? {})) {
      if (dep !== '@deepseek-ai/dsh' && !dep.startsWith('@deepseek-ai/dsh-')) continue
      if (typeof range !== 'string') continue
      const effective = ['workspace:^', 'workspace:~', 'workspace:*'].includes(range) ? target : range
      if (semver.validRange(effective) === null) { unmet.push({ dep, range, unreadable: true }); continue }
      if (!semver.satisfies(target, effective, { includePrerelease: true })) unmet.push({ dep, range })
    }
    return unmet
  }

  for (const row of rows) {
    if (typeof row.range === 'string' && row.range !== '') {
      // engines.dsh 独占判定：它存在时 peer 被运行时忽略，这里也一样。
      if (semver.validRange(row.range) === null) { malformed += 1; continue }
      if (semver.satisfies(target, row.range, { includePrerelease: true })) continue
      const pins = rcPins(row.range)
      refused.push({ ...row, by: 'engines.dsh', rcPinned: pins.length >= 2 ? pins : null })
      continue
    }
    if (row.peers !== undefined) {
      const unmet = peerRefusal(row.peers)
      if (unmet.length > 0) { refused.push({ ...row, by: 'peerDependencies', unmet, rcPinned: null }); continue }
      const dshPeers = Object.keys(row.peers).filter((d) => d === '@deepseek-ai/dsh' || d.startsWith('@deepseek-ai/dsh-'))
      if (dshPeers.length > 0) { peerDeclared += 1; continue }
      nothingDeclared += 1
      continue
    }
    // 输入源根本没有 peer 信息（已发布的 index.json 只带 engines）：不能断言它装得上。
    nothingDeclared += 1
  }

  refused.sort((a, b) => a.name.localeCompare(b.name))
  const peersVisible = rows.some((row) => row.peers !== undefined)
  return {
    summary: {
      target,
      entries: rows.length,
      declareRange: withEngines.length,
      nothingDeclared,
      peerDeclared,
      peersVisible,
      malformedRange: malformed,
      refused: refused.length,
      refusedByEngines: refused.filter((r) => r.by === 'engines.dsh').length,
      refusedByPeers: refused.filter((r) => r.by === 'peerDependencies').length,
      refusedShare: withEngines.length === 0 ? 0 : +((refused.length / withEngines.length) * 100).toFixed(1),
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
    `${summary.refused} refuse DSH ${summary.target}: ${summary.refusedByEngines} by engines.dsh, ` +
      `${summary.refusedByPeers} by an unmet @deepseek-ai/dsh* peerDependency.`,
    `${summary.declareRange} entries declare engines.dsh; ${summary.peerDeclared} declare no engines but a dsh peer; ` +
      `${summary.nothingDeclared} declare neither. ${summary.malformedRange} declare a range semver cannot read.`,
  ]
  if (!summary.peersVisible) {
    lines.push(
      'input carries no peerDependencies (index.json records only engines), so the peer count is 0 by construction — ' +
        'treat this as a floor, not a total.',
    )
  }
  if (summary.rcPinned > 0) {
    lines.push('', `${summary.rcPinned} pin individual pre-releases, so they drop out again on every rc release:`)
    for (const row of refused.filter((r) => r.rcPinned).slice(0, 10)) {
      lines.push(`  ${row.name}@${row.version ?? '?'}  ${row.rcPinned.join(' || ')}`)
    }
  }
  if (refused.length > 0) {
    lines.push('', `Refused (first 40 of ${refused.length}):`)
    for (const row of refused.slice(0, 40)) {
      const detail = row.by === 'engines.dsh' ? `engines.dsh: ${row.range}` : row.unmet.map((u) => `${u.dep}: ${u.range}`).join(' · ')
      lines.push(`  ${row.name}@${row.version ?? '?'}  [${row.by}] ${detail}`)
    }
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
