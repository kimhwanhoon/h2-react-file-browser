# Folio roadmap

Start with the [open issues](https://github.com/kimhwanhoon/folio-react/issues) and [milestone progress](https://github.com/kimhwanhoon/folio-react/milestones?state=all). GitHub tracks current status, ownership and the evidence for completed work. Versions below describe targets, not published packages.

## Working through a milestone

1. Pick an open issue in the earliest active milestone. Check its acceptance criteria and record any blockers in the issue.
2. Link the change to the issue. Include the verification commands and relevant browser evidence.
3. After the change reaches main, close the issue when the acceptance criteria pass. Review the remaining scope before closing a milestone.
4. Keep release and publication decisions with the repository owner.

| Phase | Milestone | Outcome |
| --- | --- | --- |
| 1 | [v0.2.0 · Architecture](https://github.com/kimhwanhoon/folio-react/milestone/1) | Make Folio reusable in another React app and keep the offline playground working. |
| 2 | [v0.3.0 · File management](https://github.com/kimhwanhoon/folio-react/milestone/2) | Support nested folders and safe, keyboard-friendly file operations. |
| 3 | [v0.4.0 · Preview and interaction](https://github.com/kimhwanhoon/folio-react/milestone/3) | Improve navigation and media review across desktop and touch devices. |
| 4 | [v0.5.0 · Data providers](https://github.com/kimhwanhoon/folio-react/milestone/4) | Connect the UI to interchangeable storage backends. |
| 5 | [v0.9.0 · Production readiness](https://github.com/kimhwanhoon/folio-react/milestone/5) | Validate reliability, accessibility, performance and integration boundaries. |
| 6 | [v1.0.0 · Release](https://github.com/kimhwanhoon/folio-react/milestone/6) | Prepare versioned packages, documentation and an explicitly approved release. |

## Phase 1 · Architecture

- [#1 Set up the pnpm workspace and strict TypeScript](https://github.com/kimhwanhoon/folio-react/issues/1)
- [#2 Extract headless file operations and selectors](https://github.com/kimhwanhoon/folio-react/issues/2)
- [#3 Expose FileManager and split the React views](https://github.com/kimhwanhoon/folio-react/issues/3)
- [#4 Package English and Korean localization](https://github.com/kimhwanhoon/folio-react/issues/4)
- [#5 Introduce scoped theme tokens](https://github.com/kimhwanhoon/folio-react/issues/5)
- [#6 Provide development and regression checks](https://github.com/kimhwanhoon/folio-react/issues/6)

**Exit criteria** — A host can render the manager from workspace packages with its own entries, theme and language. The standalone app passes the core tests and desktop and mobile checks.

## Phase 2 · File management

- [#7 Navigate nested folders and history](https://github.com/kimhwanhoon/folio-react/issues/7)
- [#8 Implement clipboard and folder operations](https://github.com/kimhwanhoon/folio-react/issues/8)
- [#9 Extend multi-selection and context actions](https://github.com/kimhwanhoon/folio-react/issues/9)
- [#10 Support multi-step undo and redo](https://github.com/kimhwanhoon/folio-react/issues/10)

**Exit criteria** — A user can navigate nested paths, perform keyboard and pointer operations, and recover from conflicts or unintended edits.

## Phase 3 · Preview and interaction

- [#11 Build column navigation and resizable panes](https://github.com/kimhwanhoon/folio-react/issues/11)
- [#12 Add Quick Look and command palette](https://github.com/kimhwanhoon/folio-react/issues/12)
- [#13 Add media and document preview renderers](https://github.com/kimhwanhoon/folio-react/issues/13)
- [#14 Complete theme and motion options](https://github.com/kimhwanhoon/folio-react/issues/14)

**Exit criteria** — Keyboard, touch and pointer users can navigate, preview and personalize the workspace across supported media types.

## Phase 4 · Data providers

- [#15 Define provider contracts and memory adapter](https://github.com/kimhwanhoon/folio-react/issues/15)
- [#16 Implement REST integration and conflict recovery](https://github.com/kimhwanhoon/folio-react/issues/16)
- [#17 Provide an S3 adapter example](https://github.com/kimhwanhoon/folio-react/issues/17)
- [#18 Provide a Supabase Storage example](https://github.com/kimhwanhoon/folio-react/issues/18)
- [#19 Support local filesystem access](https://github.com/kimhwanhoon/folio-react/issues/19)

**Exit criteria** — The same UI works against interchangeable providers. Each adapter exercises cancellation, access boundaries and failure cases.

## Phase 5 · Production readiness

- [#20 Profile and virtualize large collections](https://github.com/kimhwanhoon/folio-react/issues/20)
- [#21 Manage uploads and partial failures](https://github.com/kimhwanhoon/folio-react/issues/21)
- [#22 Enforce read-only and workspace boundaries](https://github.com/kimhwanhoon/folio-react/issues/22)
- [#23 Audit accessibility and browser coverage](https://github.com/kimhwanhoon/folio-react/issues/23)
- [#24 Verify bundle cost and consumer compatibility](https://github.com/kimhwanhoon/folio-react/issues/24)

**Exit criteria** — Measured performance, accessibility results, integration tests and a package consumer check are available for release review.

## Phase 6 · Release

- [#25 Publishable package metadata and licensing](https://github.com/kimhwanhoon/folio-react/issues/25)
- [#26 Build documentation and interactive examples](https://github.com/kimhwanhoon/folio-react/issues/26)
- [#27 Automate verification and release preparation](https://github.com/kimhwanhoon/folio-react/issues/27)
- [#28 Coordinate the first stable release](https://github.com/kimhwanhoon/folio-react/issues/28)

**Exit criteria** — The approved distribution has documented installation, examples, tested artifacts and a verified release process.
