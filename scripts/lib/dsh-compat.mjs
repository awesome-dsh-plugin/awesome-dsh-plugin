/**
 * Derive a plugin's DSH compatibility range (`engines.dsh`) from its npm
 * package manifest, matching `@deepseek-ai/dsh-app-boot`'s runtime evaluator
 * (`evaluatePluginCompatibility`):
 *
 *   1. If the manifest declares its own `engines.dsh` property, that field
 *      decides alone and `peerDependencies` are ignored.
 *   2. Otherwise, every `@deepseek-ai/dsh` or `@deepseek-ai/dsh-*` entry in
 *      `peerDependencies` must be satisfied (skipping pnpm `workspace:^`,
 *      `workspace:~`, and `workspace:*` placeholders, which match the current
 *      runtime).
 *
 * Invalid or overly complex peer ranges return `enginesDsh: null` rather than
 * emitting a range that format-1 index validation would reject.
 */
import semver from 'semver'

const WORKSPACE_RANGES = new Set(['workspace:^', 'workspace:~', 'workspace:*'])
const MAX_COMBINED_CLAUSES = 16
const SEMVER_OPTS = { includePrerelease: true }

function isDshPeer(name) {
  return name === '@deepseek-ai/dsh' || name.startsWith('@deepseek-ai/dsh-')
}

/**
 * Resolve the effective `engines.dsh` range and its provenance from a package manifest.
 * @param {unknown} manifest - parsed package.json / npm packument version object.
 * @returns {{ enginesDsh: string | null, enginesSource: 'engines' | 'peers' | null }}
 */
export function resolveDshCompat(manifest) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { enginesDsh: null, enginesSource: null }
  }

  const engines = manifest.engines
  if (engines && typeof engines === 'object' && !Array.isArray(engines) && Object.hasOwn(engines, 'dsh')) {
    const raw = engines.dsh
    const trimmed = typeof raw === 'string' ? raw.trim() : ''
    if (trimmed !== '' && semver.validRange(trimmed, SEMVER_OPTS) !== null) {
      return { enginesDsh: trimmed, enginesSource: 'engines' }
    }
    // Own engines.dsh is present (even if invalid/workspace); DSH ignores peers.
    return { enginesDsh: null, enginesSource: 'engines' }
  }

  const peers = manifest.peerDependencies
  if (!peers || typeof peers !== 'object' || Array.isArray(peers)) {
    return { enginesDsh: null, enginesSource: null }
  }

  const rawRanges = []
  for (const [name, value] of Object.entries(peers)) {
    if (!isDshPeer(name)) continue
    if (typeof value !== 'string') return { enginesDsh: null, enginesSource: null }
    if (WORKSPACE_RANGES.has(value)) continue
    const trimmed = value.trim()
    if (trimmed === '') return { enginesDsh: null, enginesSource: null }
    const normalized = semver.validRange(trimmed, SEMVER_OPTS)
    if (normalized === null) return { enginesDsh: null, enginesSource: null }
    if (normalized === '*') continue
    rawRanges.push(trimmed)
  }

  if (rawRanges.length === 0) return { enginesDsh: null, enginesSource: null }

  const unique = [...new Set(rawRanges)]
  if (unique.length === 1) {
    return { enginesDsh: unique[0], enginesSource: 'peers' }
  }

  // Exact logical conjunction (AND) across distinct ranges, distributing over `||`.
  // Normalizing each range via `semver.validRange(..., { includePrerelease: true })`
  // expands shorthands (^, ~, x, hyphen ranges) into pure comparator clauses
  // while preserving DSH's prerelease lower-bound semantics (e.g. `^0.3` → `>=0.3.0-0 <0.4.0-0`).
  let combined = ['']
  for (const range of unique) {
    const normalized = semver.validRange(range, SEMVER_OPTS)
    if (normalized === null) return { enginesDsh: null, enginesSource: null }
    const clauses = normalized.split('||').map((part) => part.trim()).filter(Boolean)
    if (clauses.length === 0) return { enginesDsh: null, enginesSource: null }
    const next = []
    for (const acc of combined) {
      for (const clause of clauses) {
        const merged = acc === '' ? clause : `${acc} ${clause}`
        if (semver.validRange(merged, SEMVER_OPTS) === null) return { enginesDsh: null, enginesSource: null }
        next.push(merged)
        if (next.length > MAX_COMBINED_CLAUSES) return { enginesDsh: null, enginesSource: null }
      }
    }
    combined = [...new Set(next)]
  }

  const result = combined.join(' || ')
  if (semver.validRange(result, SEMVER_OPTS) === null) return { enginesDsh: null, enginesSource: null }
  return { enginesDsh: result, enginesSource: 'peers' }
}

export function resolveEnginesDsh(manifest) {
  return resolveDshCompat(manifest).enginesDsh
}
