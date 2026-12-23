import {
  isValidElement,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  useContext,
  createContext,
  type DragEvent,
} from "react";
import {
  type Entry,
  type FileChanges,
  type EditHistory,
  type EditSnapshot,
  recordEdit,
  stepEdit,
  type Sort,
  type PreviewKind,
  previewLimits,
  nameError,
  normalizeTree,
  folderIndex,
  transferEntries,
  trashEntries,
  deleteEntries,
  purgeEntries,
  inTrash,
  trashPlace,
  restoreFiles,
  updateEntries,
  visibleEntries,
  sortEntries,
  columnEntries,
  toggleSelection,
  rangeSelection,
  retainVisible,
  reconcileLocation,
} from "@h2-internal/core";
import {
  catalogs,
  localeDirection,
  createI18n,
  isLanguageTag,
  type Catalogs,
} from "@h2-internal/locales";
import type { SidebarOptions } from "./Sidebar";
import { usePreviewHistory } from "./previewHistory";
import { useLazyFolders, type LazyFolders } from "./lazy";
import type { Transfers } from "./transfers";
import type { SharingOptions } from "./Sharing";
import type { VersionHistory } from "./Versions";
import type { Pagination } from "./Pagination";
import { shortcutMap, type Shortcuts } from "./shortcuts";
import type { PreviewRenderers } from "./Preview";
import { imported, newEntryId } from "./browser";

import { useHydrated } from "./useHydrated";
import { describeAction, type ActionDetails, type FileAction } from "./actions";
import type { ActionGroup, ToolbarAction, ItemMenuOptions } from "./extensions";
import {
  accepts,
  collectDrop,
  validateFiles,
  type UploadOptions,
  type UploadRejection,
} from "./intake";
import { useListColumns, type FileColumn } from "./listColumns";
import {
  permissionChecks,
  type BatchAction,
  type PermissionResolver,
} from "./permissions";
import { useThemeEditor } from "./themeEditor";
import type { BrowserTheme, ThemePreset } from "./theme";
import {
  activeFilters,
  filterEntries,
  type FileFilters,
  type FilterOptions,
  type CustomFilter,
} from "./filters";
import type { SettingsOptions } from "./AppearancePanel";
import {
  readPreferences,
  useSavePreferences,
  type Preferences,
} from "./preferences";
import type { Appearance } from "./appearance";
import type { ManagerStatus, StatusContent } from "./StatusView";
import type { ProgressProps } from "./progress";
import type { HoverPreviewOptions } from "./useHoverPreview";
import type { GestureOptions } from "./gestures";
import type { DetailsPanelOptions } from "./DetailsPanel";
import { viewPresets, type ViewPreset } from "./viewPresets";
import { readSavedSearches, type SavedSearchOptions } from "./savedSearchData";
import type { ConflictOptions } from "./Conflicts";
import type { CopyDetailsOptions } from "./CopyDetails";
import type { SaveAsOptions } from "./SaveAs";
import type { FileBrowserIcons } from "./icons";
import type { FileBrowserSlots } from "./slots";
import type { FileBrowserPlugin } from "./extensions";
import type { MotionEffectProps } from "./motionEffects";
import { activeElement, eventTarget, isElement, isNode } from "./dom";
export type DeleteMode = "trash" | "permanent" | "disabled";
/** What a picker may offer. Other edits stay unavailable. */
export interface PickerActions {
  upload?: boolean;
  createFolder?: boolean;
  /**
   * With nothing selected, confirm the open folder. All files is reported as
   * an entry with the ID "root". Requires folders in `selectionMode`.
   */
  openFolder?: boolean;
}
export interface ConfirmDetails {
  /** Files added in this picker, by entry ID. */
  readonly uploads: ReadonlyMap<string, File>;
}

export type SearchScope = "all" | "folder";
export interface FileFeatures {
  favorites?: boolean;
  tags?: boolean;
  colors?: boolean;
  trash?: boolean;
  /** Delete for good from Trash. Defaults to true while Trash is on. */
  emptyTrash?: boolean;
}
/** An entry carries the ID in `tag`. */
export interface FileTag {
  /** A whole number from 0. */
  id: number;
  label: string;
  /** Any CSS color. */
  color?: string;
}
export interface RecentOptions {
  /** Most entries to list. Defaults to 100. */
  limit?: number;
  /** Leave out what is older. */
  days?: number;
}
export type Branding =
  | false
  | React.ReactElement
  | {
      logo?: string | React.ReactElement | null;
      name?: string | null;
    };
export interface HeaderOptions {
  commands?: boolean;
  history?: boolean;
  search?: boolean;
  language?: boolean;
  appearance?: boolean;
  organize?: boolean;
}
export interface FileBrowserHandle {
  navigateTo: (id: string) => boolean;
  openPreview: (id: string) => boolean;
  selectAll: () => boolean;
  clearSelection: () => boolean;
  resetPreferences: () => boolean;
  focusSearch: () => boolean;
  /** Adds files to a folder, or to the open one. */
  upload: (files: readonly File[], folderId?: string) => boolean;
  /** A refused name is explained in the panel. */
  createFolder: (name: string, parentId?: string) => boolean;
  undo: () => boolean;
  /** Shows a message in the panel for a few seconds. */
  notify: (message: string) => boolean;
}
export interface FileCardContext {
  file: Entry;
  selected: boolean;
}
export interface FolderCardContext {
  folder: Entry;
  selected: boolean;
  count: number;
  /** False until the lazy folder has loaded or local entries supply a count. */
  countKnown?: boolean;
}
export interface FileBrowserProps extends ProgressProps {
  /** Replaces the built-in view transitions. `null` turns all animation off. */
  motionEffect?: React.ComponentType<MotionEffectProps> | null;
  theme?: BrowserTheme | ThemePreset;
  slots?: FileBrowserSlots;
  icons?: FileBrowserIcons;
  bulkRename?: boolean;
  lazyFolders?: LazyFolders;
  pagination?: Pagination;
  versionHistory?: (file: Entry) => VersionHistory | undefined;
  sharing?: (file: Entry) => SharingOptions | undefined;
  transfers?: Transfers;
  filters?: boolean | FilterOptions;
  filterValue?: FileFilters;
  onFilterChange?: (value: FileFilters) => void;
  customFilters?: readonly CustomFilter[];
  getPermissions?: PermissionResolver;
  columns?: readonly FileColumn[];
  renderFileCard?: (context: FileCardContext) => React.ReactNode;
  renderFolderCard?: (context: FolderCardContext) => React.ReactNode;
  renderFileBadge?: (file: Entry) => React.ReactNode;
  renderFileFooter?: (file: Entry) => React.ReactNode;
  ref?: React.Ref<FileBrowserHandle>;
  mode?: "browser" | "picker";
  selectionMode?: "file" | "folder" | "both";
  multiple?: boolean;
  maxSelection?: number;
  accept?: readonly string[];
  /** An uploaded entry's object URL then belongs to the host. */
  onConfirm?: (files: Entry[], details: ConfirmDetails) => void;
  onCancel?: () => void;
  pickerActions?: PickerActions;
  uploadOptions?: UploadOptions;
  onUploadRejected?: (errors: UploadRejection[]) => void;
  currentFolderId?: string;
  /** The folder to start in while the browser keeps the location. */
  defaultFolderId?: string;
  onFolderChange?: (id: string) => void;
  selectedIds?: readonly string[];
  /** Entries selected at first while the browser keeps the selection. */
  defaultSelectedIds?: readonly string[];
  selectionScope?: "visible" | "dataset";
  selectionEntries?: readonly Entry[];
  selectionBasket?: boolean;
  saveAs?: SaveAsOptions;
  copyDetails?: boolean | CopyDetailsOptions;
  savedSearches?: boolean | SavedSearchOptions;
  conflicts?: ConflictOptions;
  onSelectionChange?: (ids: string[]) => void;
  view?: Layout;
  onViewChange?: (view: Layout) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  /** Milliseconds without typing before a search starts. Defaults to 0. */
  searchDelay?: number;
  /** IDs the server found, best first. They replace the name search. */
  searchResults?: readonly string[];
  /** Search everything, or the open folder with its subfolders. */
  searchScope?: SearchScope;
  onSearchScopeChange?: (scope: SearchScope) => void;
  /** Replaces the three built-in tags. */
  tags?: readonly FileTag[];
  recent?: RecentOptions;
  sort?: Sort;
  /** The first order while the browser keeps it. A saved preference wins. */
  defaultSort?: Sort;
  onSortChange?: (sort: Sort) => void;
  sidebar?: false | SidebarOptions | React.ReactElement;
  branding?: Branding;
  header?: false | HeaderOptions;
  features?: FileFeatures;
  /** Defaults to trash, subject to features.trash. Permanent mode hides Trash. */
  deleteMode?: DeleteMode;
  datasetKey?: string | number;
  readOnly?: boolean;
  disabled?: boolean;
  status?: ManagerStatus;
  statusContent?: StatusContent;
  skeleton?: boolean;
  detailsPanel?: boolean | DetailsPanelOptions;
  hoverPreview?: boolean | HoverPreviewOptions;
  gestures?: boolean | GestureOptions;
  onRetry?: () => void;
  toolbar?: ActionGroup<ToolbarAction>;
  plugins?: readonly FileBrowserPlugin[];
  /** @deprecated Use plugins. */
  experimentalPlugins?: readonly FileBrowserPlugin[];
  itemMenu?: ItemMenuOptions;
  settings?: false | SettingsOptions;
  preferences?: Preferences;
  appearance?: Appearance;
  defaultAppearance?: Partial<Appearance>;
  onAppearanceChange?: (appearance: Appearance) => void;
  fileIcon?: (item: Entry) => React.ReactNode;
  renderers?: PreviewRenderers;
  /** Largest file in bytes per preview kind. Omitted kinds keep the default. */
  previewLimits?: Partial<Record<PreviewKind, number>>;
  /** Fetch options for text and PDF previews, such as credentials or headers. */
  previewRequest?: (item: Entry) => RequestInit;
  files?: readonly Entry[];
  initialFiles?: readonly Entry[];
  defaultView?: Layout;
  viewPreset?: ViewPreset;
  locale?: string;
  onLocaleChange?: (language: string) => void;
  translations?: Catalogs;
  onFileOpen?: (item: Entry) => void;
  /** Download folders and several entries at once, for example as an archive. */
  onDownload?: (items: readonly Entry[]) => void;
  /** Delegate file activation to onFileOpen while keeping explicit previews. */
  fileOpenMode?: "preview" | "host";
  /** Return the host request to show it as saving until it settles, and a message if it fails. */
  onFileAction?: (action: FileAction) => unknown;
  onFilesChange?: (items: readonly Entry[]) => void;
  previewHistory?: boolean;
  shortcuts?: Shortcuts;
  /** Defaults to `auto`, which follows the script of the active language. */
  direction?: "ltr" | "rtl" | "auto";
  globalShortcuts?: boolean;
  showDemoInfo?: boolean;
  className?: string;
  height?: number | string;
  compact?: boolean;
  allowFullscreen?: boolean;
}

/** Where a context menu opens. `top` is where it flips above when there is no room below. */
type MenuPoint = { x: number; y: number; top: number };
export type DialogState =
  | {
      type: "create";
      parent?: string;
      point?: MenuPoint;
      item?: undefined;
    }
  | {
      type:
        | "bulkRename"
        | "filters"
        | "help"
        | "commands"
        | "appearance"
        | "basket"
        | "saveAs"
        | "savedSearches"
        | "conflicts";
      item?: Entry;
    }
  | { type: "copyDetails" | "delete"; ids: readonly string[]; item?: undefined }
  | { type: "actions"; item: Entry; point?: MenuPoint }
  | { type: "space"; point?: MenuPoint; item?: undefined }
  | {
      type: "path";
      places: readonly { id: string; name: string }[];
      point?: MenuPoint;
      item?: undefined;
    }
  | { type: "move" | "tag" | "color"; item?: Entry; point?: MenuPoint }
  | { type: "rename"; item: Entry; point?: MenuPoint }
  | { type: "sharing" | "versions" | "quick"; item: Entry };

export type Layout = "grid" | "list" | "columns";
interface Visit {
  place: string;
  query: string;
  selected: string[];
  sort: Sort;
  layout: Layout;
  offsets: { library: number; desk: number };
}
type Mode = "library" | "preview" | "organize";
export const folderColors = ["blue", "orange", "green", "violet"] as const;
function useBoundValue<T>(
  value: T | undefined,
  initial: T,
  notify?: (next: T) => void,
) {
  const [local, setLocal] = useState(initial);
  const current = value ?? local;
  // `current` is out of date between a change and its render.
  const changed = useRef(false);
  useLayoutEffect(() => {
    changed.current = false;
  });
  function change(next: T) {
    if (Object.is(next, current) && !changed.current) return;
    changed.current = true;
    if (value === undefined) setLocal(next);
    notify?.(next);
  }
  return [current, change] as const;
}
function isPromise(value: unknown): value is PromiseLike<unknown> {
  return (
    value !== null &&
    (typeof value === "object" || typeof value === "function") &&
    "then" in value &&
    typeof value.then === "function"
  );
}
/** Bundlers replace the expression. Without one, `process` does not exist. */
declare const process: { env: { NODE_ENV?: string } };
function inDevelopment() {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}
/** The user marked text in the panel, so copy means that text. */
function highlighted(root: HTMLElement | null) {
  const text = root?.ownerDocument.getSelection();
  return !!text && !text.isCollapsed && !!root?.contains(text.anchorNode);
}
/** Arrow keys scroll a text preview whose lines are cut off. */
export function scrollsSideways(target: Element) {
  const text = target.closest("pre");
  return !!text && text.scrollWidth > text.clientWidth;
}
export function useFileBrowser(
  {
    bulkRename,
    lazyFolders,
    pagination,
    versionHistory,
    sharing,
    transfers,
    filters: filterOptions,
    filterValue: controlledFilter,
    onFilterChange,
    customFilters = [],
    getPermissions,
    columns: customColumns,
    mode: variant,
    selectionMode = "file",
    multiple = false,
    maxSelection,
    accept,
    onConfirm,
    onCancel,
    pickerActions,
    uploadOptions,
    onUploadRejected,
    currentFolderId,
    defaultFolderId = "root",
    onFolderChange,
    selectedIds,
    defaultSelectedIds = [],
    selectionScope,
    selectionEntries,
    selectionBasket,
    saveAs,
    copyDetails,
    savedSearches,
    conflicts,
    onSelectionChange,
    view,
    onViewChange,
    searchQuery,
    onSearchChange,
    searchDelay = 0,
    searchResults,
    searchScope,
    onSearchScopeChange,
    tags: hostTags,
    recent,
    sort: hostSort,
    defaultSort = "newest",
    onSortChange,
    initialFiles = [],
    sidebar: navigation,
    features: options,
    deleteMode = "trash",
    header,
    settings,
    theme,
    slots,
    readOnly: locked = false,
    disabled = false,
    files: controlledFiles,
    status = "ready",
    statusContent,
    skeleton,
    detailsPanel,
    hoverPreview,
    gestures,
    onRetry,
    toolbar,
    plugins,
    experimentalPlugins,
    itemMenu,
    preferences,
    appearance: controlledAppearance,
    defaultAppearance,
    onAppearanceChange,
    renderFileCard,
    renderFolderCard,
    renderFileBadge,
    renderFileFooter,
    fileIcon,
    renderers,
    previewLimits: customLimits,
    previewRequest,
    defaultView,
    viewPreset,
    locale,
    translations,
    onLocaleChange,
    onFilesChange,
    onFileAction,
    onFileOpen,
    onDownload,
    fileOpenMode = "preview",
    previewHistory = false,
    shortcuts,
    direction = "auto",
    globalShortcuts = false,
    showDemoInfo = false,
  }: FileBrowserProps,
  managedSurface = true,
) {
  const keys = useMemo(() => shortcutMap(shortcuts), [shortcuts]);
  const replacement = isValidElement(navigation) ? navigation : null;
  const side: SidebarOptions =
    navigation && !isValidElement(navigation) ? navigation : {};
  const controls = {
    sidebar: navigation !== false,
    visible: header !== false,
    commands: header !== false && header?.commands !== false,
    history: header !== false && header?.history !== false,
    search: header !== false && header?.search !== false,
    language: header !== false && header?.language !== false,
    appearance:
      settings !== false && header !== false && header?.appearance !== false,
    organize: header !== false && header?.organize !== false,
  };
  const picker = variant === "picker";
  const readOnly = locked || picker;
  const canEdit = !readOnly && !disabled && status === "ready";
  const pickerCan = (action: keyof PickerActions) =>
    picker &&
    !locked &&
    !disabled &&
    status === "ready" &&
    !!pickerActions?.[action];
  const canUpload = canEdit || pickerCan("upload");
  const canCreate = canEdit || pickerCan("createFolder");
  const [saved] = useState(() => readPreferences(preferences));
  const defaults: Appearance = {
    theme: defaultAppearance?.theme ?? "system",
    reduceMotion: defaultAppearance?.reduceMotion ?? false,
  };
  const [appearance, changeAppearance] = useBoundValue(
    controlledAppearance,
    {
      theme: saved.theme ?? defaults.theme,
      reduceMotion: saved.reduceMotion ?? defaults.reduceMotion,
    },
    onAppearanceChange,
  );
  const canChangeAppearance =
    controlledAppearance === undefined || !!onAppearanceChange;
  const container = useRef<HTMLDivElement>(null);
  const [localLanguage, setLanguage] = useState(
    saved.locale &&
      (Object.hasOwn(catalogs, saved.locale) ||
        Object.hasOwn(translations ?? {}, saved.locale))
      ? saved.locale
      : "en",
  );
  const available = useMemo(() => {
    const entries = Object.entries({ ...catalogs, ...translations });
    const usable = entries.filter(([code]) => isLanguageTag(code));
    if (usable.length < entries.length)
      console.error(
        "H2 React File Browser ignores translations whose key is not a BCP 47 language tag: " +
          entries
            .filter((entry) => !usable.includes(entry))
            .map(([code]) => code)
            .join(", "),
      );
    return Object.fromEntries(usable);
  }, [translations]);
  // Server and browser time zones can differ, so hydrate with a fixed one.
  const timeZone = useHydrated() ? undefined : "UTC";
  const i18n = useMemo(
    () => createI18n(locale ?? localLanguage, available, timeZone),
    [locale, localLanguage, available, timeZone],
  );
  const { language, t } = i18n;
  const rtl =
    (direction === "auto" ? localeDirection(language) : direction) === "rtl";
  const deletionMode =
    picker || (deleteMode === "trash" && options?.trash === false)
      ? "disabled"
      : deleteMode;
  const features = {
    favorites: options?.favorites ?? true,
    tags: options?.tags ?? true,
    colors: options?.colors ?? true,
    trash: deletionMode === "trash",
    emptyTrash: deletionMode === "trash" && options?.emptyTrash !== false,
  };
  const tags: readonly FileTag[] = !features.tags
    ? []
    : (hostTags ?? i18n.labels.map((label, id) => ({ id, label })));
  const tagLabel = (id?: number) => tags.find((x) => x.id === id)?.label;
  function validPlace(id: string) {
    if (id === "stars") return features.favorites;
    if (inTrash(id)) return features.trash;
    return !/^tag\d+$/.test(id) || tagLabel(+id.slice(3)) !== undefined;
  }
  const places = Object.fromEntries(
    Object.entries(i18n.places).filter(([id]) => validPlace(id)),
  );
  function changeLanguage(next: string) {
    setLanguage(next);
    onLocaleChange?.(next);
    setToast(null);
  }
  const [localItems, setItems] = useState<readonly Entry[]>(() =>
    normalizeTree(initialFiles),
  );
  const controlled = controlledFiles !== undefined;
  const items = useMemo(
    () =>
      controlledFiles === undefined
        ? localItems
        : normalizeTree(controlledFiles),
    [controlledFiles, localItems],
  );
  const deletingIds = useRef(new Set<string>());
  /** Entries in edits the host is still saving. The ref is current within a tick. */
  const savingNow = useRef(new Set<string>());
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [pendingDeleteIds, setPendingDeleteIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const itemIndex = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items],
  );
  const get = (id: string) => itemIndex.get(id);
  const acrossLocations = selectionScope === "dataset";
  /** Loaded entries, then the entries a paged host supplied for selection. */
  const known = useMemo(() => {
    const others = new Map<string, Entry>();
    if (acrossLocations)
      for (const item of selectionEntries ?? [])
        if (!itemIndex.has(item.id)) others.set(item.id, item);
    return others.size ? [...items, ...others.values()] : items;
  }, [acrossLocations, selectionEntries, items, itemIndex]);
  const knownIndex = useMemo(
    () =>
      known === items
        ? itemIndex
        : new Map(known.map((item) => [item.id, item])),
    [known, items, itemIndex],
  );
  /** Entries that are shown in another place because their folder is missing. */
  const repaired = useMemo(() => {
    const result = new Map<string, Entry>();
    if (controlledFiles && items !== controlledFiles)
      controlledFiles.forEach((item, i) => {
        if (items[i] !== item) result.set(item.id, item);
      });
    return result;
  }, [items, controlledFiles]);
  /**
   * Leave out entries of other pages that the edit did not change, and report
   * repaired entries where the host has them.
   */
  function proposed(next: readonly Entry[]) {
    const changed =
      known === items
        ? next
        : next.filter(
            (item) =>
              itemIndex.has(item.id) || knownIndex.get(item.id) !== item,
          );
    if (!repaired.size) return changed;
    return changed.map((item) => {
      const original = repaired.get(item.id);
      const shown = itemIndex.get(item.id);
      if (!original || !shown) return item;
      if (item === shown) return original;
      // A restored entry needs the folder it was put in.
      if (item.parent !== shown.parent || item.deleted !== shown.deleted)
        return item;
      return {
        ...item,
        parent: original.parent,
        name: item.name === shown.name ? original.name : item.name,
      };
    });
  }
  const warned = useRef(false);
  useEffect(() => {
    if (warned.current || !repaired.size || !inDevelopment()) return;
    const orphan = [...repaired.values()].find(
      (item) =>
        !item.deleted && item.parent !== "root" && !itemIndex.has(item.parent),
    );
    if (!orphan) return;
    warned.current = true;
    console.warn(
      `H2 React File Browser: the parent "${orphan.parent}" of "${orphan.id}" is not in files, so the entry is shown at the root. Include the ancestor folders.`,
    );
  }, [repaired]);
  const { allowed, canRestoreSnapshot } = useMemo(
    () => permissionChecks(items, getPermissions),
    [items, getPermissions],
  );
  const { canBatch: permittedBatch, firstDenied } = useMemo(
    () => permissionChecks(known, getPermissions),
    [known, getPermissions],
  );
  const [mode, setMode] = useState<Mode>("library");
  const [requestedPlace, setPlace] = useBoundValue(
    currentFolderId,
    defaultFolderId,
    onFolderChange,
  );
  const [filter, commitQuery] = useBoundValue(searchQuery, "", onSearchChange);
  /** Typed, but not searched for yet. */
  const [typing, setTyping] = useState<string>();
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchNow = useRef(commitQuery);
  useLayoutEffect(() => {
    searchNow.current = commitQuery;
  });
  useEffect(() => () => clearTimeout(typingTimer.current), []);
  function setQuery(next: string) {
    clearTimeout(typingTimer.current);
    setTyping(undefined);
    commitQuery(next);
  }
  function typeQuery(next: string) {
    if (!searchDelay || !next) return setQuery(next);
    clearTimeout(typingTimer.current);
    setTyping(next);
    typingTimer.current = setTimeout(() => {
      setTyping(undefined);
      searchNow.current(next);
    }, searchDelay);
  }
  const query = controls.search ? filter : "";
  const [sort, setOrdering] = useBoundValue<Sort>(
    hostSort,
    saved.sort ?? defaultSort,
    onSortChange,
  );
  const list = useListColumns(customColumns, rtl);
  /** Search results given by the host stay in its order until people sort. */
  const [byRelevance, setByRelevance] = useState(true);
  const ranked = !!query && searchResults !== undefined && byRelevance;
  const setSort = (next: Sort) => {
    list.setSort(undefined);
    setByRelevance(false);
    setOrdering(next);
  };
  const [localSelection, saveSelection] = useState<string[]>(() => [
    ...defaultSelectedIds,
  ]);
  const [focus, setFocus] = useState<string | null>(null);
  const [modal, setModal] = useState<DialogState | null>(null);
  function show(next: DialogState | null) {
    // A step chosen in a popover opens where that popover was.
    if (
      next &&
      modal &&
      "point" in modal &&
      ["create", "rename", "move", "tag", "color"].includes(next.type)
    )
      setModal({ point: modal.point, ...next } as DialogState);
    else setModal(next);
  }
  const [toast, setToast] = useState<{
    message: string;
    undoable: boolean;
  } | null>(null);
  const preset = viewPreset && viewPresets[viewPreset];
  const initialView = defaultView ?? (preset ? preset.view : "grid");
  const presetThumbnail = preset ? preset.thumbnail : undefined;
  const [layout, changeLayout] = useBoundValue<Layout>(
    view,
    saved.view ?? initialView,
    onViewChange,
  );
  const [thumbnail, setThumbnail] = useState<number | undefined>(
    saved.thumbnail ?? presetThumbnail,
  );
  const width = Number.isFinite(side.width)
    ? Math.min(380, Math.max(176, side.width!))
    : 222;
  const [sidebar, setSidebar] = useState(saved.width ?? width);
  const [collapsed, setCollapsed] = useState(
    saved.collapsed ?? !!side.defaultCollapsed,
  );
  const previousWidth = useRef(width);
  useLayoutEffect(() => {
    if (previousWidth.current !== width) setSidebar(width);
    previousWidth.current = width;
  }, [width]);
  const editor = useThemeEditor(
    theme,
    settings && settings.themeEditor,
    saved.style,
  );
  const searchOptions =
    typeof savedSearches === "object" ? savedSearches : undefined;
  const [searches, changeSearches] = useBoundValue(
    searchOptions?.value,
    saved.searches ?? readSavedSearches(searchOptions?.defaultValue),
    searchOptions?.onChange,
  );
  const clearPreferences = useSavePreferences(preferences, {
    style: editor.persisted,
    theme: controlledAppearance === undefined ? appearance.theme : undefined,
    reduceMotion:
      controlledAppearance === undefined ? appearance.reduceMotion : undefined,
    locale: locale === undefined ? localLanguage : undefined,
    sort: hostSort === undefined ? sort : undefined,
    view: view === undefined ? layout : undefined,
    thumbnail,
    collapsed,
    width: sidebar,
    searches: searchOptions?.value === undefined ? searches : undefined,
  });
  function resetPreferences() {
    if (!clearPreferences()) return false;
    editor.reset();
    if (searchOptions?.value === undefined)
      changeSearches(readSavedSearches(searchOptions?.defaultValue));
    if (controlledAppearance === undefined) changeAppearance({ ...defaults });
    if (locale === undefined && localLanguage !== "en") changeLanguage("en");
    if (hostSort === undefined) setSort(defaultSort);
    if (view === undefined) setLayout(initialView);
    setThumbnail(presetThumbnail);
    setCollapsed(!!side.defaultCollapsed);
    setSidebar(width);
    return true;
  }
  const [pane, setPane] = useState<number[]>([]);
  const [wide, setWide] = useState(false);
  const [drawer, setDrawer] = useState(false);
  useLayoutEffect(() => {
    if (!controls.sidebar || disabled || status !== "ready") setDrawer(false);
  }, [controls.sidebar, disabled, status]);
  const [dragging, setDragging] = useState(false);
  const folderInput = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const menuOpener = useRef<HTMLElement | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const [edits, setEdits] = useState<EditHistory>({ undo: [], redo: [] });
  const scrolling = useRef<HTMLDivElement>(null);

  const tree = useMemo(() => folderIndex(items, language), [items, language]);
  /** Every folder below its parent, for lists of destinations. */
  const folders = useMemo(() => {
    const result: Entry[] = [];
    const stack = [...(tree.children.get("root") ?? [])].reverse();
    while (stack.length) {
      const item = stack.pop()!;
      result.push(item);
      stack.push(...[...(tree.children.get(item.id) ?? [])].reverse());
    }
    return result;
  }, [tree]);
  const activeLazy = !disabled && status === "ready" ? lazyFolders : undefined;
  const lazy = useLazyFolders(activeLazy, tree.byId, items);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items)
      // Entries that went to Trash with their folder still belong to it.
      if (!item.deleted || (item.trashRoot && item.trashRoot !== item.id))
        map.set(item.parent, (map.get(item.parent) ?? 0) + 1);
    return map;
  }, [items]);
  /** Undefined while a lazy folder's children are unknown. */
  function folderCount(folder: Entry) {
    const count = counts.get(folder.id) ?? 0;
    const state = lazy.states.get(folder.id);
    return count ||
      !activeLazy?.canLoad(folder) ||
      state === "ready" ||
      state === "empty"
      ? count
      : undefined;
  }
  function resolvePlace(id: string, entries = items, byId = tree.byId) {
    if (!validPlace(id)) return "root";
    // The list can be incomplete while the host is loading it.
    if (status === "loading" || byId.has(id)) return id;
    if (inTrash(id))
      return entries.some(
        (x) => x.folder && x.deleted && trashPlace(x.id) === id,
      )
        ? id
        : "trash";
    return reconcileLocation(id, byId);
  }
  const place = resolvePlace(requestedPlace);
  useLayoutEffect(() => {
    if (!validPlace(requestedPlace)) {
      setPlace("root");
      setQuery("");
      setFocus(null);
      setWide(false);
      setMode("library");
      clear();
    }
    if (!features.tags && modal?.type === "tag") show(null);
    if (deletionMode !== "permanent" && modal?.type === "delete") show(null);
    setToast(null);
  }, [features.favorites, features.tags, features.colors, deletionMode]);
  const folder = tree.byId.get(place);
  /** The open folder until its lazy children arrive. */
  const waitingFolder =
    folder &&
    activeLazy?.canLoad(folder) &&
    lazy.states.get(folder.id) !== "ready"
      ? folder
      : undefined;
  const trashed = !folder && inTrash(place);
  /** The open trashed folder, after the folders it is in. */
  const trashPath: Entry[] = [];
  for (
    let item = trashed ? get(place.slice(6)) : undefined;
    item?.folder && item.deleted && !trashPath.includes(item);
    item = item.trashRoot === item.id ? undefined : get(item.parent)
  )
    trashPath.unshift(item);
  const title =
    folder?.name ||
    trashPath.at(-1)?.name ||
    places[place] ||
    tagLabel(+place.slice(3)) ||
    "";
  function isDeletePending(item: Entry) {
    return (
      pendingDeleteIds.size > 0 &&
      (pendingDeleteIds.has(item.id) ||
        tree
          .path(item.parent)
          .some((folder) => pendingDeleteIds.has(folder.id)))
    );
  }
  const pendingParents = new Set<string>();
  for (const id of pendingDeleteIds) {
    const item = get(id);
    if (item)
      for (const folder of tree.path(item.parent))
        pendingParents.add(folder.id);
  }
  function canBatch(ids: readonly string[], action: BatchAction) {
    if (!pendingDeleteIds.size) return permittedBatch(ids, action);
    return (
      ids.every((id) => {
        const item = knownIndex.get(id);
        return !pendingParents.has(id) && (!item || !isDeletePending(item));
      }) && permittedBatch(ids, action)
    );
  }

  const filters = filterOptions === true ? {} : filterOptions;
  const [values, changeFilters] = useBoundValue<FileFilters>(
    controlledFilter,
    {},
    onFilterChange,
  );
  const filterValue = filters
    ? activeFilters(values, filters, features.tags, customFilters)
    : {};
  const matching =
    !filters || filters.manual
      ? items
      : filterEntries(items, filterValue, customFilters);
  function applyFilters(next: FileFilters) {
    if (!filters) return;
    changeFilters(activeFilters(next, filters, features.tags, customFilters));
    show(null);
    if (scrolling.current) scrolling.current.scrollTop = 0;
  }
  useLayoutEffect(() => {
    if (!filters && modal?.type === "filters") show(null);
  }, [filters, modal]);
  const [localScope, setSearchScope] = useBoundValue<SearchScope>(
    searchScope,
    "all",
    onSearchScopeChange,
  );
  const inFolder = !!query && !!folder && localScope === "folder";
  /** What a search looks through. */
  const searched = useMemo(() => {
    if (!inFolder) return matching;
    const inside = new Set([place]);
    for (const id of inside)
      for (const child of tree.children.get(id) ?? []) inside.add(child.id);
    return matching.filter((item) => inside.has(item.parent));
  }, [inFolder, matching, tree, place]);
  useLayoutEffect(() => {
    if (!query) setByRelevance(true);
  }, [query]);
  const results = query ? searchResults : undefined;
  const { limit: recentLimit = 100, days: recentDays = Infinity } =
    recent ?? {};
  const visible = useMemo(() => {
    if (results) {
      // An empty name search keeps the rules for Trash and the sort order.
      const ids = new Map(results.map((id, index) => [id, index]));
      const found = searched.filter(
        (item) => ids.has(item.id) && !!item.deleted === trashed,
      );
      return ranked
        ? found.sort((a, b) => ids.get(a.id)! - ids.get(b.id)!)
        : sortEntries(found, sort, language);
    }
    const rows = visibleEntries(searched, { place, query, language, sort });
    if (place !== "recent" || query) return rows;
    const oldest = Date.now() - recentDays * 864e5;
    const latest = new Set(
      sortEntries(rows, "newest", language)
        .filter((item) => !(item.date < oldest))
        .slice(0, recentLimit),
    );
    return rows.filter((item) => latest.has(item));
  }, [
    searched,
    results,
    ranked,
    trashed,
    place,
    query,
    language,
    sort,
    recentLimit,
    recentDays,
  ]);
  const columns = useMemo(
    () =>
      layout === "columns" && mode !== "organize"
        ? folder && !query
          ? columnEntries(
              matching,
              { place, query, language, sort },
              tree.path(place),
            )
          : [
              {
                parent: place,
                rows: [
                  ...visible.filter((x) => x.folder),
                  ...visible.filter((x) => !x.folder),
                ],
              },
            ]
        : [],
    [layout, mode, matching, visible, folder, place, query, sort, tree],
  );
  const dirs = visible.filter((x) => x.folder);
  const localFiles = visible.filter((x) => !x.folder);
  if (layout === "list" && mode !== "organize" && list.compare)
    localFiles.sort(list.compare);
  const selectable =
    mode === "organize"
      ? localFiles
      : columns.length
        ? columns.flatMap((c) => c.rows)
        : [...dirs, ...localFiles];
  /** Rows of the open folder. Column view also lists its ancestors. */
  const openRows = columns.at(-1)?.rows ?? selectable;
  const files = columns.length
    ? selectable.filter((x) => !x.folder)
    : localFiles;
  const rawSelection =
    selectedIds === undefined
      ? localSelection
      : Array.from(new Set(selectedIds));
  const limit = picker
    ? Math.max(
        0,
        Math.floor(Math.min(multiple ? Infinity : 1, maxSelection ?? Infinity)),
      )
    : Infinity;
  function eligible(item: Entry) {
    return (
      !isDeletePending(item) &&
      (!picker ||
        (!item.deleted &&
          (item.folder
            ? selectionMode !== "file"
            : selectionMode !== "folder" &&
              accepts(
                item.name,
                item.mime ?? (item.image ? "image/unknown" : undefined),
                accept,
              ))))
    );
  }
  const choices =
    picker || pendingDeleteIds.size ? selectable.filter(eligible) : selectable;
  const picked = new Map(
    picker && !acrossLocations ? choices.map((item) => [item.id, item]) : [],
  );
  function selectionEntry(id: string) {
    if (!acrossLocations) return picker ? picked.get(id) : get(id);
    const item = knownIndex.get(id);
    return item && !item.deleted && eligible(item) ? item : undefined;
  }
  const selected = (
    acrossLocations
      ? [...new Set(rawSelection)].filter((id) => selectionEntry(id))
      : retainVisible(rawSelection, choices)
  ).slice(0, limit);
  const selectedEntries = selected.flatMap((id) => selectionEntry(id) ?? []);
  const canConfirm = !!onConfirm && (picker || !!selectionBasket);
  const openEntry: Entry | undefined =
    folder ??
    (place === "root"
      ? {
          id: "root",
          name: places.root,
          folder: true,
          parent: "",
          date: 0,
        }
      : undefined);
  /** What confirming returns: the selection, or else the open folder. */
  const confirming =
    picker &&
    pickerActions?.openFolder &&
    status === "ready" &&
    !query &&
    !selectedEntries.length &&
    openEntry &&
    eligible(openEntry)
      ? [openEntry]
      : selectedEntries;
  const uploaded = useRef(new Map<string, File>());
  const objectUrls = useRef(new Set<string>());
  function confirm() {
    if (!canConfirm || disabled || !confirming.length) return;
    // The host still needs these after the picker closes.
    for (const item of confirming)
      if (item.url) objectUrls.current.delete(item.url);
    onConfirm?.(confirming, { uploads: new Map(uploaded.current) });
  }
  useLayoutEffect(() => {
    if (
      acrossLocations &&
      selectedIds === undefined &&
      rawSelection.length !== selected.length
    )
      setSelected(selected);
  }, [
    items,
    selectionEntries,
    selectionScope,
    selected.length,
    rawSelection.length,
    selectedIds,
  ]);
  function cancel() {
    setSelected([]);
    onCancel?.();
  }
  // Two calls in one event share a render. The second one builds on the first.
  const draft = useRef<string[] | undefined>(undefined);
  const selection = () => draft.current ?? selected;
  useLayoutEffect(() => {
    draft.current = undefined;
  });
  function setSelected(value: React.SetStateAction<string[]>) {
    const current = selection();
    const requested = typeof value === "function" ? value(current) : value;
    const availableIds = pendingDeleteIds.size
      ? requested.filter((id) => {
          const item = get(id);
          return !pendingDeleteIds.has(id) && (!item || !isDeletePending(item));
        })
      : requested;
    const valid = acrossLocations
      ? [...new Set(availableIds)].filter((id) => selectionEntry(id))
      : picker
        ? availableIds.filter((id) => picked.has(id))
        : availableIds;
    const next = valid.slice(0, limit);
    const known = draft.current ?? rawSelection;
    if (next.length === known.length && next.every((id, i) => known[i] === id))
      return;
    draft.current = next;
    // A controlled host may ignore the change without rendering.
    queueMicrotask(() => {
      if (draft.current === next) draft.current = undefined;
    });
    if (selectedIds === undefined) saveSelection(next);
    onSelectionChange?.(next);
  }
  function keepLocal() {
    if (acrossLocations) return;
    const ids = new Set(visible.map((x) => x.id));
    setSelected((s) => s.filter((id) => ids.has(id)));
  }
  function setLayout(next: Layout) {
    if (layout === "columns" && next !== "columns") keepLocal();
    changeLayout(next);
  }
  const anchor = useRef<string | null>(null);
  const previews =
    getPermissions || pendingDeleteIds.size
      ? files.filter(
          (item) => !isDeletePending(item) && allowed(item, "preview"),
        )
      : files;
  const current = previews.find((x) => x.id === focus) || previews[0];
  const [previewOrigin, setPreviewOrigin] =
    useState<Exclude<Mode, "preview">>("library");
  useLayoutEffect(() => {
    if (mode === "preview" && !previews.some((x) => x.id === focus))
      switchMode(previewOrigin);
    if (
      modal?.type === "quick" &&
      (isDeletePending(modal.item) ||
        !allowed(get(modal.item.id) ?? modal.item, "preview"))
    )
      show(null);
    if (
      modal?.type === "rename" &&
      modal.item &&
      !allowed(modal.item, "rename")
    )
      show(null);
    if (
      modal?.type === "move" &&
      !canBatch(modal.item ? [modal.item.id] : selected, "move")
    )
      show(null);
  });
  // A host can remove a control while the corresponding view is active.
  useLayoutEffect(() => {
    if (!controls.search && filter) {
      setQuery("");
      resetVisibleSelection();
    }
    if (!controls.organize) {
      if (mode === "organize") switchMode("library");
      if (previewOrigin === "organize") setPreviewOrigin("library");
    }
    if (!controls.appearance && modal?.type === "appearance") show(null);
  }, [controls.search, controls.organize, controls.appearance]);
  const positions = useRef({ library: 0, desk: 0 });
  const [past, setPast] = useState<Visit[]>([]);
  const [future, setFuture] = useState<Visit[]>([]);
  const [visitId, setVisitId] = useState(0);
  const previewTrigger = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (mode === "preview") container.current?.focus({ preventScroll: true });
    if (scrolling.current)
      scrolling.current.scrollTop =
        mode === "library" ? positions.current.library : positions.current.desk;
    const root = container.current;
    const id = previewTrigger.current;
    if (!root || mode === "preview" || id === null) return;
    previewTrigger.current = null;
    const restore = () => {
      const row = Array.from(
        root.querySelectorAll<HTMLElement>("[data-entry]"),
      ).find((node) => node.dataset.entry === id);
      const target = row?.querySelector<HTMLElement>(
        ".card,.row-name,.branch-name",
      );
      target?.focus({ preventScroll: true });
      return !!target;
    };
    if (restore()) {
      // Safari can return focus to the preview container during teardown.
      // Retry only while the root still owns focus, never after Tab moves it.
      const frame = requestAnimationFrame(() => {
        if (activeElement(root) === root) restore();
      });
      return () => cancelAnimationFrame(frame);
    }
    // The virtual window can mount the original row after the scroll event.
    root.focus({ preventScroll: true });
    const observer = new MutationObserver(() => {
      if (activeElement(root) !== root || restore()) observer.disconnect();
    });
    observer.observe(root, { childList: true, subtree: true });
    const stop = () => observer.disconnect();
    root.addEventListener("blur", stop, { once: true });
    return () => {
      stop();
      root.removeEventListener("blur", stop);
    };
  }, [mode, visitId]);
  function captureScroll() {
    if (!scrolling.current) return;
    if (mode === "library")
      positions.current.library = scrolling.current.scrollTop;
    if (mode === "organize")
      positions.current.desk = scrolling.current.scrollTop;
  }
  /** The last message, for callers without the panel. */
  const said = useRef<string>(undefined);
  const notify = (message: string, undoable = false) => {
    said.current = message;
    setToast({ message, undoable });
  };
  function clear() {
    setSelected([]);
    setDrawer(false);
    show(null);
  }
  function snapshot(): Visit {
    captureScroll();
    return {
      place,
      query,
      selected,
      sort,
      layout,
      offsets: { ...positions.current },
    };
  }
  function visit(next: Visit) {
    const location = resolvePlace(next.place);
    const options = {
      place: location,
      query: controls.search ? next.query : "",
      language,
      sort: next.sort,
    };
    const scope =
      next.layout === "columns" && mode === "library"
        ? columnEntries(matching, options, tree.path(location)).flatMap(
            (c) => c.rows,
          )
        : visibleEntries(matching, options);

    setDrawer(false);
    show(null);
    setPlace(location);
    setQuery(controls.search ? next.query : "");
    setSort(next.sort);
    changeLayout(next.layout);
    if (!acrossLocations) setSelected(retainVisible(next.selected, scope));
    setFocus(null);
    positions.current = { ...next.offsets };
    setVisitId((value) => value + 1);
  }
  // The place shown is out of date between a navigation and its render.
  const leaving = useRef(false);
  useLayoutEffect(() => {
    leaving.current = false;
  });
  function go(next: string, retain = false) {
    const target = get(next);
    if (target && isDeletePending(target)) return;
    side.onNavigate?.(next);
    setDrawer(false);
    if (next === place && !query && !leaving.current) {
      if (retain || acrossLocations) return;
      clear();
      return;
    }
    leaving.current = true;
    setPast([...past, snapshot()]);
    setFuture([]);
    visit({
      place: next,
      query: "",
      selected: retain ? selected : [],
      sort,
      layout,
      offsets: { library: 0, desk: 0 },
    });
  }
  /** Open the folder an entry is in and mark the entry there. */
  function showInFolder(item: Entry) {
    side.onNavigate?.(item.parent);
    setPast([...past, snapshot()]);
    setFuture([]);
    if (mode !== "library") switchMode("library");
    visit({
      place: item.parent,
      query: "",
      selected: [item.id],
      sort,
      layout,
      offsets: { library: 0, desk: 0 },
    });
    reveal.current = item.id;
  }
  function navigate(back: boolean) {
    const destination = (back ? past : future).at(-1);
    if (!destination) return;
    const here = snapshot();
    setPast(back ? past.slice(0, -1) : [...past, here]);
    setFuture(back ? [...future, here] : future.slice(0, -1));
    visit(destination);
  }
  function switchMode(next: Mode) {
    setWide(false);
    setDrawer(false);
    show(null);
    captureScroll();
    if (next === "organize" && layout === "columns") keepLocal();
    setMode(next);
  }
  const naming =
    mode === "library" &&
    ((modal?.type === "create" &&
      !query &&
      (modal.parent ?? folder?.id ?? "root") === place) ||
      (modal?.type === "rename" &&
        selectable.some((x) => x.id === modal.item.id) &&
        !(layout === "columns"
          ? undefined
          : modal.item.folder
            ? renderFolderCard
            : layout === "grid"
              ? renderFileCard
              : list?.cells.some((c) => c.key === "name" && c.render))))
      ? modal
      : undefined;
  /** Entry to focus once inline naming ends. */
  const refocus = useRef<string | null>(null);
  // An update can remove the focused control: a deleted row, an opened folder, a
  // dismissed dialog. Shortcuts need the focus to stay in the panel.
  const hadFocus = !!container.current?.contains(
    activeElement(container.current),
  );
  useLayoutEffect(() => {
    if (hadFocus && !activeElement(container.current))
      container.current?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => {
    if (!refocus.current || modal) return;
    const root = container.current;
    const active = activeElement(root);
    // A host may add the folder later. Leave focus alone if it moved on.
    if (active && active !== root) refocus.current = null;
    else {
      const target = root?.querySelector<HTMLElement>(
        `main [data-entry="${CSS.escape(refocus.current)}"] :is(.card,.row-name,.branch-name,button)`,
      );
      if (!target) return;
      target.focus();
      refocus.current = null;
    }
  }, [items, modal]);
  /** `next` is an edit of `known`, so other pages keep their place in it. */
  function describe(next: readonly Entry[], details: ActionDetails) {
    return {
      ...describeAction(known, next, details),
      nextFiles: proposed(next),
    };
  }
  /** Show a controlled edit as saving, and any failed one as a message. */
  function track(result: unknown, ids: readonly string[]) {
    if (!isPromise(result)) return;
    if (controlled) {
      for (const id of ids) savingNow.current.add(id);
      setSavingIds(new Set(savingNow.current));
    }
    const settle = () => {
      if (!controlled) return;
      for (const id of ids) savingNow.current.delete(id);
      setSavingIds(new Set(savingNow.current));
    };
    void Promise.resolve(result).then(settle, (error) => {
      settle();
      console.error("H2 React File Browser: an edit was not saved.", error);
      notify(t("saveFailed"));
    });
  }
  /** Its next snapshot would undo the edit that is still on its way. */
  const isSaving = (ids: readonly string[]) =>
    ids.some((id) => savingNow.current.has(id));
  /** An edit was made in this tick, so `known` is out of date. */
  const editing = useRef(false);
  function beginEdit() {
    editing.current = true;
    queueMicrotask(() => {
      editing.current = false;
    });
  }
  function commit(next: Entry[], message: string, details: ActionDetails) {
    const permitted =
      details.type === "import"
        ? canUpload
        : details.type === "create"
          ? canCreate
          : canEdit;
    if (!permitted) return;
    const feature =
      details.type === "favorite"
        ? "favorites"
        : details.type === "tag"
          ? "tags"
          : details.type === "trash" || details.type === "restore"
            ? "trash"
            : details.type === "color"
              ? "colors"
              : undefined;
    if (feature && !features[feature]) return;
    const before: EditSnapshot = { items: known, place, query, feature };
    if (recordEdit(edits, before, next) === edits) {
      show(null);
      return;
    }
    const action = describe(next, details);
    if (isSaving(action.ids)) {
      show(null);
      notify(t("stillSaving"));
      return;
    }
    beginEdit();
    try {
      track(onFileAction?.(action), action.ids);
      onFilesChange?.(action.nextFiles);
    } finally {
      // An error in the host's callback must not lose the user's edit.
      if (controlled) show(null);
      else {
        const reversible = canEdit && details.type !== "delete";
        setEdits(
          reversible
            ? recordEdit(edits, { ...before, items }, action.nextFiles)
            : { undo: [], redo: [] },
        );
        setItems(action.nextFiles);
        clear();
        notify(message, reversible);
      }
    }
  }
  function canReplay(direction: keyof EditHistory) {
    const target = edits[direction].at(-1);
    return (
      canEdit &&
      !controlled &&
      !!target &&
      canRestoreSnapshot(target.items) &&
      (!target.feature || features[target.feature])
    );
  }
  function replay(direction: keyof EditHistory) {
    if (!canReplay(direction)) return;
    const feature = edits[direction].at(-1)?.feature;
    beginEdit();
    const step = stepEdit(edits, { items, place, query, feature }, direction);
    if (!step) return;
    const { snapshot: next, history } = step;
    setEdits(history);
    setItems(next.items);
    clear();
    // The folder may only exist in the restored entries.
    setPlace(
      validPlace(next.place)
        ? resolvePlace(
            next.place,
            [...next.items],
            folderIndex(next.items).byId,
          )
        : "root",
    );
    setQuery(controls.search ? next.query : "");
    if (next.place !== place || next.query !== query) {
      positions.current = { library: 0, desk: 0 };
      setVisitId((n) => n + 1);
    }
    const action = describeAction(items, next.items, { type: direction });
    track(onFileAction?.(action), action.ids);
    onFilesChange?.(next.items);
    notify(t(direction === "undo" ? "undone" : "redone"));
    container.current?.focus({ preventScroll: true });
  }
  const undo = () => replay("undo");
  const redo = () => replay("redo");
  function patch(
    ids: string[],
    changes: FileChanges,
    message: string,
    details: ActionDetails,
  ) {
    commit(updateEntries(known, ids, changes), message, details);
  }
  function tag(ids: string[], tag: number | undefined) {
    patch(ids, { tag }, t("tagChanged"), { type: "tag", tag });
  }
  /** Add all to favorites unless they already are. */
  const starred = (ids: readonly string[]) =>
    ids.every((id) => knownIndex.get(id)?.star);
  function star(ids: string[], star = !starred(ids)) {
    patch(ids, { star }, t(star ? "starred" : "unstarred"), {
      type: "favorite",
      star,
    });
  }
  function paint(ids: string[], color: string) {
    patch(ids, { color }, t("colorChanged"), { type: "color", color });
  }
  function canDownload(ids: readonly string[]) {
    return !!onDownload && ids.length > 0 && canBatch(ids, "download");
  }
  function download(ids: readonly string[]) {
    if (canDownload(ids))
      onDownload?.(ids.flatMap((id) => knownIndex.get(id) ?? []));
  }
  const nextColor = folderColors[folders.length % folderColors.length];
  function rename(
    item: Entry | undefined,
    name: string,
    keepFocus = false,
    target?: string,
  ) {
    if (item && !allowed(item, "rename")) return;
    if (item && item.name !== name && isSaving([item.id]))
      return t("stillSaving");
    const parent =
      item?.parent ??
      target ??
      (modal?.type === "create" ? modal.parent : undefined) ??
      folder?.id ??
      "root";
    const id = item?.id ?? newEntryId();
    if (item?.name === name) {
      refocus.current = keepFocus ? id : null;
      show(null);
      return;
    }
    if (!item && !canAdd(parent)) return t("notAllowed");
    const error = nameError(items, name, parent, item?.id);
    if (error) return t(error);
    refocus.current = keepFocus ? id : null;
    if (item)
      patch([item.id], { name }, t("renamed"), {
        type: "rename",
        name,
        previousName: item.name,
      });
    else {
      commit(
        [
          ...known,
          {
            id,
            parent,
            name,
            folder: true,
            date: Date.now(),
            ...(features.colors ? { color: nextColor } : {}),
          },
        ],
        t("created"),
        { type: "create", name, parentId: parent },
      );
      if (!controlled && mode === "library" && target === undefined) go(parent);
    }
  }
  const [clipboard, setClipboard] = useState<{
    ids: string[];
    cut: boolean;
    /** As they were, for a host that unloads the folder they came from. */
    entries: ReadonlyMap<string, Entry>;
  } | null>(null);
  const clipIds =
    clipboard?.ids.filter((id) => {
      const live = knownIndex.get(id);
      return live ? !live.deleted : controlled;
    }) ?? [];
  const previousItems = useRef(items);
  const previousKnown = useRef(known);
  const previousStatus = useRef(status);
  useLayoutEffect(() => {
    if (previousItems.current === items && previousStatus.current === status)
      return;
    previousStatus.current = status;
    const previous = previousKnown.current;
    previousItems.current = items;
    previousKnown.current = known;
    if (!controlled) return;
    // Keep view state by ID, even when the host re-creates every object.
    if (requestedPlace !== place) setPlace(place);
    const kept = selected;
    if (rawSelection.length !== selected.length && selectedIds === undefined)
      setSelected(kept);
    if (focus && !files.some((x) => x.id === focus)) {
      setFocus(null);
      if (mode === "preview") switchMode(previewOrigin);
    }
    if (modal?.item) {
      const live = get(modal.item.id);
      if (
        !live ||
        live.deleted !== modal.item.deleted ||
        !selectable.includes(live)
      )
        show(null);
      else if (live !== modal.item) show({ ...modal, item: live });
    } else if (modal?.type === "move" && !kept.length) show(null);
    if (clipboard) {
      const prior = new Set(previous.map((x) => x.id));
      const above = new Set(tree.path(place));
      const ids = clipIds.filter((id) => {
        const entry = clipboard.entries.get(id)!;
        const live = knownIndex.get(id);
        if (live) return !clipboard.cut || live.parent === entry.parent;
        // Its folder is still loaded without it, so the host removed it.
        // shortcut: the last file of a folder looks like an unloaded folder,
        // so the host has to refuse that paste. Upgrade with a host signal.
        return !(
          prior.has(id) &&
          (place === entry.parent ||
            known.some(
              (x) =>
                x.parent === entry.parent &&
                !x.folder === !entry.folder &&
                !above.has(x),
            ))
        );
      });
      if (ids.length !== clipboard.ids.length)
        setClipboard(ids.length ? { ...clipboard, ids } : null);
    }
  }, [items, status]);
  /** Whether the host lets this folder receive entries. */
  function canAdd(id: string) {
    const target = get(id);
    return id === "root" || (!!target && allowed(target, "add"));
  }
  const openFolder = folder?.id ?? (place === "root" ? "root" : null);
  const pasteTarget = openFolder && canAdd(openFolder) ? openFolder : null;
  // Trash and search results have no visible target for new entries.
  // Recent, Favorites and tags list entries from many folders.
  const addHere = pasteTarget !== null && !query;
  function stage(ids: string[], cut: boolean) {
    if (!canEdit || !ids.length || trashed) return;
    if (!canBatch(ids, cut ? "move" : "copy")) return;
    setClipboard({
      ids,
      cut,
      entries: new Map(ids.map((id) => [id, knownIndex.get(id)!])),
    });
    clear();
    notify(t(cut ? "cutReady" : "copyReady", { count: ids.length }));
    container.current?.focus({ preventScroll: true });
  }
  function canRemove(ids: readonly string[]) {
    return (
      canEdit &&
      deletionMode !== "disabled" &&
      (!trashed || features.emptyTrash) &&
      ids.length > 0 &&
      canBatch(ids, "delete") &&
      (deletionMode !== "permanent" ||
        ids.every((id) => {
          // Only an action can name an entry of another page as deleted.
          const item = onFileAction ? knownIndex.get(id) : get(id);
          return item && !item.deleted;
        }))
    );
  }
  /** Name what keeps a selection from being deleted. */
  function undeletable(ids: readonly string[]) {
    const id =
      canEdit && deletionMode !== "disabled"
        ? firstDenied(ids, "delete")
        : undefined;
    const item = id === undefined ? undefined : knownIndex.get(id);
    return item && t("cannotDelete", { name: item.name });
  }
  function requestRemoval(ids: readonly string[]) {
    if (!canRemove(ids)) return;
    if (deletionMode === "permanent" || trashed)
      show({ type: "delete", ids: [...new Set(ids)] });
    else trash(ids);
  }
  function trash(ids: readonly string[]) {
    const next = trashEntries(known, ids);
    commit(next, t("trashed"), { type: "trash" });
    if (!controlled && next.some((x) => x.id === place && x.deleted))
      go("root");
  }
  function confirmDeletion(ids: readonly string[]) {
    if ((deletionMode !== "permanent" && !trashed) || !canRemove(ids)) {
      show(null);
      return;
    }
    const next = (trashed ? purgeEntries : deleteEntries)(known, ids);
    const details = { type: "delete", requestedIds: ids } as const;
    if (controlled && onFileAction) {
      const action = describe(next, details);
      if (isSaving(action.ids)) {
        show(null);
        notify(t("stillSaving"));
        return;
      }
      if (
        !action.ids.length ||
        action.ids.some((id) => deletingIds.current.has(id))
      ) {
        show(null);
        return;
      }

      const affected = new Set(action.ids);
      for (const id of affected) deletingIds.current.add(id);
      function release() {
        for (const id of affected) deletingIds.current.delete(id);
      }

      show(null);
      let result: unknown;
      try {
        result = onFileAction(action);
      } catch {
        release();
        notify(t("deleteFailed"));
        return;
      }
      if (isPromise(result)) {
        setPendingDeleteIds(new Set(deletingIds.current));
        if (selected.some((id) => affected.has(id)))
          setSelected(selected.filter((id) => !affected.has(id)));
        const settle = () => {
          release();
          setPendingDeleteIds(new Set(deletingIds.current));
        };
        void Promise.resolve(result).then(settle, () => {
          settle();
          notify(t("deleteFailed"));
        });
      } else {
        release();
      }
      onFilesChange?.(action.nextFiles);
      return;
    }
    commit(next, t("permanentlyDeleted"), details);
    if (!controlled && get(place) && !next.some((item) => item.id === place))
      go("root");
  }
  function paste(target = pasteTarget) {
    if (!clipboard || !clipIds.length || !target) return;
    const unloaded = clipIds.flatMap((id) =>
      knownIndex.has(id) ? [] : clipboard.entries.get(id)!,
    );
    const success = move(clipIds, target, !clipboard.cut, unloaded);
    if (controlled) return;
    if (success && clipboard.cut) setClipboard(null);
    if (success && query) setQuery("");
  }
  function move(
    ids: string[],
    target: string,
    copy = false,
    unloaded: readonly Entry[] = [],
  ) {
    const permission = copy ? "copy" : "move";
    const loaded = unloaded.length
      ? ids.filter((id) => knownIndex.has(id))
      : ids;
    if (
      !canBatch(loaded, permission) ||
      !unloaded.every((item) => allowed(item, permission))
    )
      return;
    if (!canAdd(target)) {
      notify(t("notAllowed"));
      return;
    }
    const result = transferEntries(
      unloaded.length ? [...known, ...unloaded] : known,
      ids,
      target,
      copy ? newEntryId : undefined,
    );
    if (!result.count) {
      notify(t(result.blocked ? "invalidTarget" : "sameLocation"));
      return;
    }
    commit(
      unloaded.length
        ? result.items.filter((item) => !unloaded.includes(item))
        : result.items,
      t(copy ? "copiedItems" : "moved", {
        count: result.count,
        folder: get(target)?.name || places.root,
      }),
      copy
        ? { type: "copy", targetId: target, copies: result.copies }
        : { type: "move", targetId: target },
    );
    return true;
  }
  function restore(ids: string[]) {
    if (!canBatch(ids, "delete")) return;
    commit(restoreFiles(known, ids), t("restored", { count: ids.length }), {
      type: "restore",
    });
  }
  const [importRevision, setImportRevision] = useState(0);
  useEffect(() => {
    const owned = objectUrls.current;
    const root = container.current;
    return () => {
      // Activity and Strict Mode run this and keep the panel in the document.
      // shortcut: a panel removed while hidden keeps its uploads in memory until
      // the page closes. Watch for the removal if hosts report memory growth.
      if (root?.isConnected) return;
      for (const url of owned) URL.revokeObjectURL(url);
      owned.clear();
    };
  }, []);
  // Original uploads stay downloadable while reachable from redo or undo.
  useEffect(() => {
    const owned = objectUrls.current;
    if (!owned.size) return;
    const unused = new Set(owned);
    for (const snapshot of [{ items }, ...edits.undo, ...edits.redo]) {
      for (const item of snapshot.items) if (item.url) unused.delete(item.url);
      if (!unused.size) return;
    }
    for (const url of unused) {
      URL.revokeObjectURL(url);
      owned.delete(url);
    }
  }, [items, edits, importRevision]);
  function upload(
    incoming: FileList | readonly File[] | null,
    errors: UploadRejection[] = [],
    paths: ReadonlyMap<File, string> = new Map(),
    target?: string,
  ) {
    if (!canUpload || !incoming) return;
    const { files: accepted, rejected } = validateFiles(
      Array.from(incoming),
      uploadOptions,
      errors,
      paths,
    );
    if (rejected.length) onUploadRejected?.(rejected);
    const reasons = {
      type: "rejectType",
      size: "rejectSize",
      count: "rejectCount",
      folder: "rejectFolder",
      unreadable: "rejectUnreadable",
    } as const;
    const rejectedMessage =
      t("rejectedFiles", { count: rejected.length }) +
      rejected
        .slice(0, 3)
        .map(({ name, reason }) => `\n${name} (${t(reasons[reason])})`)
        .join("") +
      (rejected.length > 3 ? "\n…" : "");
    if (!accepted.length) {
      if (rejected.length) notify(rejectedMessage);
      return;
    }
    const parent = target ?? folder?.id ?? "root";
    if (!canAdd(parent)) {
      notify(t("notAllowed"));
      return;
    }
    const preserve =
      uploadOptions?.allowFolders && uploadOptions.preserveStructure;
    const { entries: added, uploads } = imported(
      accepted,
      parent,
      items,
      preserve ? paths : undefined,
    );
    for (const entry of added) if (entry.url) objectUrls.current.add(entry.url);
    if (picker)
      for (const { entryId, file } of uploads)
        uploaded.current.set(entryId, file);
    commit([...added, ...known], t("added", { count: accepted.length }), {
      type: "import",
      parentId: parent,
      files: accepted,
      ...(preserve ? { uploads } : {}),
    });
    if (rejected.length) notify(rejectedMessage, canEdit && !controlled);
    if (controlled) {
      setImportRevision((n) => n + 1);
      return;
    }
    if (target !== undefined) return;
    go(parent);
    reveal.current = added[0].id;
  }
  /** An entry to scroll to once it is in the list. */
  const reveal = useRef<string | null>(null);
  useEffect(() => {
    // The lists read it first. A filter can also hide the new entry.
    reveal.current = null;
  }, [items]);
  const latest = useRef({ place, upload, get });
  useLayoutEffect(() => {
    latest.current = { place, upload, get };
  });
  function receiveDrop(data: DataTransfer, target?: string) {
    const root = container.current;
    void collectDrop(data, !!uploadOptions?.allowFolders).then(
      ({ files, rejected, paths }) => {
        const now = latest.current;
        const folder = target && now.get(target);
        if (
          root?.isConnected &&
          (target === undefined
            ? now.place === place
            : target === "root" || (folder && !folder.deleted))
        )
          now.upload(files, rejected, paths, target);
      },
    );
  }
  function toggle(id: string, shift: boolean, additive: boolean) {
    const selected = selection();
    const entry = get(id);
    if (entry && isDeletePending(entry)) return;
    if (picker) {
      if (!selectionEntry(id)) return;
      if (!multiple) {
        setSelected(selected.includes(id) ? [] : [id]);
        return;
      }
      if (!selected.includes(id) && selected.length >= limit) {
        notify(t("pickLimit", { count: limit }));
        return;
      }
    }
    if (!shift) {
      anchor.current = id;
      setSelected((s) => toggleSelection(s, id));
      return;
    }
    const base =
      anchor.current && selected.includes(anchor.current)
        ? anchor.current
        : selected.at(-1);
    anchor.current = base ?? id;
    const rows =
      columns.find((column) => column.rows.some((x) => x.id === id))?.rows ??
      selectable;
    const range = rangeSelection(
      rows.map((x) => x.id),
      base,
      id,
    );
    setSelected(
      additive || acrossLocations
        ? [...new Set([...selected, ...range])]
        : range,
    );
  }
  function activate(item: Entry, e: React.MouseEvent, checkbox = false) {
    const additive = e.ctrlKey || e.metaKey;
    if (
      (picker && !item.folder) ||
      checkbox ||
      mode === "organize" ||
      e.shiftKey ||
      additive
    )
      toggle(item.id, e.shiftKey, additive);
    else open(item);
  }
  function entryProps(item: Entry) {
    if (isDeletePending(item)) {
      return {
        "data-entry": item.id,
        "data-delete-pending": true,
        "aria-busy": true,
        "aria-disabled": true,
        onClickCapture: (e: React.SyntheticEvent) => {
          e.preventDefault();
          e.stopPropagation();
        },
      };
    }
    function actions(e: React.SyntheticEvent) {
      e.preventDefault();
      e.stopPropagation();
      const target = e.currentTarget;
      const point = isElement(target)
        ? menuPoint(target, e.nativeEvent)
        : undefined;
      if (point && isElement(target) && !target.contains(activeElement(target)))
        target.querySelector("button")?.focus({ preventScroll: true });
      show({ type: "actions", item, point });
    }
    return {
      ...dragProps(item),
      "data-entry": item.id,
      ...(savingIds.has(item.id)
        ? { "data-saving": true, "aria-busy": true }
        : {}),
      onContextMenu: actions,
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
        if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10"))
          return actions(e);
        if (
          e.key === " " &&
          isElement(e.target) &&
          !e.target.closest(".icon,input,select,textarea,[contenteditable]") &&
          (!keys.match(e.nativeEvent) || keys.match(e.nativeEvent) === "quick")
        ) {
          e.preventDefault();
          if (e.repeat) return;
          if (
            !picker &&
            keys.match(e.nativeEvent) === "quick" &&
            !e.target.closest(".check")
          ) {
            if (allowed(item, "preview")) show({ type: "quick", item });
          } else toggle(item.id, e.shiftKey, e.ctrlKey || e.metaKey);
        }
      },
    };
  }
  function open(item: Entry, explicitPreview = false) {
    if (isDeletePending(item)) return;
    if (item.folder) {
      go(item.deleted ? trashPlace(item.id) : item.id);
      return;
    }
    if (!allowed(item, "preview")) return;
    onFileOpen?.(item);
    if (fileOpenMode === "host" && !explicitPreview) return;
    if (mode !== "preview") {
      previewTrigger.current = item.id;
      setPreviewOrigin(mode);
    }
    setFocus(item.id);
    switchMode("preview");
  }
  usePreviewHistory(
    previewHistory,
    mode === "preview" ? current?.id : undefined,
    () => switchMode(previewOrigin),
    (id) => {
      const item = previews.find((entry) => entry.id === id);
      if (!item || disabled || status !== "ready" || modal) return false;
      open(item, true);
      return true;
    },
  );
  function step(delta: number) {
    if (!previews.length) return;
    setFocus(
      previews[
        (previews.indexOf(current) + delta + previews.length) % previews.length
      ].id,
    );
  }
  const draggingIds = useRef<string[]>([]);
  const channel = transfers?.channel;
  useLayoutEffect(
    () =>
      channel?.subscribe(() => {
        if (!channel.snapshot()) draggingIds.current = [];
      }),
    [channel],
  );
  useLayoutEffect(() => {
    if (canEdit) return;
    // Pending targets must not survive the host switching data states.
    draggingIds.current = [];
    anchor.current = null;
    if (selectedIds === undefined && !acrossLocations) clear();
    else {
      setDrawer(false);
      show(null);
    }
    setClipboard(null);
    setToast(null);
    setDragging(false);
    setWide(false);
    setFocus(null);
    if (mode === "preview" || mode === "organize") setMode("library");
  }, [status, canEdit, disabled]);
  function dragProps(item: Entry) {
    if (
      !canEdit ||
      item.deleted ||
      !allowed(item, "move") ||
      naming?.item?.id === item.id
    )
      return {};
    return {
      draggable: true,
      onDragEnd: () => {
        transfers?.channel.finish(transfers.panelId);
        draggingIds.current = [];
      },
      onDragStart: (e: DragEvent<HTMLElement>) => {
        const ids = selected.includes(item.id) ? selected : [item.id];
        if (!canBatch(ids, "move")) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.setData("application/x-h2fb", "files");
        draggingIds.current = ids;
        transfers?.channel.begin(transfers.panelId, ids);
        e.dataTransfer.effectAllowed = "copyMove";
        setSelected(ids);
      },
    };
  }
  /** Alt copies on macOS and Ctrl on Windows and Linux. */
  const copies = (e: DragEvent) => e.altKey || e.ctrlKey;
  /** Whether these can go there: not into themselves or where they already are. */
  function canPlace(ids: readonly string[], id: string, copy = false) {
    return (
      canAdd(id) &&
      !tree.path(id).some((folder) => ids.includes(folder.id)) &&
      (copy || ids.some((x) => knownIndex.get(x)?.parent !== id))
    );
  }
  const canDrop = (id: string, copy: boolean) =>
    draggingIds.current.length > 0 &&
    canPlace(draggingIds.current, id, copy) &&
    // Moving was checked when the drag started.
    (!copy || canBatch(draggingIds.current, "copy"));
  function destination(id: string) {
    const target = get(id);
    if ((!canEdit && !canUpload) || (target && isDeletePending(target)))
      return {};
    if (!canAdd(id))
      return {
        // Refuse here, or the open folder behind it would take the files.
        onDragOver: (e: DragEvent<HTMLElement>) => {
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = "none";
          setDragging(false);
        },
      };
    return {
      onDragOver: (e: DragEvent<HTMLElement>) => {
        if (canUpload && e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.classList.add("over");
          // This folder receives the files, not the open one.
          setDragging(false);
          return;
        }
        if (
          e.dataTransfer.types.includes("application/x-h2fb") &&
          canDrop(id, copies(e))
        ) {
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = copies(e) ? "copy" : "move";
          // A folder row inside a column marks itself, not the column.
          for (const node of container.current?.querySelectorAll(".over") ?? [])
            if (node !== e.currentTarget) node.classList.remove("over");
          e.currentTarget.classList.add("over");
        }
      },
      onDragLeave: (e: DragEvent<HTMLElement>) => {
        if (
          !isNode(e.relatedTarget) ||
          !e.currentTarget.contains(e.relatedTarget)
        )
          e.currentTarget.classList.remove("over");
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        e.currentTarget.classList.remove("over");
        if (canUpload && e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
          receiveDrop(e.dataTransfer, id);
          return;
        }
        const data = e.dataTransfer.getData("application/x-h2fb");
        if (data && canDrop(id, copies(e))) {
          e.preventDefault();
          e.stopPropagation();
          move(draggingIds.current, id, copies(e));
          draggingIds.current = [];
        }
      },
    };
  }
  const [toastHeld, holdToast] = useState(false);
  useEffect(() => {
    if (!toast) holdToast(false);
    if (!toast || toastHeld) return;
    const timer = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(timer);
  }, [toast, toastHeld]);
  /** What Escape closes or clears in the panel, if anything. */
  function escapeAction(target: Element | null) {
    if (disabled || status !== "ready") return;
    if (modal) return () => show(null);
    if (drawer) return () => setDrawer(false);
    if (wide) return () => setWide(false);
    if (target === search.current && (filter || typing))
      return () => {
        setQuery("");
        resetVisibleSelection();
        container.current?.focus({ preventScroll: true });
      };
    if (mode === "preview") return () => switchMode(previewOrigin);
    if (picker) return onCancel || selected.length ? cancel : undefined;
    if (selected.length) return clear;
    if (query) return () => setQuery("");
    if (mode === "organize") return () => switchMode("library");
  }
  /** Runs after the panel's own controls and before the host's handlers. */
  function handleEscape(e: React.KeyboardEvent<HTMLElement>) {
    if (
      e.key !== "Escape" ||
      e.nativeEvent.isComposing ||
      e.keyCode === 229 ||
      !isElement(e.target) ||
      e.target.closest(".h2fb") !== e.currentTarget
    )
      return;
    const action = escapeAction(e.target);
    if (!action) return;
    e.preventDefault();
    e.stopPropagation();
    action();
  }
  useLayoutEffect(() => {
    if (!managedSurface) return;
    // Modal libraries listen on the document before the event reaches the panel.
    // They leave an Escape alone when its default is already prevented.
    const view = container.current?.ownerDocument.defaultView ?? window;
    function claim(e: KeyboardEvent) {
      const target = eventTarget(e);
      if (
        e.key === "Escape" &&
        !e.isComposing &&
        e.keyCode !== 229 &&
        isElement(target) &&
        target.closest(".h2fb") === container.current &&
        escapeAction(target)
      )
        e.preventDefault();
    }
    view.addEventListener("keydown", claim, true);
    return () => view.removeEventListener("keydown", claim, true);
  });
  // Shortcuts must be ready as soon as the first interactive frame appears.
  useLayoutEffect(() => {
    if (!managedSurface || status !== "ready" || disabled) return;
    const view = container.current?.ownerDocument.defaultView ?? window;
    const ownerRoot = (container.current?.getRootNode() ??
      document) as Document;
    function handle(e: KeyboardEvent) {
      const target = eventTarget(e);
      if (!isElement(target)) return;
      if (target.closest("[data-h2fb-brand]")) return;
      const owner = target.closest(".h2fb");
      if (
        owner !== container.current &&
        (owner ||
          !globalShortcuts ||
          ownerRoot.querySelectorAll(".h2fb").length !== 1)
      )
        return;
      if (modal || e.isComposing || e.keyCode === 229 || e.defaultPrevented)
        return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === "Escape") {
        // With global shortcuts the key can come from outside the panel.
        const action = owner ? undefined : escapeAction(target);
        if (action) e.preventDefault();
        action?.();
        return;
      }
      if (target.closest("input,select,textarea,[contenteditable],video,audio"))
        return;
      const shortcut = keys.match(e);
      const targetId =
        target.closest<HTMLElement>("[data-entry]")?.dataset.entry ??
        selected.at(-1);
      const entry = targetId ? get(targetId) : undefined;
      const item = entry && !isDeletePending(entry) ? entry : undefined;
      if (shortcut === "commands") {
        e.preventDefault();
        show({ type: "commands", item });
        return;
      }
      if (
        shortcut === "quick" &&
        mode !== "preview" &&
        item &&
        (e.key !== " " || !target.closest("button,a"))
      ) {
        e.preventDefault();
        if (!e.repeat && allowed(item, "preview"))
          show({ type: "quick", item });
        return;
      }
      if (shortcut === "search" && controls.search) {
        e.preventDefault();
        const focusSearch = () => {
          search.current?.focus({ preventScroll: true });
          search.current?.select();
        };
        if (wide) {
          setWide(false);
          requestAnimationFrame(focusSearch);
        } else focusSearch();
        return;
      }

      if (mode !== "preview" && shortcut === "trash" && canRemove(selected)) {
        e.preventDefault();
        requestRemoval(selected);
        return;
      }
      if (
        mode === "library" &&
        (shortcut === "back" || shortcut === "forward") &&
        (shortcut === "back" ? past.length : future.length) > 0
      ) {
        e.preventDefault();
        navigate(shortcut === "back");
        return;
      }
      if (canEdit && mode !== "preview" && !trashed) {
        if (
          (shortcut === "copy" || shortcut === "cut") &&
          selected.length &&
          !highlighted(container.current)
        ) {
          e.preventDefault();
          stage(selected, shortcut === "cut");
          return;
        }
        if (shortcut === "paste" && clipIds.length && pasteTarget) {
          e.preventDefault();
          paste();
          return;
        }
      }
      if (
        canEdit &&
        !controlled &&
        (shortcut === "undo" || shortcut === "redo")
      ) {
        e.preventDefault();
        if (shortcut === "redo") redo();
        else undo();
        return;
      }
      if (shortcut === "help") {
        e.preventDefault();
        show({ type: "help" });
        return;
      }
      if (mode === "preview") {
        if (e.altKey || mod) {
          if (previewHistory && e.altKey && e.key === "ArrowLeft") {
            e.preventDefault();
            switchMode(previewOrigin);
          }
          return;
        }
        if (scrollsSideways(target)) return;
        if (e.key === "ArrowRight") step(rtl ? -1 : 1);
        if (e.key === "ArrowLeft") step(rtl ? 1 : -1);
        if (e.key === " " && target.tagName !== "BUTTON") {
          e.preventDefault();
          setWide((w) => !w);
        }
      } else if (shortcut === "selectAll") {
        e.preventDefault();
        anchor.current = null;
        selectVisible();
      }
    }
    view.addEventListener("keydown", handle);
    return () => view.removeEventListener("keydown", handle);
  });
  // Context menus open as popovers at the pointer, or under the invoking element
  // for keyboard and buttons. Touch buttons and placement "center" keep the dialog.
  function menuPoint(
    target: HTMLElement,
    event?: Event,
  ): MenuPoint | undefined {
    menuOpener.current = target;
    if (itemMenu?.placement === "center") return;
    if (
      event &&
      "clientX" in event &&
      ((event as MouseEvent).clientX || (event as MouseEvent).clientY)
    ) {
      const { clientX: x, clientY: y } = event as MouseEvent;
      return { x, y, top: y };
    }
    if (
      target.ownerDocument.defaultView?.matchMedia("(pointer: coarse)").matches
    )
      return;
    const box = target.getBoundingClientRect();
    const rtl = getComputedStyle(target).direction === "rtl";
    return { x: rtl ? box.right : box.left, y: box.bottom, top: box.top };
  }
  function resetVisibleSelection() {
    if (!acrossLocations) setSelected([]);
  }
  function selectVisible() {
    const ids = openRows.map((item) => item.id);
    setSelected(acrossLocations ? [...selected, ...ids] : ids);
  }
  const ready = !disabled && status === "ready" && !modal;
  const handle: FileBrowserHandle = {
    resetPreferences,
    navigateTo(id) {
      if (!ready || resolvePlace(id) !== id) return false;
      if (mode !== "library") switchMode("library");
      go(id);
      return true;
    },
    openPreview(id) {
      const item = previews.find((x) => x.id === id);
      if (!ready || !item || isDeletePending(item)) return false;
      open(item, true);
      return true;
    },
    selectAll() {
      if (!ready || mode === "preview") return false;
      selectVisible();
      return true;
    },
    clearSelection() {
      if (!ready) return false;
      setSelected([]);
      return true;
    },
    focusSearch() {
      if (!ready || !controls.search || !search.current) return false;
      search.current.focus();
      search.current.select();
      return true;
    },
    upload(files, folderId) {
      if (!ready || !canUpload || editing.current) return false;
      upload(files, [], undefined, folderId);
      return editing.current;
    },
    createFolder(name, parentId) {
      if (!ready || !canCreate || editing.current) return false;
      const error = rename(undefined, name.trim(), false, parentId);
      if (error) notify(error);
      return !error;
    },
    undo() {
      if (!ready || editing.current || !canReplay("undo")) return false;
      undo();
      return true;
    },
    notify(message) {
      notify(message);
      return true;
    },
  };
  const drive = {
    transfers,
    sharing,
    versionHistory,
    pagination,
    lazyFolders: !disabled && status === "ready" ? lazyFolders : undefined,
    lazy,
    bulkRename,
    rtl,
    keys,
    filters,
    filterValue,
    customFilters,
    applyFilters,
    applyNames(names: ReadonlyMap<string, string>) {
      if (!bulkRename || !canEdit || trashed || !names.size) return;
      commit(
        known.map((item) =>
          names.has(item.id) ? { ...item, name: names.get(item.id)! } : item,
        ),
        t("renamed"),
        { type: "bulkRename", names },
      );
    },
    handle,
    allowed,
    canBatch,
    previews,
    picker,
    eligible,
    confirming,
    confirm,
    cancel,
    choices,
    limit,
    ...i18n,
    controls,
    features,
    places,
    tags,
    tagLabel,
    typing,
    typeQuery,
    ranked,
    searchResults,
    setByRelevance,
    localScope,
    setSearchScope,
    showInFolder,
    canPlace,
    canEdit,
    canUpload,
    canCreate,
    readOnly,
    disabled,
    status,
    statusContent,
    skeleton,
    detailsPanel,
    slots,
    hoverPreview,
    gestures: {
      swipe:
        gestures !== false &&
        (typeof gestures !== "object" || gestures.swipe !== false),
      longPress:
        gestures === true ||
        (typeof gestures === "object" && gestures.longPress === true),
      pinch:
        gestures === true ||
        (typeof gestures === "object" && gestures.pinch === true),
    },
    onRetry,
    toolbar,
    plugins: plugins ?? experimentalPlugins,
    itemMenu,
    resetPreferences: preferences?.key ? resetPreferences : undefined,
    editor,
    settings: settings || undefined,
    settingsTitle: settings ? t("settings") : t("appearance"),
    appearance,
    canChangeAppearance,
    changeAppearance,
    renderFileCard,
    renderFolderCard,
    renderFileBadge,
    renderFileFooter,
    fileIcon,
    renderers,
    limits: { ...previewLimits, ...customLimits },
    previewRequest,
    available,
    container,
    showDemoInfo,
    canSwitchLocale: locale === undefined || !!onLocaleChange,
    dragging,
    setDragging,
    upload,
    receiveDrop,
    handleEscape,
    toast,
    setToast,
    holdToast,
    reveal,
    language,
    changeLanguage,
    previewOrigin,
    items,
    known,
    folders,
    counts,
    folderCount,
    tree,
    navigate,
    canGoBack: past.length > 0,
    canGoForward: future.length > 0,
    place,
    trashed,
    trashPath,
    canAdd,
    undeletable,
    title,
    folder,
    waitingFolder,
    naming,
    refocus,
    nextColor,
    go,
    mode,
    switchMode,
    query,
    setQuery,
    search,
    input,
    folderInput,
    uploadOptions,
    drawer,
    setDrawer,
    sort,
    setSort,
    layout,
    setLayout,
    list:
      customColumns && mode === "library" && layout === "list"
        ? list
        : undefined,
    columns,
    thumbnail,
    setThumbnail,
    side,
    replacement,
    sideCollapsed: !!side.collapsible && collapsed && !drawer,
    setCollapsed,
    sidebar,
    setSidebar,
    pane,
    setPane,
    files,
    dirs,

    selected,
    selectedEntries,
    selection,
    editing,
    selectionBasket,
    canConfirm,
    saveAs,
    copyDetails,
    savedSearches,
    conflicts,
    searches,
    changeSearches,
    getSelectionItem: (id: string) => knownIndex.get(id),
    resetVisibleSelection,
    selectVisible,
    menuPoint,
    menuOpener,
    setSelected,
    activate,
    toggle,
    selectable,
    openRows,
    current,
    open,
    step,
    setFocus,
    wide,
    setWide,
    show,
    modal,
    move,
    stage,
    deletionMode,
    pendingDeleteCount: pendingDeleteIds.size,
    savingCount: savingIds.size,
    isDeletePending,
    canRemove,
    requestRemoval,
    trash,
    confirmDeletion,
    said,
    paste,
    clipIds,
    clipboard,
    setClipboard,
    openFolder,
    pasteTarget,
    addHere,
    entryProps,
    destination,
    star,
    starred,
    tag,
    paint,
    canDownload,
    download,
    rename,
    restore,
    get,
    notify,
    undo,
    redo,
    controlled,
    canUndo: canReplay("undo"),
    canRedo: canReplay("redo"),
    scrolling,
  };
  return drive;
}
export const Context = createContext<ReturnType<typeof useFileBrowser> | null>(
  null,
);
export function useDrive() {
  const drive = useContext(Context);
  if (!drive) throw new Error("Missing FileBrowser context");
  return drive;
}
