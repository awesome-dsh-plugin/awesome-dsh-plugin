/** Resolve catalog entries whose published npm package differs from the source manifest. */
const classicListing = 'tests4gptplay/dsh-dots'

export function publishedNpmName(entryPath, declaredName) {
  // The classic market row points at the repo root, which now hosts Dot MCP on main.
  // Its published distribution remains @tests4gptplay/dsh-dots@1.0.12.
  if (entryPath.toLowerCase() === classicListing && (declaredName === 'dsh-dots' || declaredName === 'dsh-dot-mcp')) {
    return '@tests4gptplay/dsh-dots'
  }
  // dsh-follow's npm build keeps the older source identifier for Git installs.
  if (entryPath.toLowerCase() === 'zaki-zeyi/dsh-follow' && declaredName === 'dsh-industry-research') {
    return 'dsh-follow'
  }
  // The Dot MCP subpackage and other entries use their own source manifests.
  return declaredName
}
