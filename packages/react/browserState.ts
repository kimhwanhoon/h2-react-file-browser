import { sorts, type Entry, type Sort } from "@h2-internal/core";
import type { useFileBrowser } from "./controller";
import type { ManagerStatus } from "./StatusView";

export interface HeadlessFileBrowserState {
  readonly entries: readonly Entry[];
  readonly selectedIds: readonly string[];
  readonly selectedEntries: readonly Entry[];
  readonly folderId: string;
  readonly title: string;
  readonly searchQuery: string;
  readonly sort: Sort;
  readonly status: ManagerStatus;
  readonly canEdit: boolean;
  readonly disabled: boolean;
  readonly language: string;
  readonly direction: "ltr" | "rtl";
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  /** Always false with controlled files, where the host owns the history. */
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly previewed?: Entry;
}

export type EditRequestResult =
  { accepted: true } | { accepted: false; message?: string };

export interface HeadlessFileBrowserActions {
  /** A true result signals a request. Controlled state stays with the host. */
  navigateTo(id: string): boolean;
  goBack(): boolean;
  goForward(): boolean;
  search(query: string): boolean;
  open(id: string): boolean;
  closePreview(): boolean;
  toggleSelection(id: string): boolean;
  selectAll(): boolean;
  clearSelection(): boolean;
  confirmSelection(): boolean;
  cancelSelection(): boolean;
  createFolder(name: string, parentId?: string): EditRequestResult;
  rename(id: string, name: string): EditRequestResult;
  /** The target is a folder ID, or "root". */
  move(ids: readonly string[], targetId: string): EditRequestResult;
  copy(ids: readonly string[], targetId: string): EditRequestResult;
  /** Moves entries to Trash. Refused where a host turned Trash off. */
  trash(ids: readonly string[]): EditRequestResult;
  restore(ids: readonly string[]): EditRequestResult;
  /** Without a tag, removes the one the entries have. */
  tag(ids: readonly string[], tag?: number): EditRequestResult;
  favorite(ids: readonly string[], star?: boolean): EditRequestResult;
  /** Adds files to a folder, or to the open one. */
  upload(files: readonly File[], folderId?: string): EditRequestResult;
  sort(order: Sort): boolean;
  undo(): boolean;
  redo(): boolean;
  retry(): boolean;
}

export interface HeadlessFileBrowser {
  readonly state: HeadlessFileBrowserState;
  readonly actions: HeadlessFileBrowserActions;
}

export function asHeadlessBrowser(
  drive: ReturnType<typeof useFileBrowser>,
): HeadlessFileBrowser {
  const ready = drive.status === "ready" && !drive.disabled && !drive.modal;
  const state: HeadlessFileBrowserState = {
    entries: [...drive.dirs, ...drive.files],
    selectedIds: drive.selected,
    selectedEntries: drive.selectedEntries,
    folderId: drive.place,
    title: drive.title,
    searchQuery: drive.query,
    sort: drive.sort,
    status: drive.status,
    canEdit: drive.canEdit,
    disabled: drive.disabled,
    language: drive.language,
    direction: drive.rtl ? "rtl" : "ltr",
    canGoBack: drive.canGoBack,
    canGoForward: drive.canGoForward,
    canUndo: drive.canUndo,
    canRedo: drive.canRedo,
    previewed: drive.mode === "preview" ? drive.current : undefined,
  };
  /** Run an edit and tell whether it was made, or else why not. */
  function request(run: () => void, permitted = drive.canEdit) {
    if (!ready || !permitted || drive.editing.current)
      return { accepted: false } as const;
    drive.said.current = undefined;
    run();
    if (drive.editing.current) return { accepted: true } as const;
    const message = drive.said.current;
    return { accepted: false, ...(message ? { message } : {}) } as const;
  }
  function editAll(
    ids: readonly string[],
    run: (ids: string[]) => void,
    deleted = false,
  ) {
    const known = ids.every((id) => {
      const item = drive.getSelectionItem(id);
      return item && !!item.deleted === deleted;
    });
    return request(() => run([...ids]), drive.canEdit && !!ids.length && known);
  }
  function edit(
    name: string,
    item?: Entry,
    parentId?: string,
  ): EditRequestResult {
    if (
      !ready ||
      !drive.canEdit ||
      drive.editing.current ||
      (item && (item.deleted || !drive.allowed(item, "rename")))
    )
      return { accepted: false };
    const error = drive.rename(item, name.trim(), false, parentId);
    return error ? { accepted: false, message: error } : { accepted: true };
  }
  return {
    state,
    actions: {
      navigateTo: drive.handle.navigateTo,
      goBack() {
        if (!ready || !drive.canGoBack) return false;
        drive.navigate(true);
        return true;
      },
      goForward() {
        if (!ready || !drive.canGoForward) return false;
        drive.navigate(false);
        return true;
      },
      search(query) {
        if (!ready || !drive.controls.search) return false;
        drive.setQuery(query);
        drive.resetVisibleSelection();
        return true;
      },
      open(id) {
        const item = drive.selectable.find((entry) => entry.id === id);
        if (
          !ready ||
          !item ||
          item.deleted ||
          (!item.folder && !drive.allowed(item, "preview"))
        )
          return false;
        drive.open(item);
        return true;
      },
      closePreview() {
        if (!ready || drive.mode !== "preview") return false;
        drive.switchMode(drive.previewOrigin);
        return true;
      },
      toggleSelection(id) {
        const selected = drive.selection();
        if (
          !ready ||
          !drive.choices.some((item) => item.id === id) ||
          (!selected.includes(id) &&
            drive.limit > 1 &&
            selected.length >= drive.limit)
        )
          return false;
        drive.toggle(id, false, false);
        return true;
      },
      selectAll: drive.handle.selectAll,
      clearSelection: drive.handle.clearSelection,
      confirmSelection() {
        if (!ready || !drive.canConfirm || !drive.confirming.length)
          return false;
        drive.confirm();
        return true;
      },
      cancelSelection() {
        if (!ready || !drive.picker) return false;
        drive.cancel();
        return true;
      },
      createFolder: (name, parentId) => edit(name, undefined, parentId),
      move: (ids, target) => editAll(ids, (all) => drive.move(all, target)),
      copy: (ids, target) =>
        editAll(ids, (all) => drive.move(all, target, true)),
      trash: (ids) =>
        drive.deletionMode === "trash" && drive.canBatch(ids, "delete")
          ? editAll(ids, drive.trash)
          : { accepted: false },
      restore: (ids) => editAll(ids, drive.restore, true),
      tag: (ids, tag) => editAll(ids, (all) => drive.tag(all, tag)),
      favorite: (ids, star = true) =>
        editAll(ids, (all) => drive.star(all, star)),
      upload: (files, folderId) =>
        request(
          () => drive.upload(files, [], undefined, folderId),
          drive.canUpload,
        ),
      sort(order) {
        if (!ready || !sorts.includes(order)) return false;
        drive.setSort(order);
        return true;
      },
      undo: drive.handle.undo,
      redo() {
        if (!ready || drive.editing.current || !drive.canRedo) return false;
        drive.redo();
        return true;
      },
      rename(id, name) {
        const item = drive.get(id);
        return item ? edit(name, item) : { accepted: false };
      },
      retry() {
        if (drive.disabled || !drive.onRetry || drive.status !== "error")
          return false;
        drive.onRetry();
        return true;
      },
    },
  };
}
