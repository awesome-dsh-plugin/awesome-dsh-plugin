/** Match catalog entries whose published npm names differ from their source manifests. */
const classicListing = 'tests4gptplay/dsh-dots'

export function publishedNpmName(entryPath, declaredName) {
  const path = entryPath.toLowerCase()
  if (path === 'ljl454/dsh-computer-use' && declaredName === '@local/dsh-computer-use') {
    return 'dsh-computer-use-ljl454'
  }
  // The classic market row points at the repo root, which now hosts Dot MCP on main.
  // Its published distribution remains @tests4gptplay/dsh-dots@1.0.12.
  if (path === classicListing && (declaredName === 'dsh-dots' || declaredName === 'dsh-dot-mcp')) {
    return '@tests4gptplay/dsh-dots'
  }
  // The new subpackage URL resolves to dsh-dot-mcp@1.0.0 via its own manifest.
  return declaredName
}
