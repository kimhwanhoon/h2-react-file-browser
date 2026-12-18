# Changelog

## 1.0.0

First stable release candidate. Check the repository tags for publication status.

- Browse local entries in grid, list and column views with keyboard selection, windowed rows, image and document previews.
- Organize files with clipboard operations, undo and redo or supply controlled React state and typed actions.
- Configure favorites, tags, colors, trash, read-only mode, appearance, custom commands and upload progress separately.
- Use English or Korean and extend the catalogs. Compare offline examples and explore six Storybook stories.
- Ship ESM, TypeScript declarations and the stylesheet with React 19 as a peer. Folio code is MIT licensed.

### Migration from the workspace preview

Use the compiled packages in place of workspace links. Keep the CSS import and use a React 19 host with an ESM bundler. All optional features remain enabled by default. Keep IDs stable for a collection. Supply a new datasetKey for an unrelated collection. No server migration is involved.
