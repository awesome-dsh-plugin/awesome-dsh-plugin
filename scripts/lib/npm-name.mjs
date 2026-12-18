/** Resolve the Dots classic listing separately from the MCP subpackage in one GitHub repo. */
const classicListing = 'tests4gptplay/dsh-dots'

export function publishedNpmName(entryPath, declaredName) {
  // The classic market row points at the repo root, which now hosts Dot MCP on main.
  // Its published distribution remains @tests4gptplay/dsh-dots@1.0.12.
  if (entryPath.toLowerCase() === classicListing && (declaredName === 'dsh-dots' || declaredName === 'dsh-dot-mcp')) {
    return '@tests4gptplay/dsh-dots'
  }
  // Keep the still-published legacy listing on its original npm package until
  // the new row's source-migration hints are reviewed and deployed (#22526).
  // The old GitHub URL redirects to SuperKLine, whose main declares superkline.
  // The registry ownership check in probe-npm.mjs still validates the old
  // package against the old listing; this does not accept an unrelated repo.
  if (entryPath.toLowerCase() === 'ftshare-lab/dsh_kline'
      && (declaredName === 'superkline' || declaredName === '@ftshare-lab/dsh-kline')) {
    return '@ftshare-lab/dsh-kline'
  }
  // The new subpackage URL resolves to dsh-dot-mcp@1.0.0 via its own manifest.
  return declaredName
}
