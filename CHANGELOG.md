# Changelog

## 2.6.0

### Check when upgrading

No import or prop changes. These behaviors differ from 2.5.0:

- `FileBrowser` animates by default. Before, only `MotionFileBrowser` animated previews. Set `motionEffect={null}` to turn all of it off.
- A closed preview, dialog or panel stays in the page for about 0.2 seconds. Browser tests that count elements right after closing should skip `[data-leaving]` or wait.

### Changes

- Animate previews in the standard `FileBrowser`. A picture grows from its thumbnail and returns to it, without stretching. Text, PDF, video and audio files grow out of their card.
- Add short entrances to dialogs, the folder drawer, details, columns, the selection bar, hover previews and nested folders, and a pulse to loading placeholders. Opening a folder moves only its content, not the whole pane.
- Close previews, dialogs, menus, the drawer, side panels, columns, bars and messages with the same motion in reverse. A closed surface stays in the page for about 0.2 seconds, marked `data-leaving`, `inert` and `aria-hidden`.
- Turn off every animation with `motion={false}` on `MotionFileBrowser` or `motionEffect={null}`. Device and panel reduced-motion settings still apply.
- Remove the bundled Motion library. The `/motion` entry stays.
- Slide the view switch in the right direction in compact right-to-left panels.

## 2.5.0

### Check when upgrading

No import or required prop changes. These behaviors differ from 2.4.0:

- `Sort` has three more values: `oldest`, `name-desc` and `smallest`. Extend exhaustive `switch` statements and stored-value checks.
- People can delete trashed items for good. Set `features.emptyTrash` to `false` when the host must keep them.
- `onFolderChange` can report `trash:<id>` for a folder opened inside Trash.
- When `onFileAction` returns a promise, controlled entries show as saving until it settles. A second edit of the same entry is refused until then.
- `getPermissions` denies every action on an entry when it throws.
- New folder and Upload are hidden in Recent, Favorites, tags and Trash.
- The language menu lists eight languages instead of two, and `onLocaleChange` can report any of them. Set `header={{ language: false }}` or a fixed `locale` to keep one language.
- `direction` defaults to `auto`, so Arabic and other right-to-left locales mirror the panel. Set `direction="ltr"` to keep the old layout.
- The component is about 101 kB gzipped, up from 68 kB. The six added languages account for 21 kB.
- Release the object URLs of uploads passed to the picker's `onConfirm`. They now stay valid after the picker closes.

### Changes

- Include Japanese, Simplified Chinese, Spanish, French, German and Arabic in the main bundle, next to English and Korean. Their separate imports still work.
- Limit Select all and Shift ranges in column view to one folder. They no longer reach files in ancestor columns (#150).
- Include selected entries from other pages in bulk actions with `selectionScope="dataset"` and `selectionEntries`. `nextFiles` can now contain changed entries from other pages (#151).
- Select the folders under the marquee when a folder has more than 200 subfolders (#152).
- Load lazy children once when a folder is restored from Trash or the browser was loading or disabled in between (#153).
- Show a blank date for an invalid `date` and accept a missing `name` instead of failing to render (#154).
- Keep focus in the panel when the focused control disappears, for example after opening a folder. Cut, open and paste now works without another click (#155).
- Consume Escape when it closes or clears something in the panel, so a host modal stays open. In a picker without `onCancel`, Escape reaches the host once nothing is selected (#156).
- Add files dropped on a folder card, column row or sidebar folder to that folder (#157).
- Remove the drop overlay when a drag leaves the panel (#158).
- Play video and audio previews under React StrictMode in development (#159).
- Hydrate dates in UTC and then switch to the visitor's time zone, so server and browser markup match (#160).
- Call `core` and `locales` helpers from server code. Only the component entries are marked `"use client"` (#161).
- Read `preferences` after hydration. `storage` is optional and defaults to `localStorage`, which works with server rendering (#162).
- Keep uploads, media and pending lazy folders when React `Activity` hides and shows the panel (#163).
- Keep the open folder while `status` is `loading`, even when `files` is empty (#164).
- Keep Enter in the palette, sliders and settings from submitting the host form (#165).
- Open downloads from another origin in a new tab, so the host app stays open (#166).
- Report a failed save, restore, sharing change or conflict decision in a notification when its dialog was closed early (#167).
- Apply several headless selection changes from one event. A second edit in the same tick returns `accepted: false` instead of replacing the first (#168).
- Find decomposed (NFD) names in search and duplicate checks. Stored names do not change (#169).
- Keep the keyboard in the preview after a click inside a text file (#170).
- Pan a zoomed image with the mouse, one finger, the wheel or the arrow keys (#171).
- Keep "Select all" above the rows on touch devices, and let phone details scroll above the selection bar (#172, #173).
- Trash with the delete key of a Mac keyboard. Symbols such as `/` work on layouts that need Shift, and letter shortcuts work on non-Latin layouts (#174).
- Show a check mark only on selected files in forced colors mode (#175).
- Keep a notification while it is hovered or focused (#176).
- Accept dropped files while a menu is open (#177).
- Keep the sort order after an upload and scroll to the new file (#178).
- Keep Tab inside the open folder drawer (#179).
- Copy highlighted text instead of the selected files (#180).
- Number folder copies at the end, as in `Release v1.2 (2)`. Refuse `.`, `..`, slashes, backslashes and control characters in every rename field. Say why a name was dropped after a click elsewhere (#181).
- Show GB and TB, a dash for an unknown size and the item count of folders in Trash. Renaming keeps the modified date (#182).
- Match `accept` without MIME parameters and open `.ts` files as text (#183).
- Return to the trashed folder on undo, keep focus in the Sharing dialog, scroll long preview lines with the arrow keys and give breadcrumbs a 24px hit area (#184).
- Keep heading weight, hidden inputs and menu positions intact under host resets, transforms and `zoom` (#185).
- Store the first change after a preference reset, ignore invalid translation keys, apply edits when a host callback throws and fix TS1543 under NodeNext (#186).
- Name each rejected upload and its reason, upload files pasted into the panel and keep their modified date (#192).
- Set a separator and minimum digits in bulk rename, and number items in the listed order (#193).
- Preview other types with `renderers.other`, change size limits with `previewLimits` and add credentials with `previewRequest` (#194).
- Retry a failed preview, show progress while an image loads and use `thumbnailUrl` for every type and in hover previews (#195).
- Hide New folder and Upload in Recent, Favorites, tags and Trash, where new items would not appear (#199).
- Contain errors thrown by host render functions, slots and plugins. A throwing `getPermissions` denies every action on that entry (#203).
- Accept regional locales such as `en-GB` and keep the region in dates and sizes (#204).
- Work inside a shadow root and an iframe portal (#205).
- Resolve the package with `require` in Jest and other tools that skip the `import` condition (#206).
- Announce search results and the open folder to screen readers (#208).
- Open folders inside Trash, restore a single file from them, delete trashed items for good and empty the Trash. Hosts that must keep trashed files set `features.emptyTrash` to `false` (#187).
- Change favorites and tags of several files and folders, set folder colors, see the total size of a selection and download it through `onDownload`. Delete stays visible when one entry is protected and says which (#188).
- Add the `add` permission for folders that must not receive entries by create, upload, paste or move (#202).
- Show the folder of each search result, open it with **Show in folder** and search only the open folder (#189).
- Sort in both directions, also with the headers of the default list. `Sort` gains `oldest`, `name-desc` and `smallest`. The folder tree and destination lists are in name order (#190).
- List the 100 latest files in Recent and change that with `recent`. Define your own tags with `tags` (#190).
- Drop entries on the path, All files and empty column space, copy with Alt or Ctrl, and hold over a closed folder to open it. The Move list has a filter and leaves out the folder being moved (#191).
- Show server search results as they are with `searchResults`, and wait for a pause in typing with `searchDelay` (#197).
- Show entries as saving while the promise from `onFileAction` is pending, report a rejected one and refuse a second edit of the same entry until then. Merge overlapping requests with `applyFileAction` (#196).
- Keep cut and copied entries when their folder is no longer in `files`. Entries without their folder keep the host's `parent` and `name` in `nextFiles`, and development builds warn about them (#198).
- Move, copy, trash, restore, tag, favorite, upload, sort, undo and redo from the headless API. The ref gains `upload`, `createFolder`, `undo` and `notify`. Start with `defaultFolderId`, `defaultSort` and `defaultSelectedIds` (#200).
- Choose the open folder or All files in a folder picker with `pickerActions.openFolder`. `onConfirm` also receives the uploaded `File` objects, and their object URLs stay valid after the picker closes (#201).
- Follow the last of several `navigateTo` calls made before the panel renders. Returning to the current folder was ignored.
- Move between files with the arrow keys, Home and End at every folder size. Each list has one entry in the Tab order, with its checkbox and menu (#207).
- Collapse the middle of a long path into a menu instead of wrapping it onto more lines (#209).
- Mount only the visible target cards in Organize and rows in the Move list above 200 folders (#210).
- Keep the library theme in Organize. It no longer switches to a separate green palette (#147).
- Open the command palette inside its panel instead of over the whole page. The host page stays usable, and the list shrinks to fit short panels (#148).
- Keep menus and other popovers open under React StrictMode in development (#145).
- Show more files in the documentation overview demo, sized to the viewport (#146).

## 2.4.0

- Preview more text files as source, including Markdown variants, data and config files, `README` and `Dockerfile`. Say when no preview content was provided, and suggest a download only when one is available (#139).
- Use an optional `Entry.downloadUrl` for the built-in download links, falling back to `url` (#137).
- Set the context popover size with `itemMenu.width` and `itemMenu.maxHeight` (#140).
- Hide View all files when All files is already open, and point to the source menu in Organize (#138).
- Load a lazy folder chosen as the source in Organize, with the same loading, error and retry states as the library (#141).
- Name new folders and rename items in place in the library. Elsewhere, name, tag and move open as popovers instead of centered dialogs (#142).

## 2.3.0

- Replace the lettered folder logo with a path mark: two slashes on a dark tile. `logo.svg` keeps its path and is now square (#132).
- Keep files out of preview navigation while permanent deletion is pending (#114).
- Anchor desktop folder actions to their button, preserve host clicks after canceled menu presses and fit menus into narrow panels (#115, #118, #120).
- Hide the Undo button after partially rejected picker uploads (#116).
- Ship declarations for the stylesheet import (#117).
- Distinguish unloaded lazy folder counts from zero in built-in and custom cards (#119).
- Let hosts hide header commands and history controls independently (#121).
- Let hosts handle file activation through `fileOpenMode="host"` (#122).
- Include the original directory path alongside the allocated upload path (#123).
- Show an outline star in the preview for files that are not favorites (#124).
- Match empty states to their context: Upload in empty folders and Clear search without matches (#125).
- Leave New folder and Upload out of Trash and search results (#126).
- Enlarge small hit areas to 24px, and to 44px for icon buttons and checkboxes on touch screens (#127).
- Use the library accent in the preview, lower the toast below the last row and enlarge shortcut hints (#128).
- Open context menus at the pointer when the panel is offset from the viewport corner (#134).

## 2.2.0

- Leave the item count blank on lazy folders whose children have not loaded, instead of showing 0 (#101).
- Hydrate the default system theme without a server mismatch. The panel renders light on the server and applies the device scheme after mount (#98).
- Load an optional `thumbnailUrl` for image cards so grids do not download originals. Position the custom icon box so host images can fill it (#99).
- Let pickers opt into upload and folder creation with `pickerActions` (#100).
- Lift cards and folders on hover, scale buttons while pressed and stagger the entrance of grids and lists. Reduced motion settings turn the effects off (#104).
- Float the sidebar and file pane on a tinted canvas in wide library layouts and slide the view switch to the chosen view. Override the canvas with `--h2fb-canvas` (#107).
- Open file and folder menus as non-modal popovers at the pointer or under the invoking control, and open a folder menu when right-clicking empty space (#103, #109).
- Keep modal dialogs centered when the host resets margins, as Tailwind's preflight does (#112).

## 2.1.1

- Track asynchronous permanent deletions in controlled browsers. Only affected entries dim and become unavailable while the host request runs. Fulfillment and rejection clear the pending state (#97).

## 2.1.0

- Let individual host toolbar and item menu actions opt into read-only browsers (#93).
- Add confirmed permanent deletion for file sources without a Trash location, including a distinct controlled delete proposal (#94).
- Let the host control light mode, dark mode and reduced motion without remounting the panel (#95).

## 2.0.0

- Stabilize the headless controller and action plugin APIs. Use `plugins` and `FileBrowserPlugin` for new integrations. The v1 plugin aliases remain supported (#86).
- Publish official, searchable installation guides, API reference, examples and release history (#87).
- Try embedded and read-only panels or Arabic RTL in the live playground and copy a React example (#88).
- Preview a color and preset in light, dark and compact panels and copy the theme props (#89).
- Follow the v1.9-to-v2 migration guide and verify a clean host upgrade (#90).

## 1.9.0

- Prototype a typed headless controller for host-rendered navigation, selection, previews and edit proposals (#78).
- Replace the header, toolbar, sidebar or status content, supply SVG icons and customize layout and typography with CSS tokens (#79, #80, #81).
- Add an independently verified Next.js App Router example and a React Hook Form attachment picker. Keep React 19 as the supported peer after verifying React 18 limitations (#82, #83, #84).
- Prototype panel-local toolbar and item menu plugins with deterministic ordering and namespaced IDs (#85).

## 1.8.0

- Optionally preserve directory structure during import and return collision-safe relative paths to the host (#70).
- Keep selection across folders and remote pages and review it in an accessible selection basket (#71, #72).
- Add host-driven Save As, permission-aware text clipboard actions and named searches with optional persistence (#73, #74, #75).
- Review host-supplied duplicate and conflict decisions before applying them (#76).
- Window large folder grids, sidebar trees and column panes with keyboard navigation and drag targets (#77).

## 1.7.0

- Opt into Motion transitions from `h2-react-file-browser/motion`. Open a thumbnail and return to it with a short image transition, including direction-aware folder navigation and reduced-motion support (#61).
- Show layout-aware loading placeholders for the browser and lazy folders (#64).
- Control sidebar resize availability and observe width changes (#65).
- Show selected file metadata with an optional host renderer and delayed image previews on mouse hover or keyboard focus (#66, #67).
- Start with Gallery, Workspace or Columns view defaults and add optional touch gestures for item menus and image zoom (#68, #69).

## 1.6.1

- File, navigation and picker buttons stay local when the browser is mounted inside an application form. Pressing Enter in search keeps the current search without submitting the host form (#62).
- Create, rename, bulk rename, filters and invitations validate and apply inside the file browser. Use picker callbacks to store attachments in a host form (#63).

## 1.6.0

- Import Japanese, Simplified Chinese, Spanish, French and German independently from the same package. English and Korean remain in the default bundle (#58).
- Load Arabic and set `direction="auto"` to follow the selected language. Arabic includes localized numbers, plural forms and support for mixed-direction file names (#59).
- Enable `settings={{ themeEditor: true }}` for preset and primary color controls, light and dark previews, and a reset to host defaults. Hosts can control, hide, lock or persist choices (#60).
- Try **Languages** in the standalone examples. English and left-to-right layout remain the defaults. Exhaustive TypeScript switches over `BuiltInSetting` should handle `"themeEditor"`.

## 1.5.0

- Preview bulk renames, detect collisions and apply a selection as one operation (#52).
- Load children on demand with cancellation and retry. Control paging and infinite scrolling in the host (#53, #54).
- Present file versions, sharing roles and link options. Your app handles each requested action (#55, #56).
- Connect panels to validated drag and keyboard destinations with a shared drop channel (#57).
- Try **Advanced** in the standalone examples. The new props are optional. Exhaustive TypeScript switches over FileAction or ItemMenuAction should handle the new bulkRename action and versions and sharing menu IDs.

## 1.4.0

- Style each panel with typed theme options and five light and dark presets (#45, #46).
- Filter files by type, dates, size, tags and custom rules. Supply controlled results when the app handles filtering (#47).
- Remap shortcuts and opt in to a host storage adapter for display preferences (#48, #49).
- Group context actions and open them at the pointer or from the keyboard (#50).
- Mirror layouts and navigation independently of the language with `direction="rtl"` (#51).
- Explore **Personalize** in the standalone examples. Existing integrations can upgrade without changing props. No new dependencies are required.

## 1.3.0

- Pick files, folders or both with single or multiple selection, type filters, a limit and explicit confirmation.
- Control the folder, selected IDs, view, query and sort independently. Use a typed ref for navigation, preview and selection.
- Render metadata in resizable, reorderable list columns. Add custom file and folder content, badges and footers.
- Restrict built-in actions by entry and validate local files from the chooser and drag-and-drop before creating object URLs.
- Try **Picker** and **Team files** in the standalone examples. Existing integrations can upgrade without changing props.

## 1.2.0

- Configure the sidebar with ordered sections, custom actions, an icon rail, host-provided storage usage and optional top and bottom content. Hide it with `sidebar={false}` or pass a React element.
- Choose built-in settings, add React sections or render a custom settings body. Try the **Workspace** sidebar in **Configure** to toggle storage usage in the Settings dialog.
- No migration is required. Omitting `sidebar` and `settings` preserves the existing sidebar and Appearance panel.
- Enable `previewHistory` on a standalone page to close a file preview with browser Back. The playground opts in. Existing embedded instances keep their host history.
- Use `npm ci` and `npm run dev` for local development.

## 1.1.0

- Set `branding` to replace the logo or title, render a custom React element, or hide branding. Omitted values keep their defaults.
- Set `header` to hide search, language, appearance or Organize independently, or remove the header. Narrow panels keep their folder menu in the file list.
- Try both options in the offline Configure example. Existing apps need no migration.

## 1.0.1

The GitHub and npm guides now show the file grid, compact panel, dark preview, batch moves and Korean read-only list. Screenshots load from GitHub and stay outside the package archive. The runtime, styles and public API are unchanged.

## 1.0.0

First stable release of [h2-react-file-browser on npm](https://www.npmjs.com/package/h2-react-file-browser/v/1.0.0). Download offline demos from the [GitHub release](https://github.com/kimhwanhoon/h2-react-file-browser/releases/tag/v1.0.0).

- Embed a compact panel with a custom height and optional native fullscreen controls.
- Browse local entries in grid, list and column views with keyboard selection, windowed rows, image and document previews.
- Organize files with clipboard operations, undo and redo or supply controlled React state and typed actions.
- Configure favorites, tags, colors, trash, read-only mode, appearance, custom commands and upload progress separately.
- Use English or Korean and extend the catalogs. Compare offline examples and explore six Storybook stories.
- Ship ESM, TypeScript declarations and the stylesheet with React 19 as a peer. H2 React File Browser code is MIT licensed.

### Migration from the workspace preview

Install only `h2-react-file-browser`. Replace the previous component and props type with `FileBrowser` and `FileBrowserProps`. Import `h2-react-file-browser/style.css` once. Remove overrides for the previous core and translation packages. Their APIs are available through the `/core` and `/locales` subpaths. Update custom CSS tokens to the `--h2fb-` prefix and root selectors to `.h2fb`. The demo starts fresh with the `h2fb.locale` and `h2fb.appearance` preference keys. All optional features remain enabled by default. Keep IDs stable for a collection. Supply a new datasetKey for an unrelated collection. No server migration is involved.
