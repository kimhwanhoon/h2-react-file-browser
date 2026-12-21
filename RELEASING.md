# Release checklist

## Prepare a candidate

1. Keep the root, playground, core, locales and React versions in sync. Use semantic versioning. Record the version and migration instructions in [CHANGELOG.md](CHANGELOG.md). Update the local archive name in the README.
2. Use Node from .nvmrc, then run `npm ci`. Run `npx playwright install chromium firefox webkit` and `npm run release:check`.
3. Review the browser output, manual screen reader review in [README.md](README.md#screen-reader-review), the package contents and the size report. The verification workflow runs on main, pull requests and manual dispatch, and supplies the checked archive to the npm release workflow.
4. Use only the single archive named in `dist/packages/SHA256SUMS`. In that directory run `shasum -a 256 -c SHA256SUMS`. The workspace manifests are intentionally private.
5. Record the owner decision in the release milestone and resolve earlier milestone items.

## Publish from GitHub Actions

Open [Publish to npm](https://github.com/kimhwanhoon/h2-react-file-browser/actions/workflows/publish-npm.yml) and run it on `main`. Enter the stable version from the package manifest and select **Publish to npm after verification**. The workflow runs the release checks and publishes their exact tarball to npm `latest` with Trusted Publishing. The checked artifacts are available on the workflow run.

The npm package trusts `kimhwanhoon/h2-react-file-browser`, workflow file `publish-npm.yml`, and the `npm-release` environment with direct publishing allowed. The environment permits the `main` branch. To check the connection, run the workflow with the current version and leave the publish option unchecked. The workflow verifies the archive and exchanges its GitHub OIDC identity with npm without publishing a version. See the [npm Trusted Publishing documentation](https://docs.npmjs.com/trusted-publishers/).

In an empty directory install the released UI version by name alongside React 19, React DOM and TypeScript. Compile the [minimal example](packages/react/README.md), bundle the stylesheet, render the manager and check the dependency tree for a single React runtime. Verify registry links, SHA-512 integrity and dist-tags. Tag the exact verified commit with v followed by the version and attach the changelog and checksums to the GitHub release. Record the tag, npm links, commit and results in the release milestone.

## Recovery

Stop on a partial failure. Check which versions and digests reached the registry. Never replace or republish an existing version. Retry only after verifying that the version is absent. For a regression, move latest back to the last known good version where one exists, deprecate affected versions with a clear upgrade message and prepare a new patch release. For the first release there may be no earlier stable version. Document the issue, deprecate the affected version and verify a fix before publishing again. A visibility reversal cannot recall downloaded copies.
