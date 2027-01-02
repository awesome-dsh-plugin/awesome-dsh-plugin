# Opt-in Release metadata: maintainer integration

PR #25894 separates source choice from version evidence. For a selected
`preferTarball: true` entry the old npm mapping stays factual, but is not the
effective catalog source. The Release probe resolves the same repository's
latest non-draft, non-prerelease release and verifies the named uploaded asset.
It reads the DSH package manifest at the resolved tag rather than treating
the floating URL as a cache key. Unknown versions stay null; transient errors
retain only the previous verified observation and its timestamp. A confirmed
different release cannot inherit the older release's version.

Run the scoped probe after npm metadata has been refreshed:

```sh
node scripts/probe-releases.mjs --prefer-tarball-only
# Or target only the exact listed root:
PROBE_TARGET_REPO=TNJ2026/dsh-plugin-vc node scripts/probe-releases.mjs --prefer-tarball-only
node --test scripts/release-manifest.test.mjs scripts/targeted-probes.test.mjs
```

The scope intentionally excludes ordinary tarball-only entries and normal npm
entries from any new automatic probing; broader rollout belongs to #17629.
A targeted run preserves unrelated rows. Nothing here publishes a package.

The main PR deliberately leaves `.github/` untouched because the repository
config guard rejects contributor workflow edits. Maintainers can apply the
separate workflow integration after reviewing the implementation:

- Restore `data/releases.json` using a **separate** rolling cache with key
  `releases-v1-${{ github.run_id }}` and prefix `releases-v1-`.
  Do not add the path to the existing shared probe-data cache.
- Invoke the scoped probe after npm/README in exact-target mode, and after
  ordinary probes only for scheduled/full manual runs (not deploy-only
  pushes or skip-probes runs). Pass existing `PROBE_TARGET_REPO` and
  `GITHUB_TOKEN` environment variables.
- Set a release-probed step output only for runs that executed the scoped
  probe. Save the separate Release cache only on those runs, before deployment;
  never let a deploy-only run re-save its restored cache.
- Run the manifest regressions alongside existing targeted-probe CI tests.

After merging the implementation **and** workflow wiring, the first nightly
or authorized targeted refresh populates the versions. A deploy-only build
before the first successful probe can correctly show an unknown version;
it must not fall back to the retired npm version. The native npm-only index
still omits opted-out entries. Verify Pages and the published catalog archive
separately before claiming production migration.
