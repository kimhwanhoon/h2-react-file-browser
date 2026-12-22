<img src="packages/react/assets/h2.svg" width="64" alt="H2">

# H2 React File Browser

Browse, preview and organize files in a React 19 app. Bring your own file data and storage. H2 handles navigation, selection and local edits, with English and Korean built in and six optional language packs.

![All files in grid view with four folders, photo thumbnails and a sidebar for favorites, trash and tags](docs/screenshots/library.jpg)

Use the slider above the photos to resize thumbnails, or switch to list or column view. Press `/` to search by name.

[Install](#install-in-another-react-19-app) · [Developer API](#developer-extension-api) · [File workflows](#file-workflows) · [Browsing & motion](#browsing-and-motion) · [Languages & themes](#languages-and-themes) · [Advanced](#advanced-file-management) · [Personalize](#personalize-a-panel) · [Picker](#pick-files-or-folders) · [Host forms](#embed-in-a-host-form) · [Navigation](#control-state-and-navigation) · [Columns](#customize-lists-and-cards) · [Branding](#customize-the-header) · [Sidebar](#customize-the-sidebar) · [Settings](#configure-settings) · [Compact panel](#embed-a-small-panel) · [Korean list](#add-a-language) · [Preview](#custom-previews) · [Organize](#editing-files) · [MIT license](LICENSE)

[Roadmap](ROADMAP.md) · [Architecture and API](ARCHITECTURE.md) · [Working agreements](AGENTS.md) · [Issues](https://github.com/kimhwanhoon/h2-react-file-browser/issues) · [Milestones](https://github.com/kimhwanhoon/h2-react-file-browser/milestones?state=all)

## Official documentation

Read the [installation and API guides](https://kimhwanhoon.github.io/h2-react-file-browser/), configure a panel in the [live playground](https://kimhwanhoon.github.io/h2-react-file-browser/#playground), or copy appearance settings from the [theme builder](https://kimhwanhoon.github.io/h2-react-file-browser/#theme). For an existing installation, see the [v1.9-to-v2 migration guide](https://kimhwanhoon.github.io/h2-react-file-browser/#migration).

Try [host-controlled file operations](https://kimhwanhoon.github.io/h2-react-file-browser/#examples/host-controls) to see read-only actions, confirmed deletion and a theme controlled by the app.

![Official documentation with a searchable navigation bar and an interactive file browser preview](docs/screenshots/documentation.jpg)

## Install in another React 19 app

Install [h2-react-file-browser from npm](https://www.npmjs.com/package/h2-react-file-browser) in a React 19 app.

```sh
npm install h2-react-file-browser
```

The [latest release](https://github.com/kimhwanhoon/h2-react-file-browser/releases/latest) includes the package archive, checksums and two offline demos.

To build the package locally, run `npm ci` and `npm run check:packages` in this repository. Copy `dist/packages/h2-react-file-browser-2.4.0.tgz` to your app and run `npm install ./h2-react-file-browser-2.4.0.tgz`. Use the same imports for either installation.

```tsx
import { FileBrowser } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function Example() {
  return (
    <FileBrowser
      initialFiles={[{ id: "1", name: "Notes.txt", parent: "root", date: 1, body: "Welcome" }]}
      features={{ trash: false }}
    />
  );
}
```

Use a React 19 host with React DOM and an ESM-aware bundler. React is the only peer dependency. The package includes icons, styles, fonts, translations and types. Optional imports from `h2-react-file-browser/core` and `h2-react-file-browser/locales` come from the same package.

Tests in jsdom need stubs for `matchMedia`, `ResizeObserver` and the `HTMLDialogElement` methods `show`, `showModal` and `close`. Tests in happy-dom and in a browser need none.

Pass entries through `initialFiles` and observe edits with `onFilesChange`. The component manages edits in memory. Selecting files for import creates browser object URLs. H2 React File Browser does not send files to a storage service. If you supply a remote URL, the browser may request it to display a thumbnail, preview or download. Use local sources for fully offline use.

## Developer extension API

Open **Developer** in the [offline examples](https://github.com/kimhwanhoon/h2-react-file-browser/releases/download/v2.4.0/H2-Examples.html) to compare a custom view from the headless controller with the standard component extended through slots, icons, CSS and an action plugin.

![A custom headless file list next to the standard file browser with replacement styling and a plugin action](docs/screenshots/developer.jpg)

### Render your own file picker

The stable `/headless` entry exposes a typed state snapshot and actions backed by the shared controller. A host renders and styles its own controls, manages keyboard focus, and presents its own previews or validation messages. Key the host component when switching between independent datasets. Selection and location calls in one event build on each other. Edits are one per render: a second edit in the same tick returns `accepted: false`.

```tsx
import { type Entry } from "h2-react-file-browser";
import { useHeadlessFileBrowser } from "h2-react-file-browser/headless";

export function HeadlessPicker({
  files,
  receive,
}: {
  files: Entry[];
  receive: (items: Entry[]) => void;
}) {
  const { state, actions } = useHeadlessFileBrowser({
    files,
    mode: "picker",
    multiple: true,
    onConfirm: receive,
  });
  return (
    <section aria-label="Custom picker" lang={state.language} dir={state.direction}>
      <input
        aria-label="Search attachments"
        value={state.searchQuery}
        onChange={(event) => actions.search(event.target.value)}
      />
      <button type="button" disabled={!state.canGoBack} onClick={actions.goBack}>Back</button>
      <ul>
        {state.entries.map((file) => (
          <li key={file.id}>
            <button
              type="button"
              aria-pressed={file.folder ? undefined : state.selectedIds.includes(file.id)}
              onClick={() => file.folder ? actions.open(file.id) : actions.toggleSelection(file.id)}
            >
              <bdi>{file.name}</bdi>
            </button>
          </li>
        ))}
      </ul>
      <p role="status">{state.selectedIds.length} selected</p>
      <button type="button" disabled={!state.selectedIds.length} onClick={actions.confirmSelection}>
        Attach selected files
      </button>
    </section>
  );
}
```

The snapshot includes visible entries, selected IDs, folder, search, direction, status and previewed entry. The actions include navigation, selection, search, preview, folder creation, rename, move, copy, trash, restore, tags, favorites, uploads, sorting and undo. Edits return `{ accepted }` with a `message` that says why one was refused. One edit is accepted per tick, so pass several IDs in one call. Controlled changes use the same host callbacks as `FileBrowser`.

### Extend the standard component

```tsx
import {
  FileBrowser,
  type Entry,
  type FileBrowserPlugin,
  type FileBrowserIconProps,
  type FileBrowserSlotProps,
} from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

function StudioToolbar({ defaultContent }: FileBrowserSlotProps) {
  return <div className="studio-toolbar">{defaultContent}</div>;
}

function StudioSearch(props: FileBrowserIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <circle cx="10" cy="10" r="6" />
      <path d="m15 15 5 5" />
    </svg>
  );
}

export function StudioBrowser({ files, send }: { files: Entry[]; send: (ids: readonly string[]) => void }) {
  const plugin: FileBrowserPlugin = {
    id: "studio",
    toolbar: ({ entries }) => entries.length ? [{
      id: "send",
      label: "Send selection",
      onSelect: ({ ids }) => send(ids),
    }] : [],
  };
  return (
    <FileBrowser
      files={files}
      height={460}
      className="studio-browser"
      slots={{ toolbar: StudioToolbar }}
      icons={{ search: StudioSearch }}
      plugins={[plugin]}
    />
  );
}
```

- **Slots.** Pass components for `header`, `toolbar`, `sidebar` and `status`. Use `defaultContent` to retain or wrap the built-in controls. The status slot receives `statusKind` inside the existing live region.
- **Icons.** Use keys such as `search`, `folder` and `chevronLeft`. Spread the supplied SVG props onto the replacement to preserve size, decorative attributes and RTL direction. Buttons keep their accessible names.
- **Plugins.** Plugins contribute toolbar and item menu actions in registration order. A custom menu group can select a plugin item with `plugin:studio:send`. Registration is local to the panel. The v2 contract covers toolbar and item menu actions. See the [plugin API](docs/plugins.md).
- **Read-only actions.** Set `allowInReadOnly: true` on an individual custom toolbar or item menu action to show it in a read-only browser. Use it for host actions that do not edit the displayed files, such as creating a separate resource from a folder. Picker, disabled and non-ready panels hide these actions.


```css
.studio-browser {
  --h2fb-pane-padding: 20px;
  --h2fb-grid-gap: 12px;
  --h2fb-border-width: 1px;
  --h2fb-card-radius: 12px;
  --h2fb-card-shadow: 0 2px 6px rgb(24 42 70 / 8%);
  --h2fb-dialog-shadow: 0 20px 56px rgb(24 42 70 / 20%);
  --h2fb-font-size: 15px;
  --h2fb-letter-spacing: -0.01em;
}
```

Set these variables on the panel's `className` to customize that instance. `--h2fb-card-hover-shadow` and `--h2fb-font` control the hover shadow and font family. Existing color and theme props still apply.

### App Router and React Hook Form

The [independent Next.js example](examples/next-app) imports the package CSS in the root layout and passes serializable entries to a client component. The `/attachment-form` route uses React Hook Form's `Controller`. **Select** commits the field, **Cancel** restores its last confirmed value, and the host form owns validation, submission and reset.

React 19 remains required. An isolated React 18.3.1 host rendered the basic UI but could not attach the public imperative ref or apply the panel's native `inert` behavior. See [React 19's ref-as-prop contract](https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop).

### Follow the host theme

Pass `appearance={{ theme: hostTheme, reduceMotion: false }}` to follow the host theme without remounting the browser. Use `onAppearanceChange` to apply changes from Settings to the host. A controlled appearance without a change handler disables its Settings controls. Use `theme` or the stylesheet tokens to customize the palette independently.

### Host-managed deletion

People can open a trashed folder, restore one file from it, delete trashed items for good or empty the Trash. Each permanent deletion asks for confirmation and sends a `delete` action. With `files` loaded in pages, **Empty Trash** covers the loaded entries. Set `features={{ emptyTrash: false }}` to offer only restore.

Set `deleteMode="permanent"` for a file source that removes entries directly. The menu, selection bar and Delete shortcut open a confirmation, and the Trash location is hidden. Existing applications use `deleteMode="trash"` by default. Use `deleteMode="disabled"` to hide both deletion flows.

With controlled `files`, handle `onFileAction` with `type: "delete"`. Use `requestedIds` for the items the user selected. `ids` includes the descendants present in the browser snapshot, and `nextFiles` is the proposed view after removal. Apply the server result through `files`. The host must authorize the operation and handle descendants it has not loaded. A permanent deletion can be requested for entries loaded into the browser and, with `onFileAction`, for selected entries that `selectionEntries` supplies from other pages. With local `initialFiles`, confirmation removes the entries and clears local edit history.

Return the server request from the controlled `onFileAction` handler for permanent deletes. H2 dims the affected entries and blocks their selection and overlapping deletes until the request resolves or rejects. Update `files` with the server result on success. A rejected request unlocks the entries and shows a localized error. `onFilesChange` still reports the proposal at confirmation, which can be used for optimistic updates.


## File workflows

Open **Workflows** in the [offline examples](https://github.com/kimhwanhoon/h2-react-file-browser/releases/download/v2.4.0/H2-Examples.html). Review selected items from two locations in the basket, try the host-driven Save As dialog, or switch to **10,000 folders**.

![Selection basket listing a photo and a brand guide from different folders](docs/screenshots/workflows.jpg)

```tsx
import { FileBrowser, type DirectoryUpload, type Entry, type SaveAsRequest } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function WorkflowBrowser({
  files,
  save,
  receive,
}: {
  files: Entry[];
  save: (request: SaveAsRequest) => Promise<void>;
  receive: (uploads: readonly DirectoryUpload[]) => void;
}) {
  return (
    <FileBrowser
      files={files}
      height={520}
      selectionScope="dataset"
      selectionBasket
      filters
      savedSearches
      copyDetails
      saveAs={{ defaultName: "Notes.txt", onSave: save }}
      uploadOptions={{ allowFolders: true, preserveStructure: true, maxFiles: 50 }}
      onFileAction={(action) => {
        if (action.type === "import") receive(action.uploads ?? []);
      }}
    />
  );
}
```

| Feature | Host integration |
| --- | --- |
| Directory intake | Use `uploadOptions={{ allowFolders: true, preserveStructure: true }}` for chooser and drop. The import action's `uploads` contains the original `File`, its proposed entry ID and its allocated path relative to the destination. Name collisions receive numbered suffixes. The browser only proposes the entries. Apply `nextFiles` or merge the result from your own uploader in controlled mode. Empty directories are omitted. |
| Cross-location selection | Set `selectionScope="dataset"`. With remote pagination, supply `selectionEntries` for known off-page entries. Remove deleted entries from both sources or mark them deleted. `datasetKey` resets local selections. Bulk actions cover the whole selection: `ids` includes off-page entries, and `nextFiles` adds only the off-page entries that changed, so filter it by page before showing it as the current one. `selectionBasket` adds review and removal. In picker mode, `maxSelection`, file type and folder restrictions apply across the dataset. |
| Save As | `saveAs.onSave` receives the destination folder and trimmed file name. Use `canUseFolder`, `validate` and `findConflict` for host policies. `allowOverwrite` enables explicit replacement and the request then includes `replaceId`. A returned string appears as a validation message. |
| Copy details | Enable `copyDetails` for names and paths. Supply `copyDetails={{ getLink: item => knownLinks[item.id] }}` for links. Copy permissions apply. When clipboard access is unavailable, the dialog displays selectable text. |
| Saved searches | Enable `savedSearches` to store named queries and filters. Give each panel a distinct `preferences` key, or pass `savedSearches={{ value, onChange }}` to manage the list in your application. |
| Conflicts | Pass `conflicts={{ items, onResolve }}`. Each item has a stable ID, display name and allowed choices with IDs and labels. The callback receives ordered decisions after all rows have a choice. Return a validation message to keep the dialog open. |
| Keyboard | Arrow keys, Home and End move between the files, folders or column rows of a list. Tab enters each list once, at the entry used last, with its checkbox and menu. |
| Large folders | Folder grids, sidebar trees and column panes mount a window above 200 entries. The Move list and the target cards in Organize do the same. |

## Browsing and motion

Open **Browsing** in the [offline examples](https://github.com/kimhwanhoon/h2-react-file-browser/releases/download/v2.4.0/H2-Examples.html). Open a photo, return to its thumbnail, and toggle **Motion** to compare. Try **Show loading** and change the view preset to compare the placeholders. Watch the [thumbnail and folder transitions](https://github.com/kimhwanhoon/h2-react-file-browser/releases/download/v1.7.0/H2-Motion.webm).

![Embedded photo browser with the Gallery preset, adjustable sidebar and file details panel](docs/screenshots/browsing.jpg)

```tsx
import { type Entry } from "h2-react-file-browser";
import { MotionFileBrowser } from "h2-react-file-browser/motion";
import "h2-react-file-browser/style.css";

export function ExperienceBrowser({ files }: { files: Entry[] }) {
  return (
    <MotionFileBrowser
      files={files}
      viewPreset="gallery"
      height={520}
      skeleton
      detailsPanel={{ defaultOpen: true }}
      hoverPreview={{ delay: 420 }}
      gestures
    />
  );
}
```

- **Transitions.** Import `MotionFileBrowser` from the optional `/motion` entry. It accepts the standard file browser props, plus `motion={false}` for a runtime toggle. System and panel reduced-motion settings take precedence. When a matching thumbnail is visible, the preview animates between the two image positions. Other transitions use a short fade. See [Motion's animation reference](https://motion.dev/docs/animate).
- **Loading.** Set `skeleton` and pass `status="loading"` while the host fetches entries. The skeleton follows the active grid, list or column view. It also works with lazy folder loading.
- **Sidebar.** Resize the desktop sidebar with its separator or the arrow keys. Use Home and End for the limits. Set `sidebar={{ resizable: false }}` to remove the handle, or `onWidthChange` to observe the new width. The optional preferences adapter saves width per panel.
- **Details and hover.** Enable `detailsPanel` for selected metadata. Supply `open` and `onOpenChange` to control it, and `render(file)` to add app metadata. Set `hoverPreview` for a delayed image preview on mouse hover or keyboard focus. Set `keyboard: false` in its options to disable the focus trigger. Quick Look is still available from the item menu.
- **Presets.** Choose `"gallery"`, `"workspace"` or `"columns"` to seed a grid, list or column view. A controlled `view`, a saved preference or an explicit `defaultView` takes precedence in that order. Presets work alongside colors and themes.
- **Touch.** Set `gestures` for long press and pinch on compatible touch screens. The item menu and the zoom button provide the same actions without gestures. Pan a zoomed image by dragging, with the wheel or with the arrow keys. Tune `swipe`, `longPress` and `pinch` individually with `GestureOptions`.

The standard `FileBrowser` entry supports the same loading, sidebar, details, hover, preset and gesture props.

## Languages and themes

Open **Languages** in the [offline examples](https://github.com/kimhwanhoon/h2-react-file-browser/releases/download/v2.4.0/H2-Examples.html). Choose **العربية** from the file browser’s language menu, then switch to **Français**. The layout follows the language while file names and selections stay intact.

![Arabic file browser with navigation on the right, localized dates and mixed-language file names](docs/screenshots/arabic.jpg)

### Load only the languages you need

English is the default. English and Korean ship in the main bundle. Each additional catalog has a separate import in the same npm package.

| Language | Code | Import path |
| --- | --- | --- |
| English | `en` | Built in |
| 한국어 | `ko` | Built in |
| 日本語 | `ja` | `h2-react-file-browser/locales/ja` |
| 简体中文 | `zh-CN` | `h2-react-file-browser/locales/zh-CN` |
| Español | `es` | `h2-react-file-browser/locales/es` |
| Français | `fr` | `h2-react-file-browser/locales/fr` |
| Deutsch | `de` | `h2-react-file-browser/locales/de` |
| العربية | `ar` | `h2-react-file-browser/locales/ar` |

```tsx
import { useState } from "react";
import { FileBrowser, type Entry } from "h2-react-file-browser";
import ar from "h2-react-file-browser/locales/ar";
import fr from "h2-react-file-browser/locales/fr";
import "h2-react-file-browser/style.css";

export function MultilingualFiles({ files }: { files: Entry[] }) {
  const [locale, setLocale] = useState("en");
  return (
    <FileBrowser
      initialFiles={files}
      translations={{ ar, fr }}
      locale={locale}
      onLocaleChange={setLocale}
      direction="auto"
      settings={{ themeEditor: true }}
    />
  );
}
```

A regional tag such as `en-GB` or `pt-BR` uses the closest catalog for words and keeps the region for dates, numbers and sizes.

Omit `locale` and `onLocaleChange` to let the panel manage language selection. Use the same key in `locale` and `translations`, for example `translations={{ "zh-CN": zhCN }}`. Missing translations fall back to English. A dynamic import such as `await import("h2-react-file-browser/locales/de")` returns the catalog in `default`.

The default direction remains `"ltr"`. Use `"auto"` to follow the active locale’s script, or force `"rtl"` or `"ltr"` for a specific panel. Arabic includes six plural forms, Arabic-Indic digits and mirrored keyboard navigation. To apply the same direction in your app, use `localeDirection(locale)` from `h2-react-file-browser/locales`.

<details>
<summary>French with left-to-right navigation</summary>

![French file browser with local dates and file sizes](docs/screenshots/french.jpg)

</details>

### Let people choose a color and preset

Enable `settings={{ themeEditor: true }}` to show a color picker, editable six-digit HEX code, five presets and live light and dark previews. Changes apply immediately. **Reset colors** returns to the host’s `theme`. For a custom list of settings, include `"themeEditor"` in `settings.items`.

![Theme settings with a teal primary color and two live previews](docs/screenshots/theme-editor.jpg)

```tsx
import { useState } from "react";
import { FileBrowser, type Entry, type ThemeChoice } from "h2-react-file-browser";

export function BrandPanel({ files }: { files: Entry[] }) {
  const [value, onChange] = useState<ThemeChoice>({ primaryColor: "#098574" });
  return (
    <FileBrowser
      initialFiles={files}
      theme="soft"
      settings={{ themeEditor: { value, onChange, preset: "locked" } }}
    />
  );
}
```

- Set `preset` or `primaryColor` to `false` to hide the field, or `"locked"` to display it without editing. Providing `value` without `onChange` locks both. Omit `themeEditor` to keep the original settings.
- For automatic persistence, leave `value` unset and supply a `preferences` adapter with a unique key per panel. Controlled values stay with your app.
- The editor keeps the chosen button fill and adjusts text and focus colors for contrast. Host CSS variables still take precedence. Check custom backgrounds and overrides in both modes.

<details>
<summary>Soft preset with a teal accent</summary>

![File grid with the selected teal accent and rounded corners](docs/screenshots/accent.jpg)

</details>

## Advanced file management

Open **Advanced** in the [offline examples](https://github.com/kimhwanhoon/h2-react-file-browser/releases/download/v2.4.0/H2-Examples.html) to try all six integrations. Everything runs in the tab. Your application owns loading, sharing, version storage and transfers.

### Rename a selection

Enable `bulkRename`, select at least two files or folders and choose **Rename multiple items**. Replace literal text, add a prefix or suffix, or set a starting number. A separator and minimum number of digits give names such as `Trip-001`, and numbers follow the listed order. File extensions stay intact unless you select **Include extensions**. The preview checks the final names against siblings and flags entries without rename permission. Resolve all warnings before applying.

![Three photos with a prefix and sequential numbers in the rename preview](docs/screenshots/rename.jpg)

Local edits create one undo step. With controlled `files`, the `bulkRename` action includes a `names` map keyed by ID and the proposed `nextFiles`. Validate against the full dataset in your app, especially when only one page is loaded.

### Load folders, versions and access controls

```tsx
import { useState } from "react";
import { FileBrowser, type Entry, type FileVersion, type SharingIntent } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function ProjectFiles({ files, load, versions, preview, access }: {
  files: Entry[];
  load: (folder: Entry, signal: AbortSignal) => Promise<readonly Entry[]>;
  versions: (file: Entry) => readonly FileVersion[];
  preview: (file: Entry, version: FileVersion) => void;
  access: (file: Entry, intent: SharingIntent) => Promise<void | string>;
}) {
  const [rows, setRows] = useState<readonly Entry[]>(files);
  return (
    <FileBrowser
      files={rows}
      onFilesChange={setRows}
      bulkRename
      lazyFolders={{
        canLoad: folder => folder.id === "archive",
        load,
        onLoaded: (_, children) => setRows(prev => [
          ...prev.filter(row => !children.some(child => child.id === row.id)),
          ...children,
        ]),
      }}
      versionHistory={file => ({
        versions: versions(file),
        onPreview: version => preview(file, version),
      })}
      sharing={file => ({
        members: [{ id: "mina", name: "Mina", role: "editor", locked: true }],
        roles: [{ id: "viewer", label: "Viewer" }, { id: "editor", label: "Editor" }],
        link: { access: "team", options: [{ id: "team", label: "Team only" }] },
        onChange: intent => access(file, intent),
      })}
    />
  );
}
```

**Lazy folders.** Pass controlled `files`. Return direct children with unique IDs and the requested parent ID. Merge the returned rows by ID in `onLoaded`, because a folder loads again after the browser remounts. Opening and expanding share one request per folder. A failed request offers a retry. Honor the abort signal and change `datasetKey` when switching data sources. The example initializes its own rows once, so remount `ProjectFiles` when switching projects.

**Version history.** Right-click a file or open its three-dot menu. Supply `versions`, optional `loading`, `error` and `onRetry`. Each version takes an ID, author, timestamp in milliseconds, size in bytes and optional label, metadata, current flag and permissions. Provide `onPreview`, `onDownload` and `onRestore` for available actions. Read-only mode hides restore. Use `getPermissions` to restrict `versions` and `restoreVersion` for a file.

![Three revisions with author, date, size and available actions](docs/screenshots/versions.jpg)

**Manage access.** Supply members, roles and optional link choices. The host receives `invite`, `role`, `remove` and `link` intents. Return a localized error string to reject an intent. For a successful change, update your own state and pass the refreshed members and link choices. Use `share` and `manageAccess` permissions to restrict viewing and editing. Enforce all permissions in the host. H2 sends no invitations and grants no access.

![Access dialog with a role picker, locked member and restricted link](docs/screenshots/sharing.jpg)

When using custom `itemMenu.groups`, include `"versions"` and `"sharing"` in the desired order.

### Page and transfer files

```tsx
import { useState } from "react";
import { FileBrowser, createDropChannel, type Entry, type Pagination, type Transfer } from "h2-react-file-browser";

export function ConnectedPanels({ files, paging, receive }: {
  files: Entry[];
  paging: Pagination;
  receive: (request: Transfer) => void;
}) {
  const [channel] = useState(createDropChannel);
  return (
    <>
      <FileBrowser files={files} compact pagination={paging}
        transfers={{ channel, panelId: "library" }} />
      <FileBrowser files={[]} compact transfers={{
        channel, panelId: "review",
        targets: [{
          id: "queue", label: "Send for review",
          canDrop: request => request.sourcePanel === "library",
          onDrop: receive,
        }],
      }} />
    </>
  );
}
```

**Pages.** Supply the first page in `files`. Pass `pagination={{ page: 1, hasMore: true, onRequest: handlePage }}` with live values. Replace the page on previous or next. For `mode: "infinite"`, append results and supply `nextCursor`. Set `loading` during requests, update the one-based page or cursor on success and pass an `error` string for retry. A folder, search, filter or sort change requests page 1 with reason `"reset"`. Discard stale host responses. Include ancestor folders in each page for nested navigation.

**Transfers.** Share one channel between trusted panels with distinct IDs. Drag files or select them and choose **Send to**. Press Escape to cancel. The callback receives `sourcePanel`, `targetPanel`, `targetId` and `ids`. Validate the IDs and update the panels in the host. The example leaves the destination empty until you supply its files.

## Personalize a panel

Open **Personalize** in [H2-Examples.html](https://github.com/kimhwanhoon/h2-react-file-browser/releases/download/v2.4.0/H2-Examples.html). Choose **Soft**, open **Filters** and select **Images**. Remove the chip to see all files again. Folders stay available for navigation.

![Soft preset with an active Images filter](docs/screenshots/personalize.jpg)

```tsx
import { useState } from "react";
import { FileBrowser, type Entry, type FileFilters, type Preferences } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function MediaPanel({ files, preferences }: {
  files: Entry[];
  preferences?: Preferences;
}) {
  const [filters, setFilters] = useState<FileFilters>({});
  return (
    <FileBrowser
      initialFiles={files}
      theme={{ preset: "soft", borderRadius: 12, density: "compact" }}
      filters
      filterValue={filters}
      onFilterChange={setFilters}
      customFilters={[
        { id: "star", label: "Starred only", predicate: file => !!file.star },
      ]}
      shortcuts={{ help: "F2", search: "Mod+K", commands: "Mod+Shift+K", trash: false }}
      preferences={preferences}
      settings={{}}
      itemMenu={{
        placement: "pointer",
        groups: [
          { label: "View", items: ["open", "quick", "preview", "download"] },
          { label: "Organize", items: ["favorite", "tag", "rename", "move", "restore"] },
        ],
      }}
    />
  );
}
```

- **Theme** accepts `"default"`, `"minimal"`, `"corporate"`, `"soft"` or `"monochrome"`. Override the preset with `primaryColor`, `onPrimary`, `selection`, `background`, `surface`, `foreground`, `muted`, `border`, `hover`, `fontFamily`, `borderRadius` in pixels, `density` or `iconStyle`. Use `dark` for dark palette overrides. Existing `--h2fb-*` CSS variables take precedence.
- **Filters** combine `fileType`, inclusive local dates `from` and `to` (YYYY-MM-DD), byte limits `minSize` and `maxSize`, a numeric `tag` and `custom` predicate IDs. Use `filters={{ tags: false }}` to omit tags. With `filters={{ manual: true }}`, handle changes in your app and pass matching `files`. H2 makes no requests.
- **Shortcuts** accept a chord or `false` per command. Use `Mod` for Command or Ctrl. Explicit assignments win over defaults. The first matching command in this order wins a tie — `search`, `commands`, `quick`, `help`, `selectAll`, `copy`, `cut`, `paste`, `trash`, `undo`, `redo`, `back`, `forward`. Use `shortcuts={false}` to disable these bindings. Navigation, selection and dialog controls remain available.
- **Preferences** are off by default. Pass `preferences={{ key: "studio:media" }}` to use `localStorage`, or provide a `storage` with your own synchronous `getItem`, `setItem` and `removeItem` methods. With server rendering, leave `storage` out. The first markup uses the defaults, and saved values apply right after hydration. Use a stable key per user and panel. Changing the key remounts the browser. Version 1 stores appearance, sidebar width and collapse state, thumbnail size and uncontrolled locale, view and sort. Files, selections, searches and filters stay out of storage. Choose **Reset preferences** in settings or call `ref.current?.resetPreferences()`.
- **Menus** use the groups as an ordered list of allowed actions. Reference actions from `itemMenu.actions` as `"custom:your-id"`. Permissions and hidden actions still apply. Right-click or press Shift+F10, then use the arrow keys and Escape. The menu opens beside the pointer or item without blocking the page and closes on an outside click. The three-dot button opens a centered dialog on touch screens, and `placement: "center"` keeps that dialog everywhere. Right-click empty space in the file pane for New folder, Upload, Paste, Select all and the views. New folder and Upload are left out in Trash and search results, which have no folder to add to. Set the popover size in pixels with `itemMenu={{ width: 240, maxHeight: 320 }}`. It stays inside the panel and scrolls when the actions do not fit. New folder and Rename edit the name in place. Press Enter or click away to save, or Escape to cancel.

Set `direction="rtl"` independently of `locale`. The sidebar, column navigation and preview controls mirror their positions. File names preserve their own text direction.

![Minimal preset in a right-to-left layout with grouped folder actions](docs/screenshots/rtl-menu.jpg)

## Pick files or folders

Use the picker inside your own page or dialog. Clicking a file toggles selection. Click a folder name to navigate or its checkbox to choose it. The host decides what to do on confirmation and when to close the panel.

![Image picker with two photos selected and a confirmation bar](docs/screenshots/picker.jpg)

```tsx
import { FileBrowser, type Entry } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function ImagePicker({ files, attach, close }: {
  files: Entry[];
  attach: (files: Entry[]) => void;
  close: () => void;
}) {
  return (
    <FileBrowser
      mode="picker"
      files={files}
      selectionMode="file"
      accept={["image/*", ".heic"]}
      multiple
      maxSelection={3}
      onConfirm={attach}
      onCancel={close}
      height={520}
      sidebar={false}
    />
  );
}
```

The default is one file. Use `selectionMode="folder"` or `"both"` for directories. Supply MIME types on entries when filtering by MIME, or use extensions. Confirmation returns eligible entries from the current view. Changing folders normally clears selection. The picker disables built-in edits. Set `pickerActions={{ upload: true, createFolder: true }}` to let users add a missing file or folder without leaving the picker. Uploads follow `uploadOptions`, and other edits stay unavailable. The second argument of `onConfirm` holds the added files as `uploads`, a map from entry ID to `File`. Confirmed uploads keep their object URL after the picker closes, so call `URL.revokeObjectURL` when you no longer need it. In a folder picker, `pickerActions={{ openFolder: true }}` lets people choose the open folder without selecting anything. All files arrives as an entry with the ID `root`. Escape dismisses an open overlay first and cancels from the list.

## Embed in a host form

Use `onConfirm` to update your form field. The host can then submit the selected IDs with its own Save button. The file browser handles Enter in its search and dialog fields. Built-in dialog fields stay out of the host's form data and validation.

```tsx
import { useState } from "react";
import { FileBrowser, type Entry } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function AttachmentForm({
  files,
  save,
}: {
  files: Entry[];
  save: (ids: string[]) => void;
}) {
  const [ids, setIds] = useState<string[]>([]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save(new FormData(event.currentTarget).getAll("attachment").map(String));
      }}
    >
      <FileBrowser
        mode="picker"
        files={files}
        multiple
        height={380}
        sidebar={false}
        onConfirm={(entries) => setIds(entries.map(({ id }) => id))}
        onCancel={() => setIds([])}
      />
      {ids.map((id) => <input key={id} type="hidden" name="attachment" value={id} />)}
      <button type="submit">Save article</button>
    </form>
  );
}
```

Set `type="button"` on custom slot buttons that perform local actions. Submit the host form explicitly from your own submit control.

## Control state and navigation

Bind only the values your app owns. A controlled prop changes when its parent supplies a new value. The matching callback reports a user request. Other values stay local.

| Value | Change callback | Accepted values |
| --- | --- | --- |
| `currentFolderId` | `onFolderChange` | Folder ID, `root` or a built-in location such as `recent` |
| `selectedIds` | `onSelectionChange` | Array of entry IDs |
| `view` | `onViewChange` | `grid`, `list`, `columns` |
| `searchQuery` | `onSearchChange` | Search string |
| `searchScope` | `onSearchScopeChange` | `all`, `folder` |
| `sort` | `onSortChange` | `newest`, `oldest`, `name`, `name-desc`, `size`, `smallest` |

```tsx
import { useRef, useState } from "react";
import { FileBrowser, type Entry, type FileBrowserHandle } from "h2-react-file-browser";

export function LinkedBrowser({ files }: { files: Entry[] }) {
  const ref = useRef<FileBrowserHandle>(null);
  const [folder, setFolder] = useState("root");
  const [ids, setIds] = useState<string[]>([]);
  return (
    <>
      <button onClick={() => ref.current?.navigateTo("root")}>Home</button>
      <button onClick={() => ref.current?.focusSearch()}>Find files</button>
      <FileBrowser ref={ref} files={files} currentFolderId={folder}
        onFolderChange={setFolder} selectedIds={ids} onSelectionChange={setIds} />
    </>
  );
}
```

The same ref offers `openPreview(id)` for a visible file, `selectAll()` and `clearSelection()`. Use `upload(files, folderId)`, `createFolder(name, parentId)`, `undo()` and `notify(message)` from your own buttons. Commands return a boolean indicating whether the request was accepted. Bind folder changes to your router if needed. Embedded instances leave browser history alone by default. To set only the starting point, use `defaultFolderId`, `defaultSelectedIds` and `defaultSort`.

## Customize lists and cards

![Team library showing file thumbnails, a sortable owner column and access badges](docs/screenshots/team.jpg)

```tsx
import { FileBrowser, type Entry } from "h2-react-file-browser";

function owner(file: Entry) {
  const data = file.metadata;
  return data && typeof data === "object" && "owner" in data
    ? String(data.owner) : "Unassigned";
}

export function TeamFiles({ files }: { files: Entry<{ owner: string }>[] }) {
  return (
    <FileBrowser
      initialFiles={files}
      defaultView="list"
      columns={[
        { key: "name", pinned: true, width: 260 },
        { key: "owner", label: "Owner", render: owner,
          compare: (a, b) => owner(a).localeCompare(owner(b)) },
        { key: "date" },
        { key: "size" },
      ]}
      renderFileBadge={file => file.star ? "Protected" : null}
      renderFileFooter={file => <small>{owner(file)}</small>}
      getPermissions={file => ({ delete: !file.star, move: !file.star })}
      uploadOptions={{ accept: ["image/*", ".pdf"], maxFiles: 5,
        maxFileSize: 10 * 1024 * 1024 }}
      onUploadRejected={errors => console.log(errors.map(error => error.reason))}
    />
  );
}
```

- **Columns** use unique keys. Set `hidden` to omit a column. The name column stays available for activation. Drag headings or use Alt+Left/Right to reorder within the pinned or unpinned group. Drag a divider or focus it and use the arrow keys to resize. Click a heading with a comparator to reverse its sort order. The standard sort menu clears this local override.
- **Cards** accept `renderFileCard={({ file, selected }) => …}` and `renderFolderCard={({ folder, selected, count }) => …}`. Return non-interactive content inside the original buttons. Keep consistent heights in large virtualized grids. Badges and footers also work with the default grid.
- **Permissions** support `preview`, `download`, `rename`, `delete`, `move` and `copy`. Return `false` for a denied action. One protected descendant blocks a batch move, copy or deletion. The host must authorize access to data and URLs, including custom actions. A hidden download button cannot prevent saving accessible media.
- **Uploads** apply to the chooser and drops. Limits use bytes per file and accepted files per batch. Set `allowMultiple: false` for one file or `allowFolders: true` to import readable directory contents as a flat batch where supported. Rejections include a name, an optional file and a reason of `type`, `size`, `count`, `folder` or `unreadable`. Your app handles actual transfers and server validation.

Download [H2-Examples.html](https://github.com/kimhwanhoon/h2-react-file-browser/releases/download/v2.4.0/H2-Examples.html) and choose **Picker** or **Team files** to try these features offline.

## Customize the header

Give each browser its own identity with `branding`. This example replaces the H2 logo and name, keeps search and fullscreen, and hides three controls.

![Studio Drive with a green mountain logo, search, history and fullscreen above the file grid](docs/screenshots/branding.jpg)

```tsx
<FileBrowser
  initialFiles={entries}
  branding={{ logo: "/studio.svg", name: "Studio Drive" }}
  header={{ language: false, appearance: false, organize: false }}
  allowFullscreen
/>
```

| Goal | Prop |
| --- | --- |
| Keep the default logo and change the name | `branding={{ name: "My Drive" }}` |
| Replace just the logo | `branding={{ logo: <img src="/mark.svg" alt="Acme" /> }}` |
| Show a name without a logo | `branding={{ logo: null, name: "Documents" }}` |
| Render your own component | `branding={<CompanyBrand />}` |
| Hide the logo and name | `branding={false}` |
| Hide search only | `header={{ search: false }}` |
| Remove the entire header | `header={false}` |

Omitted fields keep their defaults. Set either `logo` or `name` to `null` to remove it. A logo URL is decorative. For a logo that needs an accessible name, pass an image with alt text. TypeScript users can import `Branding` and `HeaderOptions` from the package root.

Hiding search clears the active filter. Hidden actions also disappear from the command palette. Hiding the header removes the fullscreen button, but narrow panels still have a folder menu beside the path. Compact mode hides branding until fullscreen. To restrict edits, use `readOnly`.

Try **Configure → Branding** and **Header controls** in [H2-Examples.html](https://github.com/kimhwanhoon/h2-react-file-browser/releases/latest/download/H2-Examples.html) after downloading it.

## Customize the sidebar

Pass `sidebar={false}` to reclaim the full width, including the splitter and mobile menu button. Pass a React element such as `sidebar={<MyNavigation />}` to replace the contents. Leave the prop out for the original folder tree.

![Studio Drive with a Photos collection, a badge showing nine images and a storage meter](docs/screenshots/sidebar.jpg)

The same panel can mix host collections and built-in links. This example filters the supplied files locally. Changing `datasetKey` resets the file browser when the collection changes.

```tsx
import { useState } from "react";
import { FileBrowser, type Entry, type SidebarOptions } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function Workspace({ files }: { files: Entry[] }) {
  const [imagesOnly, setImagesOnly] = useState(false);
  const photos = files.filter(file => file.image);
  const sidebar: SidebarOptions = {
    width: 240,
    collapsible: true,
    collapsibleSections: true,
    order: ["allFiles", "recent", "favorites", "trash"],
    activeId: imagesOnly ? "photos" : undefined,
    sections: [
      {
        id: "collections",
        label: "Collections",
        items: [
          { id: "studio", label: "Studio", onClick: () => setImagesOnly(false) },
          { id: "photos", label: "Photos", badge: photos.length,
            onClick: () => setImagesOnly(true) },
        ],
      },
      "navigation", "folders", "tags",
    ],
    storage: { used: 18 * 1024 ** 2, total: 50 * 1024 ** 2 },
  };
  return <FileBrowser sidebar={sidebar} datasetKey={imagesOnly ? "photos" : "studio"}
    initialFiles={imagesOnly ? photos : files} />;
}
```

- Set `allFiles`, `recent`, `favorites`, `trash`, `folders` or `tags` to `false` to hide a navigation entry. For example, `sidebar={{ favorites: false }}` keeps stars on cards. Use `features={{ favorites: false }}` to turn stars off everywhere.
- `order` lists the built-in links to show. `sections` sets the group order. Custom items take a unique `id`, a label, optional React `icon` and `badge`, and `onClick(id)`. Set `activeId` to mark a custom item. Use `onNavigate(id)` to clear it when a built-in destination is chosen.
- Set `collapsible` and `defaultCollapsed` to start with icons. The expanded width is limited to 176–380 px and the available panel space. Compact and narrow panels use a drawer, even with `header={false}`.
- `top` and `bottom` accept React content outside the scrolling menu. Storage values are bytes supplied by your app. Omit `total` for a text-only reading. Your app handles custom actions and permissions, including in read-only mode.

## Configure settings

Use `settings={{}}` for all built-in preferences. Omit the prop to keep the original Appearance dialog. Use `settings={false}`, `header={{ appearance: false }}` or `header={false}` to hide the entry and its command.

![Settings with theme, motion, file view, thumbnail size, language and a custom Show storage usage switch](docs/screenshots/settings.jpg)

Choose the items in display order. A custom section can render any React component. Here the host stores the checkbox value and passes it back to the sidebar.

```tsx
import { useState } from "react";
import { FileBrowser, type Entry } from "h2-react-file-browser";

export function Preferences({ files }: { files: Entry[] }) {
  const [showUsage, setShowUsage] = useState(true);
  return (
    <FileBrowser
      initialFiles={files}
      sidebar={{ storage: showUsage ? { used: 2048, total: 8192 } : undefined }}
      settings={{
        items: [
          "theme", "reduceMotion", "view", "thumbnailSize", "language",
          {
            id: "workspace",
            label: "Workspace settings",
            render: () => (
              <label>
                <input type="checkbox" checked={showUsage}
                  onChange={event => setShowUsage(event.target.checked)} />
                Show storage usage
              </label>
            ),
          },
          "shortcuts",
        ],
      }}
    />
  );
}
```

To replace the dialog body, use `settings={{ render: context => <MySettings {...context} /> }}`. Both render callbacks receive a typed `SettingsContext` with `appearance`, `view`, `thumbnailSize`, `locale`, their setters, `readOnly` and `close()`. The dialog retains its title, close button, Escape handling and focus return. The host supplies translated custom labels and decides which values to persist.

View controls appear in the library, with thumbnail size available in grid view. Language is available when the language control is enabled and the locale can change. For a controlled `locale`, provide `onLocaleChange`. Existing `defaultAppearance` and `onAppearanceChange` props still apply.

Try the [offline examples](https://github.com/kimhwanhoon/h2-react-file-browser/releases/tag/v2.4.0) by opening **H2-Examples.html**, choosing **Configure**, then selecting **Workspace** under **Sidebar**. Open **Settings** to toggle the storage meter.

## Embed a small panel

Use `compact` to move the folder tree into a drawer and leave more room for files. In this 720px-wide panel, the menu on the left opens the tree and the button on the right expands just the browser.

![Compact file panel with one row of search and view controls, four folders and four photo thumbnails](docs/screenshots/compact.jpg)

```tsx
<FileBrowser initialFiles={entries} compact height={392} allowFullscreen />
```

The panel fills its parent’s width. Compact mode defaults to 420px high. Set `height` in pixels or pass a CSS length such as `"55vh"`. Switching to fullscreen preserves the folder, search and selection. The button appears where the browser and page allow fullscreen. An iframe may need `allow="fullscreen"`.

Try **Configure → Compact panel** in the offline examples. Run `node scripts/embed.mjs` to test small layouts alongside another instance.

## Run locally

Use Node 22.18.0 and npm 11. From the repository root, run

```sh
npm ci
npm run dev
```

Open [the playground](http://127.0.0.1:4173) or [compare the two React examples](http://127.0.0.1:4173/examples). Refresh after editing source files to rebuild the page. Stop the local server with Ctrl+C.

| Command | Result |
| --- | --- |
| `npm run check-types` | Check all packages and the playground in strict TypeScript mode. |
| `npm test` | Run Node tests for core operations and translations. |
| `npm run build` | Open `H2-React-File-Browser.html` or `dist/H2-Examples.html` directly in a browser after the build. Both are self-contained. |
| `npm run check` | Run the three checks above in order. |

## Compare the examples

[Standalone and Controlled](apps/playground/examplePanels.tsx) start with the same sample files. The first uses `initialFiles` and internal history. The second uses `files`, `onFileAction` and the [custom actions](apps/playground/exampleActions.ts). Neither requires a service or credentials.

1. Rename a file on the left. Confirm that the right side still shows the original name.
2. On the right, turn off **Apply edits** and create a folder. The event log shows the declined proposal. Turn the switch on and repeat to accept it.
3. Select two files and use **Inspect selection** to see their IDs. Try **Loading**, **Error** and **Try again**.
4. Switch to Korean. Both panels keep their independent file lists. **Reset both** restores the sample.

Choose **Configure** to try [the feature switches](apps/playground/FeatureLab.tsx). Disable Trash, select an item and press Delete. Choose Read only and preview it. Disabled suspends all manager interactions. Switching collections changes `datasetKey` and resets selection and history. Enforce access in the host before passing files to the component.

Choose **Personalize** to try [five presets](apps/playground/PersonalizationLab.tsx). Apply the Images filter, press F2 inside the panel, then switch to right-to-left layout and open a folder menu. Display preferences use the demo key `h2fb:personalize` when local storage is available.

## Storybook and contributions

Run `npm run storybook` and open [Storybook](http://localhost:6006). The [six stories](apps/playground/FileBrowser.stories.tsx) cover the default library, read-only view, Korean list, dark columns, host-owned data and live configuration. All file data is local. Build with `npm run build-storybook` and serve `dist/storybook` over local HTTP.

To contribute, pick an issue, branch from main and follow [the working agreements](AGENTS.md). Keep new interface strings in both catalogs, include focused regression coverage and update [the API guide](ARCHITECTURE.md) for prop changes. Run `npm run check`, `npm run build-storybook`, `npm run check:packages` and `git diff --check`. With Playwright installed, run `node scripts/examples.mjs` to mount each built story and exercise the configuration panel. Include the issue link, test results and relevant screenshots in the pull request.

### Screen reader review

In **Configure**, check that each switch announces its name, role and state. Use Space to turn off Trash and check the sidebar and item menu. In Korean, turn off Tags and verify both switches announce the off state. Check that the collection and access selectors announce their selected values. In read-only mode open a file, change the preview and return to the same button. Repeat with VoiceOver in Safari or NVDA in Firefox and record versions and findings in the issue.

The virtual reader initially announced checked for two switches that were off. Explicit switch state corrected both transcripts. The automated test reads the configuration panel with Guidepup and checks browser roles. It cannot verify spoken output on a physical device.

## Embed in a workspace app

Use a React 19 host with a TypeScript-aware bundler. Add `"h2-react-file-browser": "*"` to its dependencies and run `npm install` at the root.

```tsx
import { FileBrowser, type Entry } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

export function Library({ files }: { files: Entry[] }) {
  return <FileBrowser initialFiles={files} defaultView="list" />;
}
```

See the [component contract](ARCHITECTURE.md#host-integration) for events, data shape, theme tokens and controlled language selection. The example uses in-memory entries. Reloading resets edits and uploads. The user's explicit language choice persists when local storage is available.

## Add a language

English is the default. Set `locale="ko"` for Korean labels and formatting. File names stay as supplied. Use `readOnly` to keep search and previews available while hiding editing controls.

![Korean read-only list showing the original English file names, thumbnails and sizes](docs/screenshots/korean.png)

```tsx
<FileBrowser
  initialFiles={photos}
  locale="ko"
  defaultView="list"
  compact
  height={360}
  readOnly
  allowFullscreen
/>
```

1. Copy [en.json](packages/locales/messages/en.json) to a BCP 47 filename such as `packages/locales/messages/it.json`. Set `languageName` to the native name.
2. Translate the values, preserving placeholders. Omit unfinished keys to fall back to English. A plural message needs an `other` form and can include `one`, `few` or other locale categories.
3. Run `npm run check`. The playground discovers added JSON files at build time. An embedded host can provide the same JSON via `translations={{ it }}`.

```json
{
  "languageName": "Italiano",
  "fileCount": { "one": "{count} file", "other": "{count} file" },
  "renameItem": "Rinomina {name}"
}
```

## Controlled entries

Use `files` for current React state or `initialFiles` to seed a standalone manager. In controlled mode the host owns undo and redo. An ignored proposal leaves the current files unchanged.

```tsx
import { useState } from "react";
import { FileBrowser, type Entry } from "h2-react-file-browser";

export function ControlledLibrary({ seed }: { seed: Entry[] }) {
  const [files, setFiles] = useState<readonly Entry[]>(seed);
  return <FileBrowser files={files} onFilesChange={setFiles} />;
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

Import the `FileAction` type from `h2-react-file-browser`. Every event includes the next snapshot and affected IDs, including changed descendants and IDs removed during undo. The type distinguishes create, rename, copy, move, trash, restore, favorite, tag, import, undo and redo. Copy includes a source-to-copy ID map named `copies`. Import provides the original browser files. With `preserveStructure`, `ids` also names the new folders, so match files through `uploads`, which pairs each `entryId` with its file. File bytes stay in the browser.

Return your request from `onFileAction`. With controlled `files` the entries show as saving until it settles, and a rejected request shows a message. `nextFiles` lacks edits that are still saving, so merge each result by ID:

```tsx
import { FileBrowser, applyFileAction, type FileAction } from "h2-react-file-browser";

async function save(action: FileAction) {
  await api.save(action);
  setFiles(files => applyFileAction(files, action));
}
```

### Load one folder at a time

`files` may hold only the open folder. Include that folder and its ancestors too, so the path and folder tree stay complete. An entry whose folder is missing is shown at the root, and development builds log a warning. Its `parent` and `name` in `nextFiles` stay as you supplied them.

Cut and copied entries stay available while their folder is not in `files`. On paste, `ids` names the moved entries or their copies. The browser cannot tell an unloaded entry from one deleted elsewhere, so check on the server that it still exists. Copying a folder lists only the contents that were loaded.

### Extend the toolbar and item menu

See [exampleActions](apps/playground/exampleActions.ts) for a shared action with English and Korean labels. Pass the result as `<FileBrowser initialFiles={files} {...exampleActions(ids => console.log(ids))} />`. Each factory receives `{ ids, entries, language, place }` and returns buttons with a stable `id`, a text `label`, optional `icon` and `disabled`, and an `onSelect(context)` callback. Use `hidden` to omit named built-ins on that surface. Keyboard shortcuts and other surfaces remain available.

### File progress

Try **Simulate progress** in the controlled example. It uses local React state for ten files. Two fail and one is in progress. Retry failed emits only the failed IDs. Cancel sends only the chosen active ID. The example marks retries complete immediately.

Pass `fileProgress` as a list of `FileProgress` objects. For example, `[{ id: "a", status: "active", percent: 56 }, { id: "b", status: "failed" }]`. Leave out percent for indeterminate progress. Other states are `complete` and `cancelled`. Provide `onCancelFiles(ids)` and `onRetryFiles(ids)` to display those controls. Update or remove the records in your host. Progress never starts a transfer or allocates preview URLs.

### Host-driven status

```tsx
<FileBrowser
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
<FileBrowser initialFiles={files} features={{ favorites: true, tags: false, colors: false, trash: false }} />
```

All four switches default to true. `favorites` controls star badges, actions and the favorites filter. `tags` controls tag labels, filters and editing. `colors` controls folder colors, tag dots and image palette sampling. Tags still work without dots. `trash` controls Trash, restore and Delete. Turning it off leaves deleted entries hidden and never permanently deletes data.

Changes apply to this instance only. Disabling an active filter returns to All files. Matching undo and redo steps pause until the feature is enabled again. Existing metadata stays intact. The switches compose with `readOnly` and `disabled`. Host callbacks, custom controls and renderers remain the host's responsibility.

### Isolate datasets

Set `readOnly` to allow browsing without file mutations. Set `disabled` to suspend interaction completely. These are UI settings. Enforce data access permissions in the host before supplying entries or URLs. A custom renderer is host code and must follow the same policy.

Pass a stable `datasetKey` when switching between independent datasets. A new key resets navigation, selection, clipboard, dialogs, file progress UI, history and temporary URLs. Replace host-owned props, including progress, at the same time. Keep the key unchanged when updating a single collection. With several managers on a page, keyboard shortcuts apply only inside the focused instance.

## Appearance

Use the sliders icon in the header or search for Appearance in the command palette. Choose System, Light or Dark. Enable Reduce motion to disable transitions and thumbnail zoom. Device-level motion reduction takes precedence.

```tsx
<FileBrowser
  initialFiles={files}
  defaultAppearance={{ theme: "system", reduceMotion: false }}
  fileIcon={(item) => item.name.endsWith(".zip") ? <span>ZIP</span> : null}
  onAppearanceChange={(next) => console.log(next.theme)}
/>
```

## Custom previews

Open an image to see its size, tags and color palette. Use the arrow keys or the thumbnail strip to compare nearby files. Press `Escape` to return to the file you opened.

![Casa Sol.jpg in the dark preview with a filmstrip, file details and five sampled colors](docs/screenshots/preview.jpg)

Supply a renderer for any supported type. This example replaces the built-in video player in both preview surfaces.

```tsx
import type { PreviewProps } from "h2-react-file-browser";

function Movie({ item, onError }: PreviewProps) {
  return <video controls playsInline src={item.url} onError={onError} />;
}

<FileBrowser initialFiles={files} renderers={{ video: Movie }} />
```

Set `renderers.other` for types without a built-in preview, such as Office files. Raise or lower the size limits with `previewLimits`, in bytes per kind, for example `{ video: Infinity }`. Known sizes above a limit show a download button instead. Pass `previewRequest={(item) => ({ credentials: "include" })}` to add credentials or headers to the built-in text and PDF requests. Grid cards and hover previews use `Entry.thumbnailUrl` for any type.

Text is read as UTF-8. Convert files in other encodings in your app and pass the result in `body`.

Text, Markdown, data, config and source files show as plain text. Supply the text in `body`, or a `url` that your app can fetch. A URL on another origin must allow your app through CORS. To format Markdown, pass your own component as `renderers.code`.

```tsx
const files = [
  { id: "notes", parent: "root", name: "notes.md", date: 1, body: "# Notes" },
  { id: "photo", parent: "root", name: "photo.jpg", date: 2, url: photoUrl, downloadUrl: `${photoUrl}?download=photo.jpg` },
];
```

Browsers ignore the `download` attribute on links to another origin. Set `downloadUrl` to an address that answers with `Content-Disposition: attachment` to save the file instead of opening it. The download links fall back to `url`. Links to another origin open in a new tab, so the host app stays open.

See the [preview limits and browser requirements](ARCHITECTURE.md#data-and-commands).

## Editing files

Choose **Organize**, select files on the left, then choose a folder under **Move to**. The three photos shown here move together. In standalone mode, one undo restores all three.

![Three photos selected in the organizer with a selection summary above the destination folders](docs/screenshots/organize.png)

The standalone playground enables `previewHistory`. Browser Back returns from a file preview to its original view and Forward reopens the most recently viewed file if it is still available. Comparing files adds no extra steps. The URL stays the same.

Embedded panels leave browser history alone by default. Keep this default in apps with a router or multiple panels. Only use `<FileBrowser initialFiles={files} previewHistory />` for one standalone instance that owns page navigation. The preview is local to the mounted instance and cannot be restored from a shared URL.

Open a folder from the sidebar or breadcrumb path. Use Alt+Left and Alt+Right for navigation history. Copy or cut with Ctrl/⌘+C or Ctrl/⌘+X, then paste with Ctrl/⌘+V inside a destination. The clipboard belongs to this manager instance. Copies include nested folders and use numbered names when there is a conflict.

In standalone mode, use Ctrl/⌘+Z to undo and Ctrl/⌘+Shift+Z or Ctrl+Y to redo. The header buttons work on touch screens. Each successful batch counts as one of up to 50 steps. A new edit clears redo. Reloading clears history.

Press Space on a focused item for Quick Look. Arrow keys step through items. Escape closes the overlay. Ctrl/⌘+K opens the command palette inside the panel. Type part of a command and use arrows and Enter to run it. Press / outside text fields for file search.

## Large file collections

Above 200 files, grid and list views mount a window of rows plus five rows of overscan in each direction. The organizer shares the list implementation. Folder grids, sidebar trees and column panes are also windowed at the same threshold. The Move list and the target cards in Organize are too. Use Home, End and arrow keys on a file to reach any other. Thumbnails load lazily. Selection and sorting still operate on the full array.

To reproduce the measurement, install the browser binaries with `npx playwright install chromium firefox webkit`. Playwright 1.63.0 is a development dependency. Run `node scripts/benchmark.mjs --verify` from the workspace root. To measure the baseline use the same scripts with the source at `9401262` and omit `--verify`.

| Headless Chromium 153, 10,000 text files, 1280 × 800 | Before | Windowed |
| --- | ---: | ---: |
| Initial render, median of three runs | 1,057 ms | 37 ms |
| Mounted file rows at the end | 10,000 | 16 |
| Scroll step, median | 33 ms | 33 ms |
| Scroll step, median of per-run p95 values | 34 ms | 34 ms |

The scale regression also measures folder grids, sidebar trees and RTL columns at 1,000 and 10,000 entries. At 10,000 entries in a 1280 × 840 test viewport, the three surfaces mounted 44 cards, 21 tree rows and 16 column rows respectively. Run `node scripts/files18.mjs scale` to reproduce the measurements and verify focus, scroll restoration and drag destinations in all three browser engines.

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

Run `npm run check` first. With the Playwright setup described under Large file collections, run `node scripts/accessibility.mjs`, `node scripts/navigation.mjs`, `node scripts/isolation.mjs` and `node scripts/progress.mjs`. The latter two use Chromium.

Chromium 153, Firefox 155 and WebKit 26.6 passed keyboard search, Quick Look, preview navigation and focus return, rename and undo, range selection, command-driven view switching and a batch move with undo. The same engines passed touch emulation at 390 × 844 for preview, navigation, selection, Korean labels and list view. No HTTP requests were observed.

WebKit lost focus when Quick Look attempted to focus its contents before opening the dialog. Focus now moves after opening. Full preview restores the original file button, including after scrolling a virtual list. Selection counts and preview names have live regions. The list exposes partial selection and the sidebar marks the active location.

The test checks accessible names, roles and states in all three engines and inspects checked state and live announcements in Chromium’s accessibility tree. The [Safari and VoiceOver review](https://github.com/kimhwanhoon/h2-react-file-browser/issues/26) covers English and Korean controls. Physical touch devices and NVDA were outside that review. These checks cover specific journeys and do not certify WCAG conformance.

## Packed consumer and bundle sizes

Run `npm run check:packages` after installing the workspace dependencies. It builds and inspects a single archive in `dist/packages`, then installs it in a temporary React host outside the workspace without overrides. Installation prefers the local npm cache and fetches missing third-party dependencies as needed. This check never publishes.

The app checks valid and invalid props with TypeScript 5.9.3 in strict bundler mode. It resolves a single React 19.2.8 runtime, renders a read-only manager with React DOM and checks the packed CSS and fonts.

| Entry | Minified bytes | Gzip bytes |
| --- | ---: | ---: |
| `h2-react-file-browser/core` | 6,933 | 3,027 |
| `h2-react-file-browser/locales` | 23,405 | 7,414 |
| `h2-react-file-browser` | 200,048 | 68,314 |
| `h2-react-file-browser/headless` | 67,548 | 25,020 |
| `h2-react-file-browser/motion` | 211,847 | 72,604 |
| `h2-react-file-browser/style.css` | 126,436 | 66,894 |

Each row measures a separate browser bundle using esbuild 0.27.3, ES2022, minification and Node 22.18.0 gzip level 9. React and its JSX runtime are external. The component includes the core functions it uses, both built-in catalogs and the icons it imports, so adding the JS rows would double-count code. The optional stylesheet measurement inlines the logo and all four Geist fonts. The Motion row includes the UI and the optional Motion code. It costs 4,290 more gzip bytes than the standard entry in this measurement. Optional languages, demo code and sample images are excluded.

## Release checks

Run `npm run release:check` with the three Playwright browsers installed. It builds and tests the UI, examples and the archive before an offline npm dry run. See the [release checklist](RELEASING.md) and [changelog](CHANGELOG.md).

## Credits

The interaction model draws on [SVAR React File Manager](https://github.com/svar-widgets/react-filemanager). The playground includes nine generated sample photos for offline examples. The package excludes those images. Dependency and font notices are in [notices.txt](notices.txt) and the [Geist license](packages/react/assets/Geist-LICENSE.txt).
