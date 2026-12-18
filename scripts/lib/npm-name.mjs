/** Resolve published npm identities when a listing intentionally uses a different source name. */
const classicListing = 'tests4gptplay/dsh-dots'
const dairyListing = 'shanzhubibi/dairy-dsh-theme'

export function publishedNpmName(entryPath, declaredName) {
  // The classic market row points at the repo root, which now hosts Dot MCP on main.
  // Its published distribution remains @tests4gptplay/dsh-dots@1.0.12.
  if (entryPath.toLowerCase() === classicListing && (declaredName === 'dsh-dots' || declaredName === 'dsh-dot-mcp')) {
    return '@tests4gptplay/dsh-dots'
  }
  // Dairy keeps its local bundle identity for the GitHub release and ships a separate npm package.
  if (entryPath.toLowerCase() === dairyListing && declaredName === '@local/dairy-dsh-theme') {
    return 'dairy-dsh-theme'
  }
  // The new subpackage URL resolves to dsh-dot-mcp@1.0.0 via its own manifest.
  return declaredName
}
