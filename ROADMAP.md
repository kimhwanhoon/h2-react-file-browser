# H2 React File Browser roadmap

Start with the [open issues](https://github.com/kimhwanhoon/h2-react-file-browser/issues) and [milestone progress](https://github.com/kimhwanhoon/h2-react-file-browser/milestones?state=all). GitHub tracks current status, ownership and the evidence for completed work. Versions below describe targets, not published packages.

## Product scope

H2 React File Browser is a React UI library. The host supplies file metadata and optional preview sources. The library handles presentation, navigation, selection and local interactions. The host decides whether to persist changes. All examples must run with local data. Storage services, authentication, synchronization and direct filesystem management are outside the project.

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
