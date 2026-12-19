// Migration hints are reviewed catalog data, not npm install targets.
const PACKAGE_NAME = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/
export function migrationProblems(names) {
  if (names === undefined) return []
  if (!Array.isArray(names) || names.length === 0 || names.length > 8)
    return ['previousNpm must be an array of 1 to 8 old npm package names']
  if (names.some(name => typeof name !== 'string' || name.length > 214 || !PACKAGE_NAME.test(name)))
    return ['previousNpm must contain plain lowercase npm package names']
  if (new Set(names).size !== names.length) return ['previousNpm must not repeat a package name']
  return []
}

export function migrationFields(names, currentNpm) {
  // Do not offer a migration before the destination was resolved by the
  // existing repository-ownership npm probe.
  if (!currentNpm || names === undefined || migrationProblems(names).length) return {}
  const previousNpm = names.filter(name => name !== currentNpm)
  return previousNpm.length ? { previousNpm } : {}
}
