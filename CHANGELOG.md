# Changelog

## 1.0.0

First stable version of `h2-react-file-browser`. Follow [#28](https://github.com/kimhwanhoon/h2-react-file-browser/issues/28) for publication status.

- Embed a compact panel with a custom height and optional native fullscreen controls.
- Browse local entries in grid, list and column views with keyboard selection, windowed rows, image and document previews.
- Organize files with clipboard operations, undo and redo or supply controlled React state and typed actions.
- Configure favorites, tags, colors, trash, read-only mode, appearance, custom commands and upload progress separately.
- Use English or Korean and extend the catalogs. Compare offline examples and explore six Storybook stories.
- Ship ESM, TypeScript declarations and the stylesheet with React 19 as a peer. H2 React File Browser code is MIT licensed.

### Migration from the workspace preview

Install only `h2-react-file-browser`. Replace the previous component and props type with `FileBrowser` and `FileBrowserProps`. Import `h2-react-file-browser/style.css` once. Remove overrides for the previous core and translation packages. Their APIs are available through the `/core` and `/locales` subpaths. Update custom CSS tokens to the `--h2fb-` prefix and root selectors to `.h2fb`. The demo starts fresh with the `h2fb.locale` and `h2fb.appearance` preference keys. All optional features remain enabled by default. Keep IDs stable for a collection. Supply a new datasetKey for an unrelated collection. No server migration is involved.
