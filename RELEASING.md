# Release checklist

## Prepare a candidate

1. Keep the root, playground, core, locales and React versions in sync. Use semantic versioning. Record the version and migration instructions in [CHANGELOG.md](CHANGELOG.md). Update the local archive name in the README.
2. Use Node from .nvmrc, enable Corepack and run `pnpm install --frozen-lockfile`. Run `pnpm exec playwright install chromium firefox webkit` and `pnpm release:check`.
3. Review the browser output, manual screen reader review in [README.md](README.md#screen-reader-review), the package contents and the size report. The verification workflow runs on main, pull requests and manual dispatch. Every check must pass for that commit before its artifacts can be used. No job has registry credentials or publishes a package.
4. Use only the single archive named in `dist/packages/SHA256SUMS`. In that directory run `shasum -a 256 -c SHA256SUMS`. Ignore stale files from other versions. The workspace manifests are intentionally private.
5. Check the owner decision in the release issue ([#33](https://github.com/kimhwanhoon/h2-react-file-browser/issues/33) for 1.1.0), resolve earlier milestone items, and verify repository history, MIT ownership, third-party notices and demo asset rights. After approval, make the repository public and check anonymous access to the repository, LICENSE, docs and examples.

## Publish from the verified archive

Use `npm whoami --registry=https://registry.npmjs.org` to confirm the publishing identity. Check the availability of the unscoped name `h2-react-file-browser`, ownership of any existing release, the proposed version and the dist-tag.

Once approved, publish exactly the archive listed in SHA256SUMS. For 1.1.0 run `npm publish ./h2-react-file-browser-1.1.0.tgz --access public --tag latest --ignore-scripts --registry=https://registry.npmjs.org/` from dist/packages. Core and locales are internal modules in the same archive. Check registry integrity against the matching local SHA-512 digest. Use the registry prompt for authentication. Keep credentials out of the repository and logs.

In an empty directory install the released UI version by name alongside React 19, React DOM and TypeScript. Compile the [minimal example](packages/react/README.md), bundle the stylesheet, render the manager and check the dependency tree for a single React runtime. Verify registry links and dist-tags. Tag the exact verified commit with v followed by the version and attach the changelog and checksums to the GitHub release. Record the tag, npm links, commit and results in the release issue.

## Recovery

Stop on a partial failure. Check which versions and digests reached the registry. Never replace or republish an existing version. Retry only after verifying that the version is absent. For a regression, move latest back to the last known good version where one exists, deprecate affected versions with a clear upgrade message and prepare a new patch release. For the first release there may be no earlier stable version. Document the issue, deprecate the affected version and verify a fix before publishing again. A visibility reversal cannot recall downloaded copies.
