import { execFileSync } from 'node:child_process'

/** Oldest addition of the current entry path, including merge resolutions.
 *
 * `--diff-merges=first-parent` changes how a diff is COMPUTED for a merge, not
 * which commits are walked. Do not add `--first-parent`: that would restrict
 * traversal, and an ordinary addition made on a topic branch would then report
 * the merge date instead of its own.
 *
 * Taking `.at(-1)` — the oldest match, since git logs newest first — is what
 * makes asking for merge diffs up front safe. A merge can also match `A`
 * relative to its first parent, but it is always newer than the commit that
 * really added the file, so the oldest match is still the right answer.
 */
export const SMALL_UNDATED_LIMIT = 50

export function firstAddedDate(file, cwd = process.cwd()) {
  const out = execFileSync('git', [
    'log', '--diff-merges=first-parent', '--no-patch', '--diff-filter=A',
    '--format=%cI', '--', file.replaceAll('\\', '/'),
  ], { cwd, encoding: 'utf8', windowsHide: true }).trim().split(/\r?\n/).filter(Boolean)
  const oldest = out.at(-1)
  return oldest ? new Date(oldest).toISOString() : null
}

/**
 * Fill missing added-dates in `dates` (mutates `dates` in place, never
 * overwriting existing pins).
 *
 * When `data/added-dates.json` already pins the published catalogue, a PR or
 * post-merge build only has a handful of new entries. Walking the entire
 * README.md patch history + data/plugins/ tree history for 1 new file costs
 * 40–68 minutes of O(N^2) git diffs on CI runners, only to fall through to
 * `firstAddedDate(file)` for that new file anyway.
 *
 * For small undated sets (<= `smallLimit`), look up each missing entry's YAML
 * addition directly via `firstAddedDate(file)`. For larger gaps (e.g. a cold
 * rebuild without a populated baseline), fall back to `deriveFullHistory()`
 * first and then `firstAddedDate(file)` for any remainder.
 */
export function fillMissingAddedDates({
  ordered,
  dates,
  entryFiles,
  deriveFullHistory,
  lookupFile = firstAddedDate,
  smallLimit = SMALL_UNDATED_LIMIT,
}) {
  const missing = ordered.filter((e) => !dates[e.url])
  if (!missing.length) return []

  if (missing.length > smallLimit && typeof deriveFullHistory === 'function') {
    deriveFullHistory()
  }

  let stillUndated = ordered.filter((e) => !dates[e.url])
  if (stillUndated.length) {
    for (const e of stillUndated) {
      const file = entryFiles[e.url]
      if (!file) continue
      try {
        const iso = lookupFile(file)
        if (iso) dates[e.url] = iso
      } catch { /* not committed yet — falls through to caller's refusal */ }
    }
    stillUndated = ordered.filter((e) => !dates[e.url])
  }
  return stillUndated
}

/**
 * Append derived added-dates for newly merged entries not yet pinned in
 * `existingDates`. Never overwrites existing keys and never invents a date
 * for an uncommitted file.
 */
export function syncAddedDates({ entries, existingDates, lookupFile = firstAddedDate }) {
  const next = { ...existingDates }
  const added = []
  for (const e of entries) {
    if (next[e.url] || !e.file) continue
    try {
      const iso = lookupFile(e.file)
      if (iso) {
        next[e.url] = iso
        added.push({ url: e.url, file: e.file, date: iso })
      }
    } catch { /* uncommitted or outside shallow depth — leave unpinned */ }
  }
  return { dates: next, added }
}
