import test from 'node:test'
import assert from 'node:assert/strict'
import {
  capDailySpikes,
  dailyRangeResult,
  detectVersionAnomaly,
  rankingDownloadsOf,
} from './lib/download-integrity.mjs'

function makeDays(values, startDay = 1) {
  return values.map((downloads, i) => ({
    day: `2026-12-${String(startDay + i).padStart(2, '0')}`,
    downloads,
  }))
}

test('capDailySpikes caps isolated spikes at 5x active-day median without distorting organic growth', () => {
  // Steady ~2,000/day with a 680,000 single-day spike (like dsh-windows-mcp)
  const values = Array.from({ length: 29 }, () => 2000)
  values.splice(15, 0, 680_000)
  const res = capDailySpikes(makeDays(values))
  assert.equal(res.median, 2000)
  assert.equal(res.dailyCap, 10_000)
  assert.equal(res.clippedDays, 1)
  assert.equal(res.cappedTotal, 29 * 2000 + 10_000)

  // Two-day 5M/day spike on a 50k/day organic package (like dsh-mobile-plugin)
  const mobile = Array.from({ length: 28 }, () => 50_000)
  mobile.push(5_000_000, 4_960_000)
  const mobRes = capDailySpikes(makeDays(mobile))
  assert.equal(mobRes.median, 50_000)
  assert.equal(mobRes.dailyCap, 250_000)
  assert.equal(mobRes.clippedDays, 2)
  assert.equal(mobRes.cappedTotal, 28 * 50_000 + 2 * 250_000)

  // Organic steady package (dshmarket-like): zero days clipped
  const organic = Array.from({ length: 30 }, (_, i) => 20_000 + i * 2_000)
  const orgRes = capDailySpikes(makeDays(organic))
  assert.equal(orgRes.clippedDays, 0)
  assert.equal(orgRes.cappedTotal, orgRes.rawTotal)
})

test('capDailySpikes trims leading zeros for newly launched packages and respects 500/day floor', () => {
  // 25 pre-launch zero days, then 5 active days growing 50 -> 450/day
  const values = [...Array(25).fill(0), 50, 120, 220, 350, 450]
  const res = capDailySpikes(makeDays(values))
  assert.equal(res.activeDays, 5)
  assert.equal(res.median, 220)
  assert.equal(res.dailyCap, 1100)
  assert.equal(res.clippedDays, 0)
  assert.equal(res.cappedTotal, 50 + 120 + 220 + 350 + 450)

  // Small package with median 20/day growing to 400/day stays unclipped under floorCap 500
  const small = [...Array(20).fill(0), ...Array(9).fill(20), 400]
  const smallRes = capDailySpikes(makeDays(small))
  assert.equal(smallRes.dailyCap, 500)
  assert.equal(smallRes.clippedDays, 0)
  assert.equal(smallRes.cappedTotal, 9 * 20 + 400)
})

test('dailyRangeResult validates package name and window boundaries strictly', () => {
  const window = { start: '2026-11-22', end: '2026-12-21' }
  const ok = dailyRangeResult({ package: 'demo', ...window, downloads: [{ day: '2026-12-21', downloads: 120 }] }, 'demo', window)
  assert.equal(ok.cappedTotal, 120)
  assert.throws(() => dailyRangeResult({ package: 'other', ...window, downloads: [{ day: '2026-12-21', downloads: 120 }] }, 'demo', window))
  assert.throws(() => dailyRangeResult({ package: 'demo', start: '2026-11-20', end: '2026-12-21', downloads: [{ day: '2026-12-21', downloads: 120 }] }, 'demo', window))
})

test('detectVersionAnomaly catches all-version fanout while sparing organic multi-version packages', () => {
  // drscrewdriver-like: 60 versions all receiving 400-500/week
  const fanout = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`0.1.${i}`, 400 + (i % 50)]))
  const res = detectVersionAnomaly(fanout)
  assert.equal(res.anomaly, 'version_fanout')
  assert.equal(res.needsRegistryCheck, false)

  // dshmarket-like: 200 versions, old ones get 5-20/week, top 5 recent get 50k-95k
  const organic = Object.fromEntries(Array.from({ length: 195 }, (_, i) => [`1.${i}.0`, 5 + (i % 15)]))
  Object.assign(organic, { '1.88.2': 94_000, '1.88.3': 96_000, '1.88.4': 79_000, '1.88.5': 49_000, '1.88.6': 45_000 })
  assert.deepEqual(detectVersionAnomaly(organic), { anomaly: null, needsRegistryCheck: false })
})

test('detectVersionAnomaly catches obsolete single-version dominance but spares latest or recently superseded versions', () => {
  const nowMs = Date.parse('2026-12-22T00:00:00Z')
  const skillpieLike = { '1.1.5': 956_298, '2.4.0': 1237, '2.5.0': 967 }

  // Without registry timestamps, requests lazy registry check
  const step1 = detectVersionAnomaly(skillpieLike)
  assert.equal(step1.anomaly, null)
  assert.equal(step1.needsRegistryCheck, true)
  assert.equal(step1.candidateVersion, '1.1.5')

  // Superseded >= 14 days ago -> flagged
  const step2 = detectVersionAnomaly(skillpieLike, {
    latestVersion: '2.5.0',
    nowMs,
    versionTimes: {
      '1.1.5': '2026-11-15T00:00:00Z',
      '2.4.0': '2026-12-01T00:00:00Z',
      '2.5.0': '2026-12-20T00:00:00Z',
    },
  })
  assert.equal(step2.anomaly, 'obsolete_version_dominance')

  // Latest version itself accounts for 95% (like dsh-pet@0.4.14) -> NOT flagged
  const latestDom = { '0.4.14': 80_000, '0.4.13': 3000, '0.4.12': 1000 }
  const petRes = detectVersionAnomaly(latestDom, {
    latestVersion: '0.4.14',
    nowMs,
    versionTimes: { '0.4.12': '2026-09-01T00:00:00Z', '0.4.13': '2026-10-01T00:00:00Z', '0.4.14': '2026-11-01T00:00:00Z' },
  })
  assert.equal(petRes.anomaly, null)

  // Superseded only 3 days ago -> NOT flagged (grace period)
  const freshRelease = detectVersionAnomaly(skillpieLike, {
    latestVersion: '2.5.0',
    nowMs,
    versionTimes: {
      '1.1.5': '2026-11-15T00:00:00Z',
      '2.5.0': '2026-12-19T00:00:00Z',
    },
  })
  assert.equal(freshRelease.anomaly, null)
})

test('rankingDownloadsOf uses npmjs-only, prefers spike-capped rankDownloads, and omits anomalous entries', () => {
  assert.equal(rankingDownloadsOf({ downloads: 900_000, npm: 120_000, npmmirror: 780_000 }), 120_000)
  assert.equal(rankingDownloadsOf({ downloads: 900_000, npm: 120_000, npmmirror: 780_000, rankDownloads: 85_000 }), 85_000)
  assert.equal(rankingDownloadsOf({ downloads: 900_000, npm: 120_000, rankDownloads: 85_000, anomaly: 'version_fanout' }), undefined)
  assert.equal(rankingDownloadsOf({ downloads: 0 }), 0)
  assert.equal(rankingDownloadsOf({ npm: 0, downloads: 500, npmmirror: 500 }), 0)
  assert.equal(rankingDownloadsOf(null), undefined)
})
