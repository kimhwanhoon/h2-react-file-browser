# H2 React File Browser roadmap

Start with the [open issues](https://github.com/kimhwanhoon/h2-react-file-browser/issues) and [milestone progress](https://github.com/kimhwanhoon/h2-react-file-browser/milestones?state=all). GitHub tracks current status, ownership and the evidence for completed work. Versions below describe targets, not published packages.

## Product scope

H2 React File Browser is a React UI library. The host supplies file metadata and optional preview sources. The library handles presentation, navigation, selection and local interactions. The host decides whether to persist changes. All examples must run with local data. Storage services, authentication, synchronization and direct filesystem management are outside the project.

## Upcoming releases

### [v1.6.1 · Embedded Form Stability](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/13)

- [#62 Prevent file browser controls from submitting the host form](https://github.com/kimhwanhoon/h2-react-file-browser/issues/62)
- [#63 Make built-in dialogs work inside host forms](https://github.com/kimhwanhoon/h2-react-file-browser/issues/63)

### [v1.7.0 · UI & Motion](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/14)

- [#61 Add premium file browsing transitions with Motion for React](https://github.com/kimhwanhoon/h2-react-file-browser/issues/61)
- [#64 Show layout-aware skeletons during loading](https://github.com/kimhwanhoon/h2-react-file-browser/issues/64)
- [#65 Support a resizable sidebar](https://github.com/kimhwanhoon/h2-react-file-browser/issues/65)
- [#66 Offer an optional file details panel](https://github.com/kimhwanhoon/h2-react-file-browser/issues/66)
- [#67 Add optional hover previews](https://github.com/kimhwanhoon/h2-react-file-browser/issues/67)
- [#68 Add visual presets for file views](https://github.com/kimhwanhoon/h2-react-file-browser/issues/68)
- [#69 Improve mobile file browsing gestures](https://github.com/kimhwanhoon/h2-react-file-browser/issues/69)

### [v1.8.0 · File Management & Scale](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/15)

- [#70 Preserve folder structure in optional directory intake](https://github.com/kimhwanhoon/h2-react-file-browser/issues/70)
- [#71 Allow selection across folders and pages](https://github.com/kimhwanhoon/h2-react-file-browser/issues/71)
- [#72 Display a selection basket across locations](https://github.com/kimhwanhoon/h2-react-file-browser/issues/72)
- [#73 Add a host-driven Save As dialog](https://github.com/kimhwanhoon/h2-react-file-browser/issues/73)
- [#74 Copy selected names, paths and host-supplied links](https://github.com/kimhwanhoon/h2-react-file-browser/issues/74)
- [#75 Save frequently used searches](https://github.com/kimhwanhoon/h2-react-file-browser/issues/75)
- [#76 Provide duplicate and conflict resolution UI](https://github.com/kimhwanhoon/h2-react-file-browser/issues/76)
- [#77 Virtualize large folder lists, sidebar trees and column panes](https://github.com/kimhwanhoon/h2-react-file-browser/issues/77)

### [v1.9.0 · Developer Experience](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/16)

- [#78 Define a headless file browser API](https://github.com/kimhwanhoon/h2-react-file-browser/issues/78)
- [#79 Expose replaceable component slots](https://github.com/kimhwanhoon/h2-react-file-browser/issues/79)
- [#80 Allow host-provided icons](https://github.com/kimhwanhoon/h2-react-file-browser/issues/80)
- [#81 Expand documented CSS theme variables](https://github.com/kimhwanhoon/h2-react-file-browser/issues/81)
- [#82 Add and test a Next.js App Router example](https://github.com/kimhwanhoon/h2-react-file-browser/issues/82)
- [#83 Evaluate React 18 compatibility](https://github.com/kimhwanhoon/h2-react-file-browser/issues/83)
- [#84 Show how to integrate pickers with React Hook Form](https://github.com/kimhwanhoon/h2-react-file-browser/issues/84)
- [#85 Evaluate an extensible plugin API](https://github.com/kimhwanhoon/h2-react-file-browser/issues/85)

### [v2.0.0 · Stable API & Documentation](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/17)

- [#86 Audit and stabilize the public API for v2](https://github.com/kimhwanhoon/h2-react-file-browser/issues/86)
- [#87 Publish an official documentation site](https://github.com/kimhwanhoon/h2-react-file-browser/issues/87)
- [#88 Add a live playground and JSX export](https://github.com/kimhwanhoon/h2-react-file-browser/issues/88)
- [#89 Add a theme builder with copyable configuration](https://github.com/kimhwanhoon/h2-react-file-browser/issues/89)
- [#90 Publish a v2 migration guide and test upgrades](https://github.com/kimhwanhoon/h2-react-file-browser/issues/90)

### [v2.1.0 · Host Integration](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/18)

- [#93 Allow opted-in host actions in read-only file browsers](https://github.com/kimhwanhoon/h2-react-file-browser/issues/93)
- [#94 Support confirmed permanent deletion without Trash](https://github.com/kimhwanhoon/h2-react-file-browser/issues/94)
- [#95 Support host-controlled appearance](https://github.com/kimhwanhoon/h2-react-file-browser/issues/95)

### [v2.1.1 · Pending Permanent Deletion](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/19)

- [#97 Track pending asynchronous permanent deletions per entry](https://github.com/kimhwanhoon/h2-react-file-browser/issues/97)

### [v2.2.0 · Host Feedback & Motion](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/20)

- [#98 Default system theme causes a hydration mismatch under SSR](https://github.com/kimhwanhoon/h2-react-file-browser/issues/98)
- [#99 Use a separate thumbnail source for image cards](https://github.com/kimhwanhoon/h2-react-file-browser/issues/99)
- [#100 Allow opted-in upload and new folder in picker mode](https://github.com/kimhwanhoon/h2-react-file-browser/issues/100)
- [#101 Do not show 0 files for lazy folders that have not loaded](https://github.com/kimhwanhoon/h2-react-file-browser/issues/101)
- [#103 Open file and folder context menus as non-modal popovers](https://github.com/kimhwanhoon/h2-react-file-browser/issues/103)
- [#104 Add depth and interaction motion to the default browser](https://github.com/kimhwanhoon/h2-react-file-browser/issues/104)
- [#107 Float the library panels and slide the view switch](https://github.com/kimhwanhoon/h2-react-file-browser/issues/107)
- [#109 Open a folder menu when right-clicking empty space](https://github.com/kimhwanhoon/h2-react-file-browser/issues/109)
- [#112 Center modal dialogs when the host resets margins](https://github.com/kimhwanhoon/h2-react-file-browser/issues/112)

### [v2.3.0 · QA & Host Integration](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/21)

- [#114 Keep pending deletions out of previews](https://github.com/kimhwanhoon/h2-react-file-browser/issues/114)
- [#115 Anchor the folder actions button menu](https://github.com/kimhwanhoon/h2-react-file-browser/issues/115)
- [#116 Hide unavailable Undo after picker uploads](https://github.com/kimhwanhoon/h2-react-file-browser/issues/116)
- [#117 Ship stylesheet type declarations](https://github.com/kimhwanhoon/h2-react-file-browser/issues/117)
- [#118 Keep canceled menu gestures from blocking host clicks](https://github.com/kimhwanhoon/h2-react-file-browser/issues/118)
- [#119 Distinguish unknown lazy folder counts from zero](https://github.com/kimhwanhoon/h2-react-file-browser/issues/119)
- [#120 Fit context menus in narrow panels](https://github.com/kimhwanhoon/h2-react-file-browser/issues/120)
- [#121 Add header controls for commands and history](https://github.com/kimhwanhoon/h2-react-file-browser/issues/121)
- [#122 Support host-owned file opening](https://github.com/kimhwanhoon/h2-react-file-browser/issues/122)
- [#123 Preserve original directory upload paths](https://github.com/kimhwanhoon/h2-react-file-browser/issues/123)
- [#124 Show the favorite state as an outline or filled star](https://github.com/kimhwanhoon/h2-react-file-browser/issues/124)
- [#125 Match empty states to their context](https://github.com/kimhwanhoon/h2-react-file-browser/issues/125)
- [#126 Hide add actions in Trash and search results](https://github.com/kimhwanhoon/h2-react-file-browser/issues/126)
- [#127 Enlarge small hit areas](https://github.com/kimhwanhoon/h2-react-file-browser/issues/127)
- [#128 Unify the preview accent, toast position and shortcut hints](https://github.com/kimhwanhoon/h2-react-file-browser/issues/128)
- [#132 Replace the lettered folder logo](https://github.com/kimhwanhoon/h2-react-file-browser/issues/132)
- [#134 Open context menus at the pointer in offset panels](https://github.com/kimhwanhoon/h2-react-file-browser/issues/134)

### [v2.4.0 · Naming & Previews](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/22)

- [#137 Support a separate download URL](https://github.com/kimhwanhoon/h2-react-file-browser/issues/137)
- [#138 Hide View all files at the root](https://github.com/kimhwanhoon/h2-react-file-browser/issues/138)
- [#139 Preview common text files and explain missing sources](https://github.com/kimhwanhoon/h2-react-file-browser/issues/139)
- [#140 Set the context popover size through props](https://github.com/kimhwanhoon/h2-react-file-browser/issues/140)
- [#141 Load lazy source folders in Organize](https://github.com/kimhwanhoon/h2-react-file-browser/issues/141)
- [#142 Name folders and files in place](https://github.com/kimhwanhoon/h2-react-file-browser/issues/142)

### [v2.5.0 · Reliability & File Actions](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/23)

- [#145 Item menu closes right after opening under React StrictMode in development](https://github.com/kimhwanhoon/h2-react-file-browser/issues/145)
- [#146 Show more files in the documentation overview demo](https://github.com/kimhwanhoon/h2-react-file-browser/issues/146)
- [#147 Keep the library theme in Organize](https://github.com/kimhwanhoon/h2-react-file-browser/issues/147)
- [#148 Open the command palette inside its panel](https://github.com/kimhwanhoon/h2-react-file-browser/issues/148)
- [#150 Select all in column view also selects every ancestor column](https://github.com/kimhwanhoon/h2-react-file-browser/issues/150)
- [#151 Bulk actions skip selected files from other pages](https://github.com/kimhwanhoon/h2-react-file-browser/issues/151)
- [#152 Marquee selection picks the wrong files when a folder has more than 200 subfolders](https://github.com/kimhwanhoon/h2-react-file-browser/issues/152)
- [#153 Lazy folders reload and duplicate their children](https://github.com/kimhwanhoon/h2-react-file-browser/issues/153)
- [#154 One invalid date blanks the whole host app](https://github.com/kimhwanhoon/h2-react-file-browser/issues/154)
- [#155 Keyboard shortcuts stop working after opening a folder](https://github.com/kimhwanhoon/h2-react-file-browser/issues/155)
- [#156 Escape inside the panel also closes the host modal](https://github.com/kimhwanhoon/h2-react-file-browser/issues/156)
- [#157 Files dropped on a folder are uploaded to the current folder](https://github.com/kimhwanhoon/h2-react-file-browser/issues/157)
- [#158 Drop overlay stays over the panel after a drag leaves it](https://github.com/kimhwanhoon/h2-react-file-browser/issues/158)
- [#159 Video and audio previews do not play under StrictMode in development](https://github.com/kimhwanhoon/h2-react-file-browser/issues/159)
- [#160 Dates cause a hydration mismatch when server and browser time zones differ](https://github.com/kimhwanhoon/h2-react-file-browser/issues/160)
- [#161 Core and locale helpers cannot be called from Next.js server code](https://github.com/kimhwanhoon/h2-react-file-browser/issues/161)
- [#162 Saved preferences break server rendering](https://github.com/kimhwanhoon/h2-react-file-browser/issues/162)
- [#163 Hiding the panel with Activity breaks uploads, media and lazy folders](https://github.com/kimhwanhoon/h2-react-file-browser/issues/163)
- [#164 A refetch with an empty file list sends the user to the root](https://github.com/kimhwanhoon/h2-react-file-browser/issues/164)
- [#165 Enter in some controls submits the host form](https://github.com/kimhwanhoon/h2-react-file-browser/issues/165)
- [#166 Downloading a cross-origin file navigates the host app away](https://github.com/kimhwanhoon/h2-react-file-browser/issues/166)
- [#167 Failures are lost when Save As or Version history closes early](https://github.com/kimhwanhoon/h2-react-file-browser/issues/167)
- [#168 Two headless actions in the same tick lose the first one](https://github.com/kimhwanhoon/h2-react-file-browser/issues/168)
- [#169 Decomposed (NFD) file names are not found by search](https://github.com/kimhwanhoon/h2-react-file-browser/issues/169)
- [#170 Arrow keys and Escape stop working after clicking a text preview](https://github.com/kimhwanhoon/h2-react-file-browser/issues/170)
- [#171 A zoomed image cannot be panned](https://github.com/kimhwanhoon/h2-react-file-browser/issues/171)
- [#172 Row checkboxes cover the sticky header on touch devices](https://github.com/kimhwanhoon/h2-react-file-browser/issues/172)
- [#173 The selection bar covers file details on phones](https://github.com/kimhwanhoon/h2-react-file-browser/issues/173)
- [#174 Delete and search shortcuts miss common keyboards](https://github.com/kimhwanhoon/h2-react-file-browser/issues/174)
- [#175 Unselected files look checked in forced colors mode](https://github.com/kimhwanhoon/h2-react-file-browser/issues/175)
- [#176 The Undo notification disappears while it is hovered or focused](https://github.com/kimhwanhoon/h2-react-file-browser/issues/176)
- [#177 Dropping files while a menu is open is ignored](https://github.com/kimhwanhoon/h2-react-file-browser/issues/177)
- [#178 Uploading resets the sort order and overwrites the saved preference](https://github.com/kimhwanhoon/h2-react-file-browser/issues/178)
- [#179 Tab leaves the folder drawer and reaches covered controls](https://github.com/kimhwanhoon/h2-react-file-browser/issues/179)
- [#180 Copying text from the details panel copies the file instead](https://github.com/kimhwanhoon/h2-react-file-browser/issues/180)
- [#181 Make file naming rules consistent](https://github.com/kimhwanhoon/h2-react-file-browser/issues/181)
- [#182 Correct misleading sizes, counts and dates](https://github.com/kimhwanhoon/h2-react-file-browser/issues/182)
- [#183 Fix file type and folder upload edge cases](https://github.com/kimhwanhoon/h2-react-file-browser/issues/183)
- [#184 Fix small focus, navigation and hit area problems](https://github.com/kimhwanhoon/h2-react-file-browser/issues/184)
- [#185 Keep the layout intact with host CSS resets and scaled parents](https://github.com/kimhwanhoon/h2-react-file-browser/issues/185)
- [#186 Harden small API edge cases](https://github.com/kimhwanhoon/h2-react-file-browser/issues/186)
- [#187 Manage items inside Trash](https://github.com/kimhwanhoon/h2-react-file-browser/issues/187)
- [#188 Extend multi-selection and folder actions](https://github.com/kimhwanhoon/h2-react-file-browser/issues/188)
- [#189 Show file locations in search results](https://github.com/kimhwanhoon/h2-react-file-browser/issues/189)
- [#190 Improve sorting and make Recent and tags configurable](https://github.com/kimhwanhoon/h2-react-file-browser/issues/190)
- [#191 Improve drag targets and the Move dialog](https://github.com/kimhwanhoon/h2-react-file-browser/issues/191)
- [#192 Improve upload feedback and metadata](https://github.com/kimhwanhoon/h2-react-file-browser/issues/192)
- [#193 Add separators and padding to bulk rename numbering](https://github.com/kimhwanhoon/h2-react-file-browser/issues/193)
- [#194 Allow host previews for more file types and sizes](https://github.com/kimhwanhoon/h2-react-file-browser/issues/194)
- [#195 Improve preview loading, retry and thumbnails](https://github.com/kimhwanhoon/h2-react-file-browser/issues/195)
- [#196 Show pending and failed states for rename, move and trash](https://github.com/kimhwanhoon/h2-react-file-browser/issues/196)
- [#197 Support server-side search results without local filtering](https://github.com/kimhwanhoon/h2-react-file-browser/issues/197)
- [#198 Support hosts that load one folder at a time](https://github.com/kimhwanhoon/h2-react-file-browser/issues/198)
- [#199 New folder and Upload in Recent, Favorites and tag views silently use the root](https://github.com/kimhwanhoon/h2-react-file-browser/issues/199)
- [#200 Add missing file actions to the headless API and ref](https://github.com/kimhwanhoon/h2-react-file-browser/issues/200)
- [#201 Improve the folder picker and picker uploads](https://github.com/kimhwanhoon/h2-react-file-browser/issues/201)
- [#202 Add a permission for adding content to a folder](https://github.com/kimhwanhoon/h2-react-file-browser/issues/202)
- [#203 Contain errors from host render functions](https://github.com/kimhwanhoon/h2-react-file-browser/issues/203)
- [#204 Match regional locales to built-in languages](https://github.com/kimhwanhoon/h2-react-file-browser/issues/204)
- [#205 Make keyboard shortcuts work inside Shadow DOM](https://github.com/kimhwanhoon/h2-react-file-browser/issues/205)
- [#206 Add a default export condition for Jest and require](https://github.com/kimhwanhoon/h2-react-file-browser/issues/206)
- [#207 Support arrow-key navigation in small folders](https://github.com/kimhwanhoon/h2-react-file-browser/issues/207)
- [#208 Announce search results and folder changes](https://github.com/kimhwanhoon/h2-react-file-browser/issues/208)
- [#209 Collapse long breadcrumb paths](https://github.com/kimhwanhoon/h2-react-file-browser/issues/209)
- [#210 Keep Organize and the Move list fast with thousands of folders](https://github.com/kimhwanhoon/h2-react-file-browser/issues/210)

### v2.6.0 · Motion

- [#223 Animate previews, entrances and closing in the standard FileBrowser](https://github.com/kimhwanhoon/h2-react-file-browser/pull/223)

## [v1.3.0 · Integration & Productivity](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/9)

Make file selection, navigation, presentation, access rules and local intake adaptable to an embedded React host.

- [#38 Add file and folder picker mode](https://github.com/kimhwanhoon/h2-react-file-browser/issues/38)
- [#39 Expose controlled browser state](https://github.com/kimhwanhoon/h2-react-file-browser/issues/39)
- [#40 Expose an imperative navigation API](https://github.com/kimhwanhoon/h2-react-file-browser/issues/40)
- [#41 Support custom list columns and metadata](https://github.com/kimhwanhoon/h2-react-file-browser/issues/41)
- [#42 Customize file and folder cards](https://github.com/kimhwanhoon/h2-react-file-browser/issues/42)
- [#43 Apply per-entry permissions to built-in actions](https://github.com/kimhwanhoon/h2-react-file-browser/issues/43)
- [#44 Validate local uploads and drops](https://github.com/kimhwanhoon/h2-react-file-browser/issues/44)

## [v1.4.0 · Design & Personalization](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/10)

Expand theming, discovery, personalization and internationalization without changing existing defaults.

- [#45 Expose typed theme customization](https://github.com/kimhwanhoon/h2-react-file-browser/issues/45)
- [#46 Ship optional design presets](https://github.com/kimhwanhoon/h2-react-file-browser/issues/46)
- [#47 Add advanced search and filter controls](https://github.com/kimhwanhoon/h2-react-file-browser/issues/47)
- [#48 Configure keyboard shortcuts](https://github.com/kimhwanhoon/h2-react-file-browser/issues/48)
- [#49 Persist user preferences through a host adapter](https://github.com/kimhwanhoon/h2-react-file-browser/issues/49)
- [#50 Extend the context menu](https://github.com/kimhwanhoon/h2-react-file-browser/issues/50)
- [#51 Support right-to-left layouts](https://github.com/kimhwanhoon/h2-react-file-browser/issues/51)

## [v1.5.0 · Advanced File Management](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/11)

Offer scalable host-driven data flows and advanced file interactions while keeping the library UI-only.

- [#52 Add bulk rename with preview](https://github.com/kimhwanhoon/h2-react-file-browser/issues/52)
- [#53 Support lazy folder expansion](https://github.com/kimhwanhoon/h2-react-file-browser/issues/53)
- [#54 Support external pagination and infinite scrolling](https://github.com/kimhwanhoon/h2-react-file-browser/issues/54)
- [#55 Show file version history](https://github.com/kimhwanhoon/h2-react-file-browser/issues/55)
- [#56 Add sharing and access management UI](https://github.com/kimhwanhoon/h2-react-file-browser/issues/56)
- [#57 Support custom drag-and-drop targets](https://github.com/kimhwanhoon/h2-react-file-browser/issues/57)

## [v1.6.0 · Languages & Themes](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/12)

Load additional languages on demand, follow the active writing direction and let users personalize colors within a single panel.

- [#58 Expand built-in language packs](https://github.com/kimhwanhoon/h2-react-file-browser/issues/58)
- [#59 Arabic localization and automatic direction switching](https://github.com/kimhwanhoon/h2-react-file-browser/issues/59)
- [#60 Primary colors and themes in Settings](https://github.com/kimhwanhoon/h2-react-file-browser/issues/60)

## [v1.2.0 · Sidebar, settings and preview navigation](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/8)

- [#34 Sidebar customization](https://github.com/kimhwanhoon/h2-react-file-browser/issues/34)
- [#35 Built-in preferences and custom settings sections](https://github.com/kimhwanhoon/h2-react-file-browser/issues/35)
- [#36 Back navigation from file preview](https://github.com/kimhwanhoon/h2-react-file-browser/issues/36)
- [#37 npm workspaces and verification](https://github.com/kimhwanhoon/h2-react-file-browser/issues/37)

## Working through a milestone

1. Pick an open issue in the earliest active milestone. Check its acceptance criteria and record any blockers in the issue.
2. Link the change to the issue. Include the verification commands and relevant browser evidence.
3. After the change reaches main, close the issue when the acceptance criteria pass. Review the remaining scope before closing a milestone.
4. Keep release and publication decisions with the repository owner.

| Phase | Milestone | Outcome |
| --- | --- | --- |
| 1 | [v0.2.0 · Architecture](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/1) | Make H2 React File Browser reusable in another React app and keep the offline playground working. |
| 2 | [v0.3.0 · File management](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/2) | Support nested folders and safe, keyboard-friendly file operations. |
| 3 | [v0.4.0 · Preview and interaction](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/3) | Improve navigation and media review across desktop and touch devices. |
| 4 | [v0.5.0 · React component API](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/4) | Let React hosts control entries, handle user actions and customize UI components. |
| 5 | [v0.9.0 · Production readiness](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/5) | Validate reliability, accessibility, performance and integration boundaries. |
| 6 | [v1.0.0 · Release](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/6) | Make file features configurable, document usage and prepare public MIT distribution on npm. |

## After 1.0

- [v1.1.0 · Branding and header customization](https://github.com/kimhwanhoon/h2-react-file-browser/milestone/7) tracks [#33](https://github.com/kimhwanhoon/h2-react-file-browser/issues/33). Hosts can replace the logo and name, supply a React element, or hide individual controls and the entire header.

## Phase 1 · Architecture

- [#1 Set up the original workspace and strict TypeScript](https://github.com/kimhwanhoon/h2-react-file-browser/issues/1)
- [#2 Extract headless file operations and selectors](https://github.com/kimhwanhoon/h2-react-file-browser/issues/2)
- [#3 Expose FileBrowser and split the React views](https://github.com/kimhwanhoon/h2-react-file-browser/issues/3)
- [#4 Package English and Korean localization](https://github.com/kimhwanhoon/h2-react-file-browser/issues/4)
- [#5 Introduce scoped theme tokens](https://github.com/kimhwanhoon/h2-react-file-browser/issues/5)
- [#6 Provide development and regression checks](https://github.com/kimhwanhoon/h2-react-file-browser/issues/6)

**Exit criteria** — A host can render the manager from workspace packages with its own entries, theme and language. The standalone app passes the core tests and desktop and mobile checks.

## Phase 2 · File management

- [#7 Navigate nested folders and history](https://github.com/kimhwanhoon/h2-react-file-browser/issues/7)
- [#8 Implement clipboard and folder operations](https://github.com/kimhwanhoon/h2-react-file-browser/issues/8)
- [#9 Extend multi-selection and context actions](https://github.com/kimhwanhoon/h2-react-file-browser/issues/9)
- [#10 Support multi-step undo and redo](https://github.com/kimhwanhoon/h2-react-file-browser/issues/10)

**Exit criteria** — A user can navigate nested paths, perform keyboard and pointer operations, and recover from conflicts or unintended edits.

## Phase 3 · Preview and interaction

- [#11 Build column navigation and resizable panes](https://github.com/kimhwanhoon/h2-react-file-browser/issues/11)
- [#12 Add Quick Look and command palette](https://github.com/kimhwanhoon/h2-react-file-browser/issues/12)
- [#13 Add media and document preview renderers](https://github.com/kimhwanhoon/h2-react-file-browser/issues/13)
- [#14 Complete theme and motion options](https://github.com/kimhwanhoon/h2-react-file-browser/issues/14)

**Exit criteria** — Keyboard, touch and pointer users can navigate, preview and personalize the workspace across supported media types.

## Phase 4 · React component API

- [#15 Support controlled file lists alongside initialFiles](https://github.com/kimhwanhoon/h2-react-file-browser/issues/15)
- [#16 Expose typed file action callbacks](https://github.com/kimhwanhoon/h2-react-file-browser/issues/16)
- [#17 Customize toolbars and item menus](https://github.com/kimhwanhoon/h2-react-file-browser/issues/17)
- [#18 Customize empty, loading and error states](https://github.com/kimhwanhoon/h2-react-file-browser/issues/18)
- [#19 Demonstrate controlled and standalone React usage](https://github.com/kimhwanhoon/h2-react-file-browser/issues/19)

**Exit criteria** — Standalone and controlled examples run offline. A React host can own entries, handle actions and customize menus and status views using props and callbacks.

## Phase 5 · Production readiness

- [#20 Profile and virtualize large collections](https://github.com/kimhwanhoon/h2-react-file-browser/issues/20)
- [#21 Display host-supplied file progress and failures](https://github.com/kimhwanhoon/h2-react-file-browser/issues/21)
- [#22 Respect read-only UI and isolate manager instances](https://github.com/kimhwanhoon/h2-react-file-browser/issues/22)
- [#23 Audit accessibility and browser coverage](https://github.com/kimhwanhoon/h2-react-file-browser/issues/23)
- [#24 Verify bundle cost and consumer compatibility](https://github.com/kimhwanhoon/h2-react-file-browser/issues/24)

**Exit criteria** — Measured performance, accessibility results, integration tests and a package consumer check are available for release review.

## Phase 6 · Release

- [#29 Configure stars, tags, colors and trash/restore through React props](https://github.com/kimhwanhoon/h2-react-file-browser/issues/29)
- [#25 Publishable package metadata and licensing](https://github.com/kimhwanhoon/h2-react-file-browser/issues/25)
- [#26 Build documentation and interactive examples](https://github.com/kimhwanhoon/h2-react-file-browser/issues/26)
- [#27 Automate verification and release preparation](https://github.com/kimhwanhoon/h2-react-file-browser/issues/27)
- [#30 Rebrand as H2 React File Browser and verify one npm package](https://github.com/kimhwanhoon/h2-react-file-browser/issues/30)
- [#31 Compact panels and fullscreen in React hosts](https://github.com/kimhwanhoon/h2-react-file-browser/issues/31)
- [#28 Coordinate the first stable release](https://github.com/kimhwanhoon/h2-react-file-browser/issues/28)

**Exit criteria** — Hosts can hide unsupported features independently. Examples cover these switches and the existing [read-only mode](https://github.com/kimhwanhoon/h2-react-file-browser/issues/22). Confirm ownership and third-party rights, add the MIT LICENSE and prepare the public repository. Complete the implementation, documentation and release checks before publishing to npm. Verify anonymous GitHub access and a clean install from the registry as part of [#28](https://github.com/kimhwanhoon/h2-react-file-browser/issues/28).
