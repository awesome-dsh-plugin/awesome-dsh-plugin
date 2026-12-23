// Use explicit UTC dates: relative npm endpoints can return an old cached window.
export function downloadWindow(now = new Date()) {
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 86400000)
  const start = new Date(end.getTime() - 29 * 86400000)
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) }
}

export function downloadResult(body, name, window, checkedAt) {
  // A one-package unscoped batch uses the same shape as a scoped request.
  const row = body?.package === name ? body : body?.[name]
  if (!row || row.package !== name || row.start !== window.start || row.end !== window.end
      || !Number.isSafeInteger(row.downloads) || row.downloads < 0) {
    throw new Error('Missing, invalid, or stale npm download response')
  }
  return { downloads: row.downloads, checkedAt, start: row.start, end: row.end }
}

/**
 * Parse one `registry.npmmirror.com/downloads/point/<start>:<end>/<pkg>` reply.
 * A 404 means the package has not been synced or downloaded on npmmirror (0),
 * while any malformed or date-mismatched 200 throws so a stale reply never
 * overwrites good data.
 */
export function npmmirrorDownloadResult(status, body, name, window) {
  if (status === 404) return 0
  if (status !== 200 || !body || body.package !== name || body.start !== window.start || body.end !== window.end
      || !Number.isSafeInteger(body.downloads) || body.downloads < 0) {
    throw new Error('Missing, invalid, or stale npmmirror download response')
  }
  return body.downloads
}

/** Recover an already-fresh npmjs.org count from disk for the same window. */
export function existingNpmEntry(entry, window) {
  if (!entry || entry.start !== window.start || entry.end !== window.end || typeof entry.checkedAt !== 'string') {
    return null
  }
  const npm = Number.isSafeInteger(entry.npm) && entry.npm >= 0
    ? entry.npm
    : entry.npmmirror === undefined && Number.isSafeInteger(entry.downloads) && entry.downloads >= 0
      ? entry.downloads
      : null
  if (npm === null) return null
  return { downloads: npm, checkedAt: entry.checkedAt, start: entry.start, end: entry.end }
}

/**
 * Combine an npmjs.org 30-day count with an optional npmmirror count for the
 * same window. When npmmirror failed (`null`), carry forward a same-window
 * cached mirror count if present, otherwise omit `npmmirror` instead of
 * fabricating zero.
 */
export function combineDownloads(npmEntry, npmmirrorCount, previousEntry = undefined) {
  const npm = npmEntry.downloads
  const sameWindow = previousEntry
    && previousEntry.start === npmEntry.start && previousEntry.end === npmEntry.end
  const integrityFields = {}
  if (sameWindow) {
    if (Number.isSafeInteger(previousEntry.rankDownloads) && previousEntry.rankDownloads >= 0) {
      integrityFields.rankDownloads = previousEntry.rankDownloads
    }
    if (typeof previousEntry.integrityWindow === 'string' && previousEntry.integrityWindow !== '') {
      integrityFields.integrityWindow = previousEntry.integrityWindow
    }
  }
  if (typeof previousEntry?.anomaly === 'string' && previousEntry.anomaly !== '') {
    integrityFields.anomaly = previousEntry.anomaly
  }
  if (typeof previousEntry?.integrityCheckedAt === 'string' && previousEntry.integrityCheckedAt !== '') {
    integrityFields.integrityCheckedAt = previousEntry.integrityCheckedAt
  }
  if (Number.isSafeInteger(npmmirrorCount) && npmmirrorCount >= 0) {
    return {
      downloads: npm + npmmirrorCount,
      npm,
      npmmirror: npmmirrorCount,
      ...integrityFields,
      checkedAt: npmEntry.checkedAt,
      start: npmEntry.start,
      end: npmEntry.end,
    }
  }
  if (sameWindow
      && Number.isSafeInteger(previousEntry.npmmirror) && previousEntry.npmmirror >= 0) {
    return {
      downloads: npm + previousEntry.npmmirror,
      npm,
      npmmirror: previousEntry.npmmirror,
      ...integrityFields,
      checkedAt: npmEntry.checkedAt,
      start: npmEntry.start,
      end: npmEntry.end,
    }
  }
  return {
    downloads: npm,
    npm,
    ...integrityFields,
    checkedAt: npmEntry.checkedAt,
    start: npmEntry.start,
    end: npmEntry.end,
  }
}
