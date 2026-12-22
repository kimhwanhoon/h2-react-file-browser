import type { Entry } from "@h2-internal/core";
import type { useFileBrowser } from "./controller";
import type { ManagerStatus } from "./StatusView";

export interface HeadlessFileBrowserState {
  readonly entries: readonly Entry[];
  readonly selectedIds: readonly string[];
  readonly selectedEntries: readonly Entry[];
  readonly folderId: string;
  readonly title: string;
  readonly searchQuery: string;
  readonly status: ManagerStatus;
  readonly canEdit: boolean;
  readonly disabled: boolean;
  readonly language: string;
  readonly direction: "ltr" | "rtl";
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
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
  createFolder(name: string): EditRequestResult;
  rename(id: string, name: string): EditRequestResult;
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
    status: drive.status,
    canEdit: drive.canEdit,
    disabled: drive.disabled,
    language: drive.language,
    direction: drive.rtl ? "rtl" : "ltr",
    canGoBack: drive.canGoBack,
    canGoForward: drive.canGoForward,
    previewed: drive.mode === "preview" ? drive.current : undefined,
  };
  function edit(name: string, item?: Entry): EditRequestResult {
    if (
      !ready ||
      !drive.canEdit ||
      drive.editing.current ||
      (item && (item.deleted || !drive.allowed(item, "rename")))
    )
      return { accepted: false };
    const error = drive.rename(item, name.trim());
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
        if (!ready || !drive.canConfirm || !drive.selectedEntries.length)
          return false;
        drive.confirm();
        return true;
      },
      cancelSelection() {
        if (!ready || !drive.picker) return false;
        drive.cancel();
        return true;
      },
      createFolder: (name) => edit(name),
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
