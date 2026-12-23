# H2 React File Browser architecture

H2 React File Browser is an npm workspace. The playground consumes the same source entry points that an embedded React 19 host uses. The workspace packages export TypeScript source and are marked private. The release build bundles the core, locale catalogs and imported icons into one MIT-licensed ESM package. The public exports include FileBrowser, FileBrowserProps and style.css. The optional core and locales subpaths share code with the component. Type declarations resolve inside the archive, and React 19 is the only peer dependency.

```mermaid
flowchart TD
  Playground["apps/playground"] --> React["h2-react-file-browser"]
  Playground --> Locale["h2-react-file-browser/locales"]
  Playground --> Core["h2-react-file-browser/core"]
  React --> Locale
  React --> Core
  React --> Views["Library · Lightbox · Desk"]
```

## Boundaries

| Module | Responsibility |
| --- | --- |
| [Core](packages/core/index.ts) | Entry and query types, visibility, selection, name validation, updates, move and restore. Pure data operations can run under Node. |
| [Locales](packages/locales/index.ts) | Eight built-in catalogs with English as the default, single-language modules, fallback, message interpolation, locale-aware dates, counts and file sizes. |
| [React entry](packages/react/index.ts) | Public component and host types. [Controller](packages/react/controller.ts) owns in-memory state, navigation, previous snapshot and event handlers. |
| [Browser helpers](packages/react/browser.ts) | Object URLs for imported files and sampled image colors. |
| [Playground](apps/playground/main.tsx) | Example data, language persistence, document title and language, global shortcuts, demo messaging. |
| [Build](build.mjs) | Bundle the playground with esbuild, discover extra locale JSON files, embed assets and notices, and serve the development page. |

## Host integration

Import the stylesheet once. Choose one ownership model for each mounted manager. Replace controlled arrays immutably. Give the component a new React key when switching between independent datasets.

```tsx
import { FileBrowser, type Entry } from "h2-react-file-browser";
import "h2-react-file-browser/style.css";

const files: Entry[] = [
  { id: "art", parent: "root", name: "Artwork", folder: true, date: 1767225600000 },
  { id: "lake", parent: "art", name: "Lake.jpg", date: 1767225600000,
    image: true, size: 8192, url: "/images/lake.jpg" },
];

export function Gallery() {
  return (
    <FileBrowser
      initialFiles={files}
      defaultView="grid"
      className="gallery"
      onFileOpen={(file) => console.log(file.id)}
    />
  );
}
```

| Prop | Behavior |
| --- | --- |
| `files` | Controlled entries. Takes precedence over `initialFiles`, including when empty. The host owns edits and undo/redo. |
| `initialFiles` | Readonly entry array, initially empty by default. The manager owns subsequent edits. |
| `defaultView` | Initial library layout, one of `grid` (default), `list` and `columns`. |
| `locale`, `onLocaleChange` | Omit both for internal language selection. Pass both for a controlled language. A fixed locale on its own hides the selector. |
| `translations` | Additional catalogs keyed by BCP 47 code. Supply a native `languageName`. Missing keys fall back to English. English, Korean, Japanese, Simplified Chinese, Spanish, French, German and Arabic are built in. A key that matches a built-in code replaces that catalog. The locales/ja, locales/zh-CN, locales/es, locales/fr, locales/ar and locales/de subpaths still export single catalogs. |
| `onFileOpen` | Receives the entry when a file opens through the open command. Stepping through previews only changes focus. Set `fileOpenMode="host"` to handle activation in the host without entering the built-in lightbox. Preview permission still applies. Quick Look and explicit preview requests through the ref remain available. |
| `onFileAction` | Receives one typed proposed action per effective command, followed by `onFilesChange` with the same snapshot. No events for no-ops, blocked transfers or staging the clipboard. Return the host request as a promise to have a rejection reported in a message. In a controlled browser the affected entries also show as saving until it settles. A second edit of those entries is refused with a message, and permanently deleted entries are locked. |
| `applyFileAction` | `(files, action) => files`, exported from the main and `core` entries. Puts the entries named in `action.ids` into the host's current array. Use it in place of `nextFiles` when requests can overlap, because `nextFiles` lacks edits that were not accepted yet. |
| `onFilesChange` | Receives a proposed snapshot in controlled mode. Accept by passing it back through `files` or decline by keeping the current array. In standalone mode it reports each applied mutation, undo or redo. This synchronous notification has no server persistence or conflict handling. |
| `defaultAppearance` | Initial `{ theme, reduceMotion }`. Both fields are optional. Theme defaults to `system` and follows device changes. Server rendering and hydration use the light scheme, then the panel switches to the device scheme after mount. Choose `light` or `dark` to override. Device motion reduction always applies. |
| `appearance`, `defaultAppearance`, `onAppearanceChange` | Control the color scheme and reduced motion from the host or provide initial defaults. The change callback reports proposed settings. Instance preferences store local appearance only. |
| `Entry.thumbnailUrl` | Optional smaller image for cards and thumbnails, including images above the preview size limit. Preview and download keep using `url`. |
| `Entry.downloadUrl` | Optional address for the built-in download links, for example a signed URL that answers with `Content-Disposition: attachment`. Falls back to `url`. Preview and picker results keep using `url`. |
| `fileIcon` | Receives an entry and returns a decorative React node for the file thumbnail. Return null or undefined to retain the built-in thumbnail. The thumbnail box is positioned, so a host image can fill it. |
| `previewLimits` | Byte limits by preview kind, merged with the defaults of 1 MiB for `code`, 25 MiB for `image` and `pdf` and 256 MiB for `video` and `audio`. `Infinity` removes a limit. |
| `previewRequest` | `(item) => RequestInit` for the built-in text and PDF requests, for example to send credentials. Images, video and audio load through their elements and ignore it. |
| `onDownload` | Receives the entries to download for a folder, a selection or a file without a URL, for example to build an archive. Without it those have no Download action. Requires the `download` permission on each entry and its contents. |
| `renderers` | Optional React components keyed by `image`, `pdf`, `video`, `audio`, `code` or `other`, where `other` covers types without a built-in preview. Each receives `{ item, onError }` and unmounts on file changes. |
| `toolbar`, `itemMenu` | Each accepts a typed `hidden` list and an `actions(context)` factory. The library toolbar receives selected IDs. The menu receives the active group or just its target. Hiding a button affects that surface only. |
| `status`, `statusContent`, `onRetry` | The default `ready` view derives empty states from visible entries: an empty folder offers Upload, a search without matches offers Clear search, and Trash and search results hide New folder and Upload. Host-supplied `loading` and `error` replace file controls and suspend shortcuts and drops. Retry calls the host once per activation. |
| `fileProgress`, `onCancelFiles`, `onRetryFiles` | Optional host-owned per-file updates. Actions report ID arrays. Removed, trashed and unknown files are excluded. The latest supplied update for each ID wins. |
| `features` | Optional `FileFeatures` object. Set `favorites`, `tags`, `colors` or `trash` to false to remove that built-in feature across the instance. `emptyTrash: false` keeps Trash but removes permanent deletion from it. All default to true. |
| `deleteMode` | Defaults to `"trash"`, subject to `features.trash`. Trash opens folders, restores single entries and deletes for good after a confirmation, reported as a `delete` action with `requestedIds`. An open trashed folder has the location ID `trash:<folder id>`. `"permanent"` hides Trash and confirms a distinct `delete` action. `"disabled"` hides both deletion flows. |
| `readOnly` | Keep navigation, search, preview, download and selection. Suspend built-in edits, history, file drops, progress actions and custom action buttons. |
| `disabled` | Make the manager inert and suspend keyboard listeners. |
| `datasetKey` | Change this stable string or number to reset the entire instance when replacing a dataset, including when IDs overlap. |
| Controlled view state | Bind any subset of currentFolderId, selectedIds, view, searchQuery and sort. Corresponding callbacks report UI requests. Supplied values remain authoritative, with missing folders resolved to root and stale selections excluded. `defaultFolderId`, `defaultSelectedIds` and `defaultSort` seed the uncontrolled values. A saved sort preference wins over `defaultSort`. |
| ref | FileBrowserHandle targets one instance. Commands return false when unavailable. A true result signals a request and the host still owns any controlled values. `upload(files, folderId?)`, `createFolder(name, parentId?)` and `undo()` follow the same permissions as the built-in controls. `notify(message)` shows a message in the panel. |
| uploadOptions, onUploadRejected | Validate each chooser, drop or paste batch before allocating URLs. Limits apply to accepted files in input order. Directory imports flatten by default. With `allowFolders` and `preserveStructure`, accepted files produce a new, collision-safe directory tree and the import action includes allocated `relativePath` and validated `originalRelativePath` in `uploads` for directory files. Empty directories are omitted. The host owns transfer and validation. |
| mode="picker" | Selection only. Files toggle on activation. Folder names navigate and checkboxes choose folders. Filter by selectionMode and accept. Confirm only eligible visible entries within maxSelection, or cancel with Escape. Escape first closes or clears what is open in the panel, and only an unused Escape reaches the host. |
| `pickerActions` | Opts a picker into `upload` and `createFolder`, which follow `uploadOptions` and report `import` and `create` actions. Other edits, undo and deletion stay unavailable. `openFolder` lets people confirm the open folder while nothing is selected. All files is then reported as an entry with the ID `root`. |
| `onConfirm` | Receives the entries and `{ uploads }`, a map from entry ID to the original `File` for everything added in this picker. Object URLs of confirmed uploads stay valid after the picker unmounts. The host revokes them. |
| Headless edits | `useHeadlessFileBrowser` actions `move`, `copy`, `trash`, `restore`, `tag`, `favorite`, `upload`, `createFolder` and `rename` return `{ accepted }`, with a `message` when there is a reason to show. One edit is accepted per tick. `sort`, `undo` and `redo` return booleans. |
| Card renderers | renderFileCard and renderFolderCard supply non-interactive content inside the original buttons. Folder renderers can use `countKnown` to distinguish an unloaded count from zero. renderFileBadge and renderFileFooter receive an entry. Use uniform heights for virtualized grids. |
| `searchResults` | IDs matched by a server, best first. While a query is active they replace the name search and keep their order until someone picks a sort. The entries must be in `files`. `searchDelay` waits for a pause in typing before `onSearchChange`. |
| `searchScope`, `onSearchScopeChange` | `all` (default) or `folder`, which also covers subfolders. A search inside a folder offers both. |
| `tags` | Replaces the three built-in tags with `{ id, label, color }`. An entry carries one tag ID in `tag`. |
| `recent` | Limits Recent with `limit` (100 by default) and `days`. |
| columns | FileColumn definitions configure list rows. Name stays available for activation. A host may hide, pin, size and reorder columns and provide metadata cells or comparison functions. Column sorting is local and is cleared by the standard sort selector. |
| getPermissions | A false permission blocks its built-in action. If the callback throws, every action on that entry is denied. `add` applies to a folder as a target: create, upload, paste and move into it. The root has no entry and always accepts. Check entire subtrees on delete, restore, move and copy. No built-in UI policy can protect URLs or data already supplied by a host. Enforce access on the service. |
| theme | BrowserTheme sets light and dark colors, font family, radius, density and icon stroke on one instance. CSS variables prefixed with --h2fb- take priority over theme tokens. |
| Theme presets | Pass default, minimal, corporate, soft or monochrome as a theme string or use a preset field with overrides. The dark palette is merged separately. |
| filters, filterValue, onFilterChange, customFilters | Compose inclusive local calendar dates, size in bytes, preview type, tag and custom predicates. Folder navigation stays available. Set filters.manual to pass already filtered entries. |
| shortcuts | Per-instance command bindings. Explicit chords override defaults, false disables a command. Keep focus traversal, dialog and selection keys available. |
| preferences | Opt-in synchronous Storage adapter and panel key. A key change remounts the instance. Save versioned display preferences only. Reset from settings or the ref. |
| itemMenu.groups, itemMenu.placement, itemMenu.width, itemMenu.maxHeight | Ordered action groups after permissions and hidden items. Menus open as non-modal popovers at the pointer, or under the item or actions button for the keyboard shortcut and the button. `placement: "center"` keeps the centered modal dialog, and the actions button keeps it on touch screens. Right-clicking empty space in the file pane opens a folder menu with New folder, Upload, Paste, Select all and the view choices. `width` and `maxHeight` set the popover size in CSS pixels for all of these menus. The panel and viewport still limit it, and taller content scrolls. In the library, New folder and Rename edit the name in place. Custom cards, custom name columns, Organize and the preview use a popover for the name, as do tag and move. The host receives one create or rename action when the name is saved. |
| direction | Default auto, which derives direction from the resolved locale script. Set rtl or ltr to force one. File names use bidi isolation. localeDirection is available from the locales entry. |
| bulkRename | Enable the multi-selection rename preview. Literal replacements and optional numbering preserve extensions by default. Numbers follow the listed order and accept a separator and minimum digits. Reject conflicts and denied entries before one undoable edit or bulkRename action with a names map. |
| lazyFolders | For controlled files, canLoad marks lazy folders. Opening, expanding or choosing one as the source in Organize calls load(folder, signal) once. Merge direct children into files in onLoaded. Moving the folder to Trash and back, a loading status or a disabled period does not repeat the request while loaded children remain in files. Invalidate cached results with datasetKey. Removed folders and unmounted panels discard pending results. |
| pagination | Controlled one-based page, nextCursor, hasMore, loading and optional error. The host replaces files for pages or appends for infinite mode. A scoped onRequest reset starts at page 1. Update page or cursor to acknowledge requests and ignore stale host responses. |
| versionHistory | Resolve a file to host-owned versions and optional preview, download, restore or retry actions. Missing callbacks and denied operations stay hidden. Restore requires edit mode. Return a localized error string for a rejected intent. |
| sharing | Resolve an entry to roles, members and optional link choices. Host receives invite, role, remove and link intents and returns new props or validation errors. Honor share, manageAccess, locked members and per-intent permissions. No invitations or authorizations are performed. |
| transfers | Share one createDropChannel() between trusted panels with unique panelId values. Targets validate source and target IDs using canDrop and receive onDrop. Keyboard Send to uses the same checks. No file data or transfers are serialized. |
| settings.themeEditor | Opt-in preset and accent settings. Use true or supply value and onChange for controlled ThemeChoice overrides. Each field accepts false to hide or "locked" to display without editing. Include themeEditor in custom settings.items. Reset removes editable overrides. Uncontrolled choices can use preferences storage. |
| `settings` | Omit for the original Appearance dialog, pass `false` to remove it or `SettingsOptions` for ordered controls, custom React sections or a replacement body. `SettingsContext` exposes per-instance values, setters and `close()`. The host owns persistence. |
| `sidebar` | `false` removes navigation, the splitter and drawer trigger. A React element replaces sidebar content. `SidebarOptions` selects sections, links, initial width, collapsing, host content, storage usage and the active custom ID. Visibility is independent of file capabilities. |
| `branding` | Optional `Branding`. Pass `{ logo, name }`, a React element, or `false`. A logo can be a URL or React element. Omission keeps the corresponding default. Use `null` to remove one part. |
| `header` | Optional `HeaderOptions` or `false`. Set `search`, `language`, `appearance`, `organize`, `commands` or `history` to false independently. The last two hide header buttons. Use `shortcuts` to configure the corresponding shortcuts. The whole-header switch also hides the fullscreen toggle and keeps the narrow-screen menu beside the path. |
| `height` | Panel height in pixels for a number or a CSS length such as `"60vh"` or `"100%"`. Percentage heights need a sized parent. |
| `compact` | Optional dense layout with a navigation drawer, smaller tiles and no product branding. Defaults to 420px high when enabled. The standard view keeps its original CSS height. |
| `allowFullscreen` | Opt into a native fullscreen button where supported. Expands only this component, switches to the standard layout and retains the current view, search and selection. The browser or the exit button restores the panel. |
| `motionEffect` | Replaces the built-in view transitions. `null` turns all animation off, which is what `motion={false}` on `MotionFileBrowser` does. The built-in effect uses the Web Animations API without a dependency and does nothing where it is missing. Entrances of single elements are CSS animations. On closing, the removed node returns to its parent for about 0.2 seconds with `data-leaving`, `inert` and `aria-hidden`, and plays the same animation in reverse. A custom effect receives the committed layout, location and preview ID. Reduced motion and disabled panels suppress effects. Focus and navigation are synchronous. |
| `sidebar.resizable`, `sidebar.onWidthChange` | Hide the resize handle or observe changes from pointer and keyboard. The stored width is scoped to the instance preferences key. Compact drawers and collapsed rails have no resize handle. |
| `detailsPanel` | Opt into a details region for a single selected file or folder. Options include initial or controlled visibility and a host renderer under the default metadata. |
| `hoverPreview` | Opt into a delayed image preview on mouse hover or keyboard focus. Set a delay in milliseconds or disable focus previews independently. Previews respect host permissions. |
| `viewPreset` | Choose gallery, workspace or columns starting defaults. Saved preferences and explicit view props take precedence over the preset layout. Presets compose with the existing theme. |
| `gestures` | Optional touch long press for the item menu and image pinch with a zoom button. A zoomed image pans by drag, wheel and arrow keys. Preview swipes follow direction and ignore vertical moves, nested media and controls. Pass false to disable swipes too. |
| `selectionScope`, `selectionEntries` | `"dataset"` preserves valid selected IDs across navigation, search and view changes. Paged hosts can supply known off-page entries. Current entries take precedence. Bulk actions operate on both sources and propose the current entries plus any off-page entries they changed. Without `onFileAction`, permanent deletion needs every selected entry in `files`. Removal from both sources or setting deleted removes an item from the selection. Dataset keys reset local selection. |
| `selectionBasket` | Adds a dialog for reviewing, removing and clearing selected IDs. A picker or a browser with the basket enabled can confirm through the host callback. |
| `saveAs` | Adds a host-driven save dialog. Hosts can restrict folders, validate a proposed name, find conflicts and permit explicit replacement. The callback receives the chosen folder, name and optional replacement ID. |
| `copyDetails` | Adds optional text clipboard actions for names, paths and host-supplied links. Respects file copy permissions and exposes selectable text when browser clipboard writes fail. |
| `savedSearches` | Adds a manager for named query and filter presets. An uncontrolled list is optionally saved through the instance preference adapter. Hosts can supply `value` and `onChange` to own the list. |
| `conflicts` | Presents a host-supplied batch of pending conflicts and permitted choices. The host applies ordered decisions and can return a validation message. No choice is applied by default. |
| `slots` | Optional React components replace the header, library toolbar, sidebar or status content. Each receives the public state and actions plus its default content. The status slot retains the live region and gets its status kind. |
| `icons` | Selectively replaces named SVG icons per panel. Host icons receive the SVG sizing, classes and decorative attributes. Button labels and RTL direction handling stay at the UI boundary. |
| `plugins` | Registers per-panel toolbar and item menu actions. When supplied, it takes precedence over the deprecated experimentalPlugins alias. |
| `skeleton` | Opt into placeholders that match the current grid, list or column view during panel or folder loading. Status labels and host slots remain available. |
| `className` | Extra class on the manager root for sizing and theme overrides. |
| `previewHistory` | Defaults to false. Enable on one standalone, page-owning instance to give file preview a single same-URL history entry. Leave off when the host router controls history. Folder visits and edit history remain local. |
| `globalShortcuts`, `showDemoInfo` | Both default to false. The standalone playground enables them. Embedded instances limit shortcuts to their own subtree. |

Branding belongs to one instance and stays independent of translation catalogs. The compact panel suppresses branding until fullscreen restores the regular layout. The controller excludes hidden commands from the palette, clears hidden searches including history replay and exits Organize when a host removes it. Header controls respect the existing fixed-locale and read-only rules. Hiding controls does not restrict host data access.

## Data and commands

Use unique stable IDs. Reserve `root`, `recent`, `stars`, `trash`, `trash:` followed by a folder ID and `tag` followed by digits for built-in views. A top-level item has parent `root`. Nested folders use parent IDs. On mount, a missing or invalid parent is repaired at the root. Cycles are broken at the first back edge in input order. The sidebar renders child branches on expansion. Back and forward restore the search, layout, sort, visible selection and scroll offsets by ID. Dates use Unix milliseconds, sizes use bytes, and tag indices identify review, approved and reference. Treat the URL as a trusted browser-readable source. Imported source URLs are released when no current or historical snapshot references them, or when the manager unmounts.

Both Quick Look and Lightbox use the same renderer. Provide `mime` and byte `size` where available. Known sizes above the `previewLimits` trigger a download fallback before mounting any renderer. The built-in code and PDF readers also bound streamed bytes and cancel reads on unmount. Preview URLs must be browser accessible. Remote text and PDF URLs must permit browser fetches from the host origin. PDFs require an enabled native viewer. Audio and video depend on browser codecs. Code displays as plain UTF-8 text, including Markdown. It covers `text/*`, JSON, XML and YAML MIME types, common text, data, config and source extensions, and files named README, LICENSE, Dockerfile or Makefile. An entry without `url` or `body` shows that no preview content was provided. Custom components should release resources on unmount and call `onError()` on async failures.

1. The controller derives visible entries from the active location, query, sort and language. Search spans active folders unless `searchScope` is `folder`. The folder tree and destination lists are always in name order. Trash remains isolated.
2. Large grids and lists window the rendered files while preserving full-array selection indexes. Grid and rows share a range anchor and the same filtered order with folders first. Columns keep selections on the visible branch and drop IDs that leave it. Search and smart locations use a single pane. The organizer uses files as sources and folders as targets. Right-click, Shift+F10 and the actions button resolve the same IDs. A selected item acts on the group, an unselected item acts alone. Quick Look uses a native modal dialog. The command palette is a non-modal dialog with a backdrop inside its panel, so the host page stays usable. It fits the visible part of the panel and closes when focus leaves it. Both return focus to the trigger when dismissed with Escape or the backdrop. The palette uses Ctrl/⌘+K, file search uses /, and Space on a primary item opens Quick Look. Space on checkboxes still toggles selection. Opening a preview saves the origin and scroll offset. Returning restores that view.
3. Copy and cut use an instance-local clipboard of stable IDs. Paste resolves live entries, collapses overlapping subtrees and rejects transfers into a selected branch. A copy remaps every active descendant ID. Moves preserve IDs. Existing names receive a numbered suffix, before the extension for files and at the end for folders. Names are compared in NFC and are case-sensitive. Renaming and moving keep `date`. Trash groups descendants by deletion root and leaves earlier deletions independent. Restoration falls back to root when a parent is unavailable.
4. Each standalone instance retains up to 50 edit snapshots of entries, location and query. Commands share unchanged entry objects across snapshots. A batch produces a single step, including when some entries were skipped. No-op and rejected commands leave both stacks intact. A successful edit clears redo. Undo and redo exchange the current snapshot with the top of the opposite stack and clear the selection. Navigation history is independent. Reloading the playground resets file state and history.

Controlled replacements preserve visible selection and navigation by ID. Missing locations return to root, except while `status` is `loading`, when the current location is kept. Removed preview items and invalid action targets close. Built-in history and its shortcuts are inactive in controlled mode. Accept local imports synchronously in the change handler to retain their temporary URLs. Hosts that need durable or deferred imports must supply their own URLs.

When embedded in a host form, built-in controls use explicit button types. Local dialog fields use an explicit form owner ID to stay outside the host form. The host receives picker results through callbacks and owns submission.

The host owns data access, authorization and any durable storage. H2 React File Browser provides UI interactions and local file operations. A selected browser file stays local. A preview may read a URL supplied by the host. The library has no storage adapters, upload service or directory synchronization.

[Phase 4](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/4) adds controlled entries, typed callbacks, customizable controls and host-supplied status views. [The example panels](apps/playground/examplePanels.tsx) share a seed and locale while each instance owns its navigation and selection. The host can decline a proposal without changing the displayed files. [Configure](apps/playground/FeatureLab.tsx) demonstrates runtime changes to feature visibility, access modes and dataset identity. The same panel is available in Storybook.

## Styling and localization

The [stylesheet](packages/react/style.css) scopes element selectors to `.h2fb`. Library variables are `--h2fb-bg`, `--h2fb-ink`, `--h2fb-muted`, `--h2fb-line`, `--h2fb-tint`, `--h2fb-hover`, `--h2fb-accent`, `--h2fb-light` and `--h2fb-on-accent`. The library and Organize share these variables. Lightbox shares the library accent and has neutral dark surfaces. Hit areas are at least 24px, and 44px for icon buttons and checkboxes under `(pointer: coarse)`; the 10px resize splitters stay narrow to keep adjacent scrollbars usable, and Safari sizes native menus itself. The height token applies across views. Each manager uses a named inline-size container so nested layout breakpoints follow the component width. The root exposes resolved `data-theme` and `data-motion` attributes. Check custom text, backgrounds and focus indicators together in both color schemes.

```css
.gallery {
  --h2fb-height: 75dvh;
  --h2fb-bg: #f9fbff;
  --h2fb-accent: #186e67;
  --h2fb-light: #e4f6f0;
}
```

The English JSON defines message keys. Locale code handles dates, sizes and plural forms through Intl. Filename collation lives in the core query. File contents and names stay independent of locale. [Adding a language](README.md#add-a-language) covers automatic discovery in the playground.

Large folder grids, sidebar trees and column panes use overscanned windows above 200 visible rows or entries. The logical rows keep stable IDs. Keyboard movement requests a scroll before focusing an off-screen row, and nested column navigation restores focus to its parent row.

## Headless integration

The `/headless` export projects the same navigation, selection, preview intent and edits into a typed snapshot and actions. The host renders its own controls and preview, and owns focus and keyboard handling. Key the host component by dataset when switching independent collections. Controlled actions report requests through the same callbacks as the standard component.

### Layout and typography tokens

Set tokens on the browser root through its `className` or an enclosing CSS scope. Use separate classes to theme adjacent panels.

| CSS property | Surface |
| --- | --- |
| `--h2fb-pane-padding` | Inline padding in the library and loading layout |
| `--h2fb-grid-gap` | Folder and file grid spacing |
| `--h2fb-border-width`, `--h2fb-card-radius` | Folder card borders and radius. Border width also applies to the column frame. |
| `--h2fb-card-shadow`, `--h2fb-card-hover-shadow`, `--h2fb-dialog-shadow` | Folder card, hover and dialog elevations |
| `--h2fb-font`, `--h2fb-font-size`, `--h2fb-letter-spacing` | Root font family, size and tracking |
| `--h2fb-canvas` | Background behind the floating sidebar and file pane in library layouts wider than 890px. Set it to the panel background to blend the canvas into the panels. |

Fixed indices in the virtual sidebar and column rows keep their measured stride. Validate very large font sizes and custom spacing in a narrow embed.

## App Router integration

The independently installed [Next.js example](examples/next-app) imports CSS in the root layout and passes serializable entries from a server page into a client component. The npm build marks the component, motion and headless entry points as client modules so the App Router can server-render the initial markup and hydrate the same panel. The core and locales entries stay callable from server code. Dates render in UTC and stored preferences are ignored until hydration finishes, so both sides produce the same markup.

### React compatibility decision

The package requires React 19. An isolated React 18.3.1 probe can mount the basic UI, but cannot attach `FileBrowser`'s public ref using React 19's ref-as-prop contract. The disabled panel also loses its native `inert` behavior under React 18. The peer range remains `^19.0.0`. Run `node scripts/check-hosts.mjs react18 candidate` to reproduce the compatibility probe against a packed candidate.

[React 19 ref as a prop](https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop)

## Action plugins

The [registration contract](docs/plugins.md) layers panel-local action contributions on the existing toolbar and item menu. Ordered plugin IDs and namespaced keys keep action ownership and placement explicit.
