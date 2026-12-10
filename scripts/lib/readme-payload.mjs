// Build the public /readmes.json payload from the probed data/readmes.json.
//
// Kept as a pure function so the locale-key contract is unit-testable: each
// entry under `readmes` contains ONLY locale keys (en/zh). README fetch times
// go in their own top-level `fetchedAt` map, so a consumer that walks
// Object.keys(readmes[url]) as locales never mistakes a metadata field for a
// language (#19425 proposal B, maintainer review of #19501).
export function buildReadmesPayload({ readmes, ordered, locales, origin, updated }) {
  const listed = new Set(ordered.map((e) => e.url))
  const localeCodes = locales.map((l) => l.code)
  const payload = {
    name: 'awesome-dsh-plugin',
    url: origin,
    updated,
    count: 0,
    // locale code -> the README language it is served for, so a consumer can
    // reproduce the fallback the site itself does (and mark the mismatch).
    locales: localeCodes,
    // Top-level fetch-time map keyed by entry URL, NOT inside each entry object.
    fetchedAt: {},
    readmes: {},
  }
  for (const [url, entry] of Object.entries(readmes)) {
    if (!listed.has(url)) continue
    const langs = {}
    for (const code of localeCodes) if (entry[code]) langs[code] = entry[code]
    if (!Object.keys(langs).length) continue
    // Null only for a legacy row that predates the field; the key is present so
    // a consumer can distinguish "known absent" from "no row".
    payload.fetchedAt[url] = entry.fetchedAt ?? null
    payload.readmes[url] = langs
    payload.count++
  }
  return payload
}