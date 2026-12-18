# Working on H2 React File Browser

## Start here

- Use [ROADMAP.md](ROADMAP.md) to find the relevant GitHub issue and milestone. Read its acceptance criteria and [ARCHITECTURE.md](ARCHITECTURE.md) before changing an interface.
- Use Node 22.18.0 and pnpm 10.29.1 at the workspace root. Install with `pnpm install --frozen-lockfile`. Start the playground with `pnpm dev`.
- Check the current branch and working tree. Keep edits scoped to the issue and preserve unrelated work.

## Implementation

- Keep H2 React File Browser usable as a standalone React UI library. Use props and callbacks for host integration. Keep examples offline. Leave authentication, storage adapters, uploads to services and filesystem synchronization to the host application.
- Keep strict TypeScript and named exports. Reuse the public workspace entry points across package boundaries.
- Keep file operations deterministic in `packages/core`. Put browser effects in `packages/react` and example data and persistence preferences in `apps/playground`.
- Preserve stable entry IDs, scoped search, collision handling and undo. Add a focused regression test for behavior changes.
- English is the default. Add UI text and accessible labels in both built-in catalogs. Use named placeholders and locale-aware formatting. Keep user file names independent of translations.
- Scope styles to the H2 React File Browser root. Check a host with adjacent controls before changing global listeners or layout rules.
- Keep generated HTML, credentials, local caches and dependency folders out of commits.

## Verification and tracking

- Run `pnpm check` and `git diff --check`. For UI changes, exercise the [browser checklist](README.md#browser-checks) and record actual results.
- Link the relevant issue in the commit or pull request. Record blockers on the issue and close it after its acceptance checks pass on main.
- Update the architecture guide when the public contract changes. Use GitHub for live state and keep roadmap links aligned with scope.
- Release visibility and package publication are owner decisions tracked in the release milestone.
