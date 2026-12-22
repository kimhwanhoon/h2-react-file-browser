import { useFileBrowser, type FileBrowserProps } from "./controller";
import { asHeadlessBrowser, type HeadlessFileBrowser } from "./browserState";
export type {
  HeadlessFileBrowser,
  HeadlessFileBrowserState,
  HeadlessFileBrowserActions,
  EditRequestResult,
} from "./browserState";

export type HeadlessFileBrowserOptions = Pick<
  FileBrowserProps,
  | "files"
  | "initialFiles"
  | "onFileAction"
  | "onFilesChange"
  | "currentFolderId"
  | "onFolderChange"
  | "searchQuery"
  | "onSearchChange"
  | "searchResults"
  | "searchScope"
  | "onSearchScopeChange"
  | "recent"
  | "selectedIds"
  | "onSelectionChange"
  | "selectionScope"
  | "selectionEntries"
  | "mode"
  | "selectionMode"
  | "multiple"
  | "maxSelection"
  | "accept"
  | "onConfirm"
  | "onCancel"
  | "onFileOpen"
  | "locale"
  | "translations"
  | "direction"
  | "status"
  | "onRetry"
  | "readOnly"
  | "disabled"
  | "getPermissions"
  | "filters"
  | "filterValue"
  | "onFilterChange"
  | "customFilters"
  | "sort"
  | "onSortChange"
>;

/** File browser controller for application-owned markup and keyboard behavior. */
export function useHeadlessFileBrowser(
  options: HeadlessFileBrowserOptions,
): HeadlessFileBrowser {
  return asHeadlessBrowser(useFileBrowser(options, false));
}
