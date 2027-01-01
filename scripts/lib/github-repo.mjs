/**
 * GitHub repository identity helpers for the npm probe.
 *
 * A listed URL can keep naming a repository under its old owner/repo after
 * GitHub renames it: the old address keeps answering with a redirect, while
 * the npm package's current `repository` field names the new one. Comparing
 * the raw strings would reject the package as belonging to someone else.
 */

/** Extract `owner/repo` (lowercase) from a GitHub URL, clone URL or redirect Location. */
export function githubRepoOf(value) {
  const m = /github\.com[/:]([^/?#\s]+)\/([^/?#\s]+?)(?:\.git)?(?=[/?#\s]|$)/i.exec(String(value ?? ''))
  return m === null ? null : `${m[1]}/${m[2]}`.toLowerCase()
}
