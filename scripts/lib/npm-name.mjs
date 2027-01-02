/** Resolve listings whose published npm identity differs from the manifest name. */
const classicListing = 'tests4gptplay/dsh-dots'
// The Feishu channel is published under a scope because the unscoped name is taken,
// but its source manifest keeps the unscoped name so the local link directory matches.
const feishuListing = 'trytofindheart/dsh-feishu-mcp'

export function publishedNpmName(entryPath, declaredName) {
  // The classic market row points at the repo root, which now hosts Dot MCP on main.
  // Its published distribution remains @tests4gptplay/dsh-dots@1.0.12.
  if (entryPath.toLowerCase() === classicListing && (declaredName === 'dsh-dots' || declaredName === 'dsh-dot-mcp')) {
    return '@tests4gptplay/dsh-dots'
  }
  // The Feishu channel keeps the unscoped name in package.json for local DSH loading,
  // while its actual npm distribution is the scoped @zuiyunlu/dsh-feishu-mcp.
  if (entryPath.toLowerCase() === feishuListing && declaredName === 'dsh-feishu-mcp') {
    return '@zuiyunlu/dsh-feishu-mcp'
  }
  // The new subpackage URL resolves to dsh-dot-mcp@1.0.0 via its own manifest.
  return declaredName
}
