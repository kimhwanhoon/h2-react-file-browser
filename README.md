# Folio

Folio is an English-first React UI library for browsing, previewing and organizing files. Korean is included. The playground runs offline. The [MIT license](LICENSE) covers Folio. Source workspaces stay private to prevent accidental publication. Only the compiled archives are intended for distribution.

Pass entries through `initialFiles` and observe edits with `onFilesChange`. The component manages edits in memory. Selecting files for import creates browser object URLs. Folio does not send files to a storage service. If you supply a remote URL, the browser may request it to display a thumbnail, preview or download. Use local sources for fully offline use.

[Roadmap](ROADMAP.md) · [Architecture and API](ARCHITECTURE.md) · [Working agreements](AGENTS.md) · [Issues](https://github.com/kimhwanhoon/folio-react/issues) · [Milestones](https://github.com/kimhwanhoon/folio-react/milestones?state=all)

## Install in another React 19 app

Run `pnpm check:packages` in this repository. Copy all three local release archives from `dist/packages` to a `vendor` folder in the host. Until the packages are on npm, merge these fields into the host package.json and run `pnpm install`.

```json
{
  "dependencies": {
    "@folio/react": "file:vendor/folio-react-1.0.0.tgz"
  },
  "pnpm": {
    "overrides": {
      "@folio/core": "file:vendor/folio-core-1.0.0.tgz",
      "@folio/locales": "file:vendor/folio-locales-1.0.0.tgz"
    }
  }
}
```

Use an ESM-aware bundler and import the component and CSS as in [the package example](packages/react/README.md). React 19 is a peer dependency. The host supplies React DOM.

## Run locally

Use Node 22.18.0 and pnpm 10.29.1. From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the playground](http://127.0.0.1:4173) or [compare the two React examples](http://127.0.0.1:4173/examples). Refresh after editing source files to rebuild the page. Stop the local server with Ctrl+C.

| Command | Result |
| --- | --- |
| `pnpm check-types` | Check all packages and the playground in strict TypeScript mode. |
| `pnpm test` | Run Node tests for core operations and translations. |
| `pnpm build` | Open `Folio.html` or `dist/Folio-Examples.html` directly in a browser after the build. Both are self-contained. |
| `pnpm check` | Run the three checks above in order. |

## Compare the examples

[Standalone and Controlled](apps/playground/examplePanels.tsx) start with the same sample files. The first uses `initialFiles` and internal history. The second uses `files`, `onFileAction` and the [custom actions](apps/playground/exampleActions.ts). Neither requires a service or credentials.

1. Rename a file on the left. Confirm that the right side still shows the original name.
2. On the right, turn off **Apply edits** and create a folder. The event log shows the declined proposal. Turn the switch on and repeat to accept it.
3. Select two files and use **Inspect selection** to see their IDs. Try **Loading**, **Error** and **Try again**.
4. Switch to Korean. Both panels keep their independent file lists. **Reset both** restores the sample.

Choose **Configure** to try [the feature switches](apps/playground/FeatureLab.tsx). Disable Trash, select an item and press Delete. Choose Read only and preview it. Disabled suspends all manager interactions. Switching collections changes `datasetKey` and resets selection and history. Enforce access in the host before passing files to the component.

## Storybook and contributions

Run `pnpm storybook` and open [Storybook](http://localhost:6006). The [six stories](apps/playground/FileManager.stories.tsx) cover the default library, read-only view, Korean list, dark columns, host-owned data and live configuration. All file data is local. Build with `pnpm build-storybook` and serve `dist/storybook` over local HTTP.

To contribute, pick an issue, branch from main and follow [the working agreements](AGENTS.md). Keep new interface strings in both catalogs, include focused regression coverage and update [the API guide](ARCHITECTURE.md) for prop changes. Run `pnpm check`, `pnpm build-storybook`, `pnpm check:packages` and `git diff --check`. With Playwright installed, run `node scripts/examples.mjs` to mount each built story and exercise the configuration panel. Include the issue link, test results and relevant screenshots in the pull request.

### Screen reader review

In **Configure**, check that each switch announces its name, role and state. Use Space to turn off Trash and check the sidebar and item menu. In Korean, turn off Tags and verify both switches announce the off state. Check that the collection and access selectors announce their selected values. In read-only mode open a file, change the preview and return to the same button. Repeat with VoiceOver in Safari or NVDA in Firefox and record versions and findings in the issue.

The virtual reader initially announced checked for two switches that were off. Explicit switch state corrected both transcripts. The automated test reads the configuration panel with Guidepup and checks browser roles. It cannot verify spoken output on a physical device.

## Embed in a workspace app

Use a React 19 host with a TypeScript-aware bundler. Add `"@folio/react": "workspace:*"` to its dependencies and run `pnpm install` at the root.

```tsx
import { FileManager, type Entry } from "@folio/react";
import "@folio/react/style.css";

export function Library({ files }: { files: Entry[] }) {
  return <FileManager initialFiles={files} defaultView="list" />;
}
```

See the [component contract](ARCHITECTURE.md#host-integration) for events, data shape, theme tokens and controlled language selection. The example uses in-memory entries. Reloading resets edits and uploads. The user's explicit language choice persists when local storage is available.

## Add a language

1. Copy [en.json](packages/locales/messages/en.json) to a BCP 47 filename such as `packages/locales/messages/fr.json`. Set `languageName` to the native name.
2. Translate the values, preserving placeholders. Omit unfinished keys to fall back to English. A plural message needs an `other` form and can include `one`, `few` or other locale categories.
3. Run `pnpm check`. The playground discovers added JSON files at build time. An embedded host can provide the same JSON via `translations={{ fr }}`.

```json
{
  "languageName": "Français",
  "fileCount": { "one": "{count} fichier", "other": "{count} fichiers" },
  "renameItem": "Renommer {name}"
}
```

## Controlled entries

Use `files` for current React state or `initialFiles` to seed a standalone manager. In controlled mode the host owns undo and redo. An ignored proposal leaves the current files unchanged.

```tsx
import { useState } from "react";
import { FileManager, type Entry } from "@folio/react";

export function ControlledLibrary({ seed }: { seed: Entry[] }) {
  const [files, setFiles] = useState<readonly Entry[]>(seed);
  return <FileManager files={files} onFilesChange={setFiles} />;
}
```

### File action events

Use `onFileAction` when you need the intent and result together. In a controlled host, choose which proposals to accept. Leave `onFilesChange` unset if this handler decides whether to apply an edit.

```tsx
function handleAction(action: FileAction) {
  if (action.type === "trash" && action.ids.length > 1) return;
  if (action.type === "import") console.log(action.files.map(file => file.name));
  setFiles(action.nextFiles);
}
```

Import the `FileAction` type from `@folio/react`. Every event includes the next snapshot and affected IDs, including changed descendants and IDs removed during undo. The type distinguishes create, rename, copy, move, trash, restore, favorite, tag, import, undo and redo. Copy includes a source-to-copy ID map named `copies`. Import provides the original browser files in the same order as the new IDs. File bytes stay in the browser.

### Extend the toolbar and item menu

See [exampleActions](apps/playground/exampleActions.ts) for a shared action with English and Korean labels. Pass the result as `<FileManager initialFiles={files} {...exampleActions(ids => console.log(ids))} />`. Each factory receives `{ ids, entries, language, place }` and returns buttons with a stable `id`, a text `label`, optional `icon` and `disabled`, and an `onSelect(context)` callback. Use `hidden` to omit named built-ins on that surface. Keyboard shortcuts and other surfaces remain available.

### File progress

Try **Simulate progress** in the controlled example. It uses local React state for ten files. Two fail and one is in progress. Retry failed emits only the failed IDs. Cancel sends only the chosen active ID. The example marks retries complete immediately.

Pass `fileProgress` as a list of `FileProgress` objects. For example, `[{ id: "a", status: "active", percent: 56 }, { id: "b", status: "failed" }]`. Leave out percent for indeterminate progress. Other states are `complete` and `cancelled`. Provide `onCancelFiles(ids)` and `onRetryFiles(ids)` to display those controls. Update or remove the records in your host. Progress never starts a transfer or allocates preview URLs.

### Host-driven status

```tsx
<FileManager
  files={files}
  status={status}
  statusContent={{
    empty: ({ language }) => language === "ko" ? "첫 파일을 추가하세요" : "Add your first file",
    loading: <span>Preparing the list…</span>,
    error: <span>Couldn’t display this folder.</span>,
  }}
  onRetry={handleRetry}
/>
```

Set `status` to `"ready"`, `"loading"` or `"error"`. Slots accept React nodes or functions of `{ language, place, query }`. Omitted content uses localized defaults. Empty lists keep navigation available. Loading and error states remove pending menus and disable manager shortcuts and drops. Retry appears on error when supplied. The host chooses the next state.

### Choose supported features

```tsx
<FileManager initialFiles={files} features={{ favorites: true, tags: false, colors: false, trash: false }} />
```

All four switches default to true. `favorites` controls star badges, actions and the favorites filter. `tags` controls tag labels, filters and editing. `colors` controls folder colors, tag dots and image palette sampling. Tags still work without dots. `trash` controls Trash, restore and Delete. Turning it off leaves deleted entries hidden and never permanently deletes data.

Changes apply to this instance only. Disabling an active filter returns to All files. Matching undo and redo steps pause until the feature is enabled again. Existing metadata stays intact. The switches compose with `readOnly` and `disabled`. Host callbacks, custom controls and renderers remain the host's responsibility.

### Isolate datasets

Set `readOnly` to allow browsing without file mutations. Set `disabled` to suspend interaction completely. These are UI settings. Enforce data access permissions in the host before supplying entries or URLs. A custom renderer is host code and must follow the same policy.

Pass a stable `datasetKey` when switching between independent datasets. A new key resets navigation, selection, clipboard, dialogs, file progress UI, history and temporary URLs. Replace host-owned props, including progress, at the same time. Keep the key unchanged when updating a single collection. With several managers on a page, keyboard shortcuts apply only inside the focused instance.

## Appearance

Use the sliders icon in the header or search for Appearance in the command palette. Choose System, Light or Dark. Enable Reduce motion to disable transitions and thumbnail zoom. Device-level motion reduction takes precedence.

```tsx
<FileManager
  initialFiles={files}
  defaultAppearance={{ theme: "system", reduceMotion: false }}
  fileIcon={(item) => item.name.endsWith(".zip") ? <span>ZIP</span> : null}
  onAppearanceChange={(next) => console.log(next.theme)}
/>
```

## Custom previews

Supply a renderer for any supported type. This example replaces the built-in video player in both preview surfaces.

```tsx
import type { PreviewProps } from "@folio/react";

function Movie({ item, onError }: PreviewProps) {
  return <video controls playsInline src={item.url} onError={onError} />;
}

<FileManager initialFiles={files} renderers={{ video: Movie }} />
```

See the [preview limits and browser requirements](ARCHITECTURE.md#data-and-commands).

## Editing files

Open a folder from the sidebar or breadcrumb path. Use Alt+Left and Alt+Right for navigation history. Copy or cut with Ctrl/⌘+C or Ctrl/⌘+X, then paste with Ctrl/⌘+V inside a destination. The clipboard belongs to this manager instance. Copies include nested folders and use numbered names when there is a conflict.

In standalone mode, use Ctrl/⌘+Z to undo and Ctrl/⌘+Shift+Z or Ctrl+Y to redo. The header buttons work on touch screens. Each successful batch counts as one of up to 50 steps. A new edit clears redo. Reloading clears history.

Press Space on a focused item for Quick Look. Arrow keys step through items. Escape closes the overlay. Ctrl/⌘+K opens the command palette. Type part of a command and use arrows and Enter to run it. Press / outside text fields for file search.

## Large file collections

Above 200 files, grid and list views mount a window of rows plus five rows of overscan in each direction. The organizer shares the list implementation. Folder cards and column panes still render their full contents. Use Home, End and arrow keys on a mounted file button to cross window boundaries. Thumbnails load lazily. Selection and sorting still operate on the full array.

To reproduce the measurement, install the browser binaries with `pnpm exec playwright install chromium firefox webkit`. Playwright 1.63.0 is a development dependency. Run `node scripts/benchmark.mjs --verify` from the workspace root. To measure the baseline use the same scripts with the source at `9401262` and omit `--verify`.

| Headless Chromium 153, 10,000 text files, 1280 × 800 | Before | Windowed |
| --- | ---: | ---: |
| Initial render, median of three runs | 1,057 ms | 37 ms |
| Mounted file rows at the end | 10,000 | 16 |
| Scroll step, median | 33 ms | 33 ms |
| Scroll step, median of per-run p95 values | 34 ms | 34 ms |

Timing starts immediately before rendering and ends two animation frames after the first row mounts. Each of 30 evenly spaced scroll jumps also waits two frames, which limits timing resolution. This test shows lower initial rendering cost and DOM size. It does not measure continuous-scroll frame rate.

## Browser checks

- In Column view, select a file and follow Photo archive → Fieldwork → Iceland. Use the arrow keys to move between columns. Drag a divider or focus it and use arrows, Home or End. Return to the grid and adjust thumbnail size.
- Open the desktop and 390px mobile layouts. Search for Casa, clear the query, switch to list view and sort by name.
- Select a file, open a preview, navigate by arrow keys or swipe, and return. Confirm the selection and scroll position.
- Sort and filter, select a range with Shift-click, then switch to list view. Use Space on a checkbox or Ctrl+Space on a row to toggle selection, then Shift+Space to extend it. Open actions with Shift+F10 or right-click. Drag from a gap to select a rectangle. Ctrl or ⌘ adds to the selection.
- Select two files, open Organize and move them into Campaigns. Undo the move and verify the source and destination counts.
- Switch to Korean, rename an item, send it to Trash and restore it. Undo all three changes, redo them and check the file name and parent. Undo once, make another edit and check that redo is disabled. Reload and verify the language persists while the dataset resets.
- Try PDF, audio, video and source previews. Step away during playback and confirm it stops. Check download recovery for invalid, oversized and unsupported files.
- Import the same local image twice. Verify distinct names and working previews. Open the built HTML offline.
- Embed the component with custom entries and theme tokens. With a file row focused, press Ctrl+Space, Delete and Ctrl/⌘+Z. Verify the file returns and the host receives one callback per change. Focus an adjacent host control and check that Ctrl/⌘+Z leaves the file manager alone.

### Phase 3 appearance checks

In Chrome, Tab from search to the command button in Library, Lightbox and Organize. Check for a visible focus outline. Use the keyboard to select a theme, close the dialog and verify focus returns. Change the device theme and motion preference while System is active. Reload to check the saved choice.

The built-in palettes were checked in Chrome with reduced motion enabled. Each view displayed a 2px focus ring and zero transition duration on the command button. These are the minimum foreground/background ratios from 30 sampled text pairs across both themes. They cover titles, secondary text, actions, selected navigation and summaries. They are a sample of the built-in UI.

| View | Light | Dark |
| --- | --- | --- |
| Library | 5.78:1 | 6.44:1 |
| Lightbox | 6.07:1 | 8.89:1 |
| Organize | 5.69:1 | 7.24:1 |

### Phase 5 browser audit

Run `pnpm check` first. With the Playwright setup described under Large file collections, run `node scripts/accessibility.mjs`, `node scripts/isolation.mjs` and `node scripts/progress.mjs`. The latter two use Chromium.

Chromium 153, Firefox 155 and WebKit 26.6 passed keyboard search, Quick Look, preview navigation and focus return, rename and undo, range selection, command-driven view switching and a batch move with undo. The same engines passed touch emulation at 390 × 844 for preview, navigation, selection, Korean labels and list view. No HTTP requests were observed.

WebKit lost focus when Quick Look attempted to focus its contents before opening the dialog. Focus now moves after opening. Full preview restores the original file button, including after scrolling a virtual list. Selection counts and preview names have live regions. The list exposes partial selection and the sidebar marks the active location.

The test checks accessible names, roles and states in all three engines and inspects checked state and live announcements in Chromium’s accessibility tree. Physical devices and spoken output with VoiceOver or NVDA still need manual review. These checks cover specific journeys and do not certify WCAG conformance.

## Packed consumer and bundle sizes

Run `pnpm check:packages` after the frozen workspace install has populated the local pnpm store. This stages ESM files and declarations, packs three release tarballs in `dist/packages`, and installs those archives in a temporary app outside the workspace with `pnpm install --offline --ignore-scripts`. Local overrides resolve both internal dependencies. On a clean CI runner, pnpm may fetch missing third-party metadata and dependencies with `--prefer-offline`. The command leaves the source package manifests unchanged and never publishes.

The app checks valid and invalid props with TypeScript 5.9.3 in strict bundler mode. It resolves a single React 19.2.8 runtime, renders a read-only manager with React DOM and checks the packed CSS and fonts.

| Entry | Minified bytes | Gzip bytes |
| --- | ---: | ---: |
| `@folio/core` | 5,744 | 2,495 |
| `@folio/locales` | 13,340 | 4,557 |
| `@folio/react` | 95,491 | 32,622 |
| `@folio/react/style.css` | 102,992 | 61,758 |

Each row measures a separate browser bundle using esbuild 0.27.3, ES2022, minification and Node 22.18.0 gzip level 9. React and its JSX runtime are external. The component includes the core functions it uses, both built-in catalogs and the icons it imports, so adding the JS rows would double-count code. The optional stylesheet measurement inlines all four Geist fonts. The demo and sample images are excluded.

## Release checks

Run `pnpm release:check` with the three Playwright browsers installed. It builds and tests the UI, examples and tarballs before an offline npm dry run. See the [release checklist](RELEASING.md) and [changelog](CHANGELOG.md).

## Credits

The interaction model draws on [SVAR React File Manager](https://github.com/svar-widgets/react-filemanager). The playground includes nine generated sample photos for offline examples. Package archives exclude those images. Dependency and font notices are in [notices.txt](notices.txt) and the [Geist license](packages/react/assets/Geist-LICENSE.txt).
