import semver from 'semver'

/** A floating asset is resolved against the same repository's latest stable release. */
export function latestReleaseAsset(entry) {
  const source = /^https:\/\/github\.com\/([A-Za-z0-9-]+\/[A-Za-z0-9._-]+)(?:\/tree\/[^/]+\/.+)?\/?$/.exec(entry.url)
  const asset = /^https:\/\/github\.com\/([A-Za-z0-9-]+\/[A-Za-z0-9._-]+)\/releases\/latest\/download\/([A-Za-z0-9._-]+\.(?:tgz|tar\.gz))$/.exec(entry.tarball ?? '')
  if (!source || !asset || source[1].toLowerCase() !== asset[1].toLowerCase()) return null
  return { repo: source[1], name: asset[2] }
}

function pinnedAsset(entry, tag) {
  const asset = latestReleaseAsset(entry)
  if (!asset || typeof tag !== 'string' || !tag || tag.length > 256 ||
      tag.split('/').some(part => !part || part === '.' || part === '..' || part.includes('\\'))) return null
  const tarball = `https://github.com/${asset.repo}/releases/download/${encodeURIComponent(tag)}/${asset.name}`
  const url = releaseManifestUrl({ ...entry, tarball })
  return url ? { tarball, url } : null
}

/** Resolve only an uploaded, exactly named asset from a non-draft, non-prerelease
 * response returned by the same repository's GitHub releases/latest endpoint. */
export function resolveLatestRelease(entry, release) {
  const asset = latestReleaseAsset(entry)
  if (!asset || release?.draft !== false || release?.prerelease !== false) return null
  const found = Array.isArray(release.assets) && release.assets.find(item => item?.name === asset.name && item.state === 'uploaded')
  if (!found || !Number.isSafeInteger(found.id) || found.id <= 0) return null
  const pinned = pinnedAsset(entry, release.tag_name)
  return pinned ? { ...pinned, tag: release.tag_name, assetId: found.id } : null
}

/** Bound bytes before parsing both the GitHub response and the tag manifest. */
export async function readReleaseJson(response) {
  if (!response.ok) throw Error(`HTTP ${response.status}`)
  const chunks = []; let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > 1024 * 1024) throw Error('Release metadata exceeds 1 MiB')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

/** The mutable URL is never a freshness key. Resolve it on every scheduled or
 * targeted probe. Preserve the last complete receipt on transient failures,
 * but invalidate it if GitHub confirms the asset is gone or a different
 * release is selected and its manifest cannot be verified. */
export async function probeLatestManifest(entry, previous, { request = fetch, token, now = () => new Date().toISOString() } = {}) {
  const asset = latestReleaseAsset(entry)
  if (!asset) return { manifest: null, status: 'unavailable' }
  const old = releaseMetadataFor(entry, { manifest: previous }).releaseManifest
  let resolved
  try {
    const response = await request(`https://api.github.com/repos/${asset.repo}/releases/latest`, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'awesome-dsh-plugin-releases-probe', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      redirect: 'error', signal: AbortSignal.timeout(15000),
    })
    if (response.status === 404 || response.status === 410) return { manifest: null, status: 'unavailable' }
    resolved = resolveLatestRelease(entry, await readReleaseJson(response))
  } catch { return { manifest: old ?? null, status: 'failed' } }
  if (!resolved) return { manifest: null, status: 'unavailable' }
  try {
    // Never forward the API token to the raw host.
    const response = await request(resolved.url, { redirect: 'error', signal: AbortSignal.timeout(15000) })
    const facts = releaseManifestFacts(await readReleaseJson(response))
    if (!semver.valid(facts.version) || semver.prerelease(facts.version)) throw Error('Not a stable package version')
    const taggedVersion = semver.valid(resolved.tag)
    if (taggedVersion && !semver.eq(taggedVersion, facts.version)) throw Error('Tag/package version mismatch')
    return { manifest: { ...facts, tarball: entry.tarball, resolvedTarball: resolved.tarball, tag: resolved.tag,
      assetId: resolved.assetId, checkedAt: now() }, status: 'read' }
  } catch {
    return { manifest: old?.resolvedTarball === resolved.tarball && old?.assetId === resolved.assetId ? old : null, status: 'failed' }
  }
}

/** Resolve the manifest at the declared install tag, never an unrelated latest release. */
export function releaseManifestUrl(entry) {
  const source = /^https:\/\/github\.com\/([^/]+\/[^/]+)(?:\/tree\/[^/]+\/(.+?))?\/?$/.exec(entry.url)
  const asset = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/releases\/download\/([^/]+)\/[^/?#]+\.(?:tgz|tar\.gz)$/.exec(entry.tarball ?? '')
  if (!source || !asset || source[1].toLowerCase() !== asset[1].toLowerCase()) return null
  let ref, subpath
  try { ref = decodeURIComponent(asset[2]); subpath = (source[2] ?? '').split('/').filter(Boolean).map(decodeURIComponent) }
  catch { return null }
  if (!ref || ref.length > 256 || [...ref.split('/'), ...subpath].some(part => !part || part === '.' || part === '..' || part.includes('\\'))) return null
  return `https://raw.githubusercontent.com/${source[1]}/${encodeURIComponent(ref)}/${[...subpath, 'package.json'].map(encodeURIComponent).join('/')}`
}

const record = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {}
const text = value => typeof value === 'string' && value.trim() && value.trim().length <= 256 ? value.trim() : null
export function releaseManifestFacts(value) {
  const manifest = record(value), peers = record(manifest.peerDependencies)
  if (typeof manifest.name !== 'string' || !text(manifest.version) || !record(manifest.dsh).bundle) throw Error('Not an installable DSH package manifest')
  return { version: text(manifest.version),
    enginesDsh: text(record(manifest.engines).dsh) ?? text(record(record(manifest.dsh).engines).dsh),
    peerDependencies: Object.fromEntries(Object.entries(peers).filter(([key, value]) => key.startsWith('@deepseek-ai/') && text(value)).map(([key, value]) => [key, text(value)])),
  }
}

/** A cached manifest is only evidence about the exact selected install URL. */
export function releaseMetadataFor(entry, stored) {
  const result = {}
  const stats = stored?.statistics
  if (Number.isSafeInteger(stats?.downloads) && stats.downloads >= 0 && typeof stats.checkedAt === 'string') {
    result.githubReleaseDownloads = stats.downloads
    result.githubReleaseDownloadsCheckedAt = stats.checkedAt
  }
  const manifest = stored?.manifest
  if (entry.tarball && manifest?.tarball === entry.tarball) {
    const pinned = pinnedAsset(entry, manifest?.tag)
    const validLatest = pinned && manifest.resolvedTarball === pinned.tarball &&
      Number.isSafeInteger(manifest.assetId) && manifest.assetId > 0 &&
      typeof manifest.version === 'string' && semver.valid(manifest.version) && !semver.prerelease(manifest.version) &&
      (!semver.valid(manifest.tag) || semver.eq(manifest.tag, manifest.version)) &&
      Number.isFinite(Date.parse(manifest.checkedAt))
    if (releaseManifestUrl(entry) || validLatest) result.releaseManifest = manifest
  }
  return result
}
