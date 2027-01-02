import semver from 'semver'

export const DEFAULT_SPIKE_MULTIPLIER = 5
export const DEFAULT_DAILY_FLOOR_CAP = 500
export const DEFAULT_FANOUT_MIN_VERSIONS = 20
export const DEFAULT_FANOUT_MIN_P10 = 100
export const DEFAULT_FANOUT_P10_MEDIAN_RATIO = 0.5
export const DEFAULT_DOMINANCE_MIN_WEEKLY = 20_000
export const DEFAULT_DOMINANCE_SHARE = 0.9
export const DEFAULT_SUPERSEDED_DAYS = 14

function isValidCount(v) {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
}

function medianOfSorted(sorted) {
  const n = sorted.length
  if (n === 0) return 0
  const mid = Math.floor(n / 2)
  return n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Cap single-day spikes against a package's own active-day median.
 *
 * Leading zero days are trimmed before computing the median so newly published
 * packages are judged on their active days rather than pre-launch zeros. A
 * floor cap (default 500/day) prevents clipping small or early-stage packages
 * during organic growth.
 */
export function capDailySpikes(
  dailyRows,
  { multiplier = DEFAULT_SPIKE_MULTIPLIER, floorCap = DEFAULT_DAILY_FLOOR_CAP } = {},
) {
  if (!Array.isArray(dailyRows) || dailyRows.length === 0) {
    throw new Error('Missing or empty daily download range')
  }
  const values = dailyRows.map((row) => {
    if (!row || typeof row.day !== 'string' || !isValidCount(row.downloads)) {
      throw new Error('Malformed daily download row')
    }
    return row.downloads
  })

  const rawTotal = values.reduce((sum, v) => sum + v, 0)
  const firstActive = values.findIndex((v) => v > 0)
  if (firstActive === -1) {
    return { cappedTotal: 0, rawTotal: 0, dailyCap: floorCap, median: 0, activeDays: 0, clippedDays: 0 }
  }

  const active = values.slice(firstActive).sort((a, b) => a - b)
  const median = medianOfSorted(active)
  const dailyCap = Math.max(floorCap, Math.ceil(median * multiplier))

  let cappedTotal = 0
  let clippedDays = 0
  for (const v of values) {
    if (v > dailyCap) {
      cappedTotal += dailyCap
      clippedDays += 1
    } else {
      cappedTotal += v
    }
  }
  return { cappedTotal, rawTotal, dailyCap, median, activeDays: active.length, clippedDays }
}

/**
 * Validate `api.npmjs.org/downloads/range/<start>:<end>/<pkg>` response body.
 */
export function dailyRangeResult(body, name, window) {
  if (
    !body
    || body.package !== name
    || body.start !== window.start
    || body.end !== window.end
    || !Array.isArray(body.downloads)
    || body.downloads.length === 0
  ) {
    throw new Error('Missing, invalid, or stale npm daily range response')
  }
  return capDailySpikes(body.downloads)
}

/**
 * Inspect per-version 7-day download distribution (`api.npmjs.org/versions/<pkg>/last-week`)
 * for two objective inflation signatures:
 *
 * 1. `version_fanout`: >= 20 versions where the 10th percentile is >= 100/week
 *    AND >= 50% of the median (flat bot sweep across every historical version).
 * 2. `obsolete_version_dominance`: > 20,000 weekly downloads where >= 90% land
 *    on a single version that is NOT `latest` and has been superseded by a
 *    newer stable release published at least 14 days ago.
 *
 * When rule 2's share/volume threshold triggers but `versionTimes`/`latestVersion`
 * were not yet supplied, returns `{ anomaly: null, needsRegistryCheck: true }`
 * so the caller only fetches the full registry document for the few packages
 * that actually need the 14-day superseded check.
 */
export function detectVersionAnomaly(
  versionDownloads,
  {
    versionTimes = null,
    latestVersion = null,
    nowMs = Date.now(),
    minFanoutVersions = DEFAULT_FANOUT_MIN_VERSIONS,
    minFanoutP10 = DEFAULT_FANOUT_MIN_P10,
    fanoutP10ToMedianRatio = DEFAULT_FANOUT_P10_MEDIAN_RATIO,
    dominanceMinWeekly = DEFAULT_DOMINANCE_MIN_WEEKLY,
    dominanceShare = DEFAULT_DOMINANCE_SHARE,
    supersededDays = DEFAULT_SUPERSEDED_DAYS,
  } = {},
) {
  if (!versionDownloads || typeof versionDownloads !== 'object' || Array.isArray(versionDownloads)) {
    throw new Error('Invalid per-version downloads map')
  }
  const entries = Object.entries(versionDownloads).filter(([, v]) => isValidCount(v))
  if (entries.length === 0) return { anomaly: null, needsRegistryCheck: false }

  const counts = entries.map(([, v]) => v).sort((a, b) => a - b)
  const total = counts.reduce((sum, v) => sum + v, 0)
  const n = counts.length

  if (n >= minFanoutVersions) {
    const p10 = counts[Math.floor(n * 0.1)]
    const median = counts[Math.floor(n * 0.5)]
    if (p10 >= minFanoutP10 && median > 0 && p10 >= median * fanoutP10ToMedianRatio) {
      return {
        anomaly: 'version_fanout',
        needsRegistryCheck: false,
        detail: { versions: n, p10, median, total },
      }
    }
  }

  let topVer = ''
  let topCount = -1
  for (const [ver, cnt] of entries) {
    if (cnt > topCount) {
      topVer = ver
      topCount = cnt
    }
  }

  if (total > dominanceMinWeekly && topCount / total >= dominanceShare) {
    if (!versionTimes || typeof latestVersion !== 'string' || latestVersion === '') {
      return {
        anomaly: null,
        needsRegistryCheck: true,
        candidateVersion: topVer,
        share: topCount / total,
        total,
      }
    }
    if (topVer !== latestVersion && semver.valid(topVer)) {
      const topTs = Date.parse(versionTimes[topVer])
      const cutoffMs = nowMs - supersededDays * 86_400_000
      let supersededBy = null
      for (const [ver, iso] of Object.entries(versionTimes)) {
        if (ver === 'created' || ver === 'modified' || ver === topVer) continue
        if (!semver.valid(ver) || semver.prerelease(ver) !== null) continue
        if (!semver.gt(ver, topVer)) continue
        const ts = Date.parse(iso)
        if (!Number.isFinite(ts)) continue
        if (Number.isFinite(topTs) && ts <= topTs) continue
        if (ts <= cutoffMs) {
          supersededBy = ver
          break
        }
      }
      if (supersededBy !== null) {
        return {
          anomaly: 'obsolete_version_dominance',
          needsRegistryCheck: false,
          detail: {
            version: topVer,
            latestVersion,
            supersededBy,
            share: Number((topCount / total).toFixed(4)),
            total,
          },
        }
      }
    }
  }

  return { anomaly: null, needsRegistryCheck: false }
}

/**
 * Resolve the anti-inflation `downloads_30d` ranking metric from a downloads.json
 * row:
 * - Omit (`undefined`) when flagged with a confirmed `anomaly`.
 * - Prefer spike-capped `rankDownloads` (derived from `npmjs.org` daily range).
 * - Otherwise use `npm` (`npmjs.org` only, excluding `npmmirror`).
 * - Fall back to `downloads` only for legacy/test rows without `npm`/`npmmirror`.
 */
export function rankingDownloadsOf(entry) {
  if (!entry || typeof entry !== 'object') return undefined
  if (typeof entry.anomaly === 'string' && entry.anomaly !== '') return undefined
  if (typeof entry.rankDownloads === 'number' && Number.isFinite(entry.rankDownloads) && entry.rankDownloads >= 0) {
    return entry.rankDownloads
  }
  if (typeof entry.npm === 'number' && Number.isFinite(entry.npm) && entry.npm >= 0) {
    return entry.npm
  }
  if (entry.npmmirror === undefined && typeof entry.downloads === 'number' && Number.isFinite(entry.downloads) && entry.downloads >= 0) {
    return entry.downloads
  }
  return undefined
}
