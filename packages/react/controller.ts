import {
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
  recordEdit,
  stepEdit,
  type Sort,
  nameError,
  normalizeTree,
  folderIndex,
  transferEntries,
  trashEntries,
  restoreFiles,
  updateEntries,
  usedNames,
  visibleEntries,
  toggleSelection,
  rangeSelection,
} from "@folio/core";
import { catalogs, createI18n, type Catalogs } from "@folio/locales";
import { imported } from "./browser";

export interface FileManagerProps {
  initialFiles?: readonly Entry[];
  defaultView?: "grid" | "list";
  locale?: string;
  onLocaleChange?: (language: string) => void;
  translations?: Catalogs;
  onFileOpen?: (item: Entry) => void;
  onFilesChange?: (items: readonly Entry[]) => void;
  globalShortcuts?: boolean;
  showDemoInfo?: boolean;
  className?: string;
}

export type DialogState =
  | { type: "create"; parent?: string; item?: undefined }
  | { type: "help" | "move"; item?: Entry }
  | { type: "actions" | "rename" | "tag"; item: Entry };

interface Visit {
  place: string;
  query: string;
  selected: string[];
  sort: number;
  list: boolean;
  offsets: { library: number; desk: number };
}
type Mode = "library" | "preview" | "organize";
const sortOrder: Sort[] = ["newest", "name", "size"];
export function useFileManager({
  initialFiles = [],
  defaultView = "grid",
  locale,
  translations,
  onLocaleChange,
  onFilesChange,
  onFileOpen,
  globalShortcuts = false,
  showDemoInfo = false,
}: FileManagerProps) {
  const container = useRef<HTMLDivElement>(null);
  const [localLanguage, setLanguage] = useState("en");
  const available = useMemo(
    () => ({ ...catalogs, ...translations }),
    [translations],
  );
  const i18n = useMemo(
    () => createI18n(locale ?? localLanguage, available),
    [locale, localLanguage, available],
  );
  const { language, places, labels, t } = i18n;
  function changeLanguage(next: string) {
    setLanguage(next);
    onLocaleChange?.(next);
    setToast(null);
  }
  const [items, setItems] = useState<readonly Entry[]>(() =>
    normalizeTree(initialFiles),
  );
  const [mode, setMode] = useState<Mode>("library");
  const [place, setPlace] = useState("root");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [modal, show] = useState<DialogState | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    undoable: boolean;
  } | null>(null);
  const [list, setList] = useState(defaultView === "list");
  const [wide, setWide] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [edits, setEdits] = useState<EditHistory>({ undo: [], redo: [] });
  const scrolling = useRef<HTMLDivElement>(null);

  const tree = useMemo(() => folderIndex(items), [items]);
  const { folders } = tree;
  const folder = folders.find((x) => x.id === place);
  const title = folder?.name || places[place] || labels[Number(place.slice(3))];
  const get = (id: string) => items.find((x) => x.id === id);
  const visible = useMemo(
    () =>
      visibleEntries(items, { place, query, language, sort: sortOrder[sort] }),
    [items, place, query, language, sort],
  );
  const files = visible.filter((x) => !x.folder);
  const dirs = visible.filter((x) => x.folder);
  const selectable = mode === "organize" ? files : [...dirs, ...files];
  const anchor = useRef<string | null>(null);
  const current = files.find((x) => x.id === focus) || files[0];
  const [previewOrigin, setPreviewOrigin] =
    useState<Exclude<Mode, "preview">>("library");
  const positions = useRef({ library: 0, desk: 0 });
  const [past, setPast] = useState<Visit[]>([]);
  const [future, setFuture] = useState<Visit[]>([]);
  const [visitId, setVisitId] = useState(0);
  useLayoutEffect(() => {
    if (mode === "preview") container.current?.focus({ preventScroll: true });
    if (scrolling.current)
      scrolling.current.scrollTop =
        mode === "library" ? positions.current.library : positions.current.desk;
  }, [mode, visitId]);
  function captureScroll() {
    if (!scrolling.current) return;
    if (mode === "library")
      positions.current.library = scrolling.current.scrollTop;
    if (mode === "organize")
      positions.current.desk = scrolling.current.scrollTop;
  }
  const notify = (message: string, undoable = false) =>
    setToast({ message, undoable });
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
      list,
      offsets: { ...positions.current },
    };
  }
  function visit(next: Visit) {
    const valid =
      tree.byId.has(next.place) ||
      Object.hasOwn(places, next.place) ||
      /^tag[0-2]$/.test(next.place);
    const location = valid ? next.place : "root";
    const ids = new Set(
      visibleEntries(items, {
        place: location,
        query: next.query,
        language,
        sort: sortOrder[next.sort],
      }).map((x) => x.id),
    );
    clear();
    setPlace(location);
    setQuery(next.query);
    setSort(next.sort);
    setList(next.list);
    setSelected(next.selected.filter((id) => ids.has(id)));
    setFocus(null);
    positions.current = { ...next.offsets };
    setVisitId((value) => value + 1);
  }
  function go(next: string) {
    if (next === place && !query) {
      clear();
      return;
    }
    setPast([...past, snapshot()]);
    setFuture([]);
    visit({
      place: next,
      query: "",
      selected: [],
      sort,
      list,
      offsets: { library: 0, desk: 0 },
    });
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
    setMode(next);
  }
  // A deleted row or dismissed dialog can take the shortcut target with it.
  const hadFocus = useRef(false);
  useLayoutEffect(() => {
    if (hadFocus.current && document.activeElement === document.body)
      container.current?.focus({ preventScroll: true });
    hadFocus.current = false;
  }, [items]);
  function commit(next: Entry[], message: string) {
    const history = recordEdit(edits, { items, place, query }, next);
    if (history === edits) {
      show(null);
      return;
    }
    hadFocus.current = !!container.current?.contains(document.activeElement);
    setEdits(history);
    setItems(next);
    onFilesChange?.(next);
    clear();
    notify(message, true);
  }
  function replay(direction: keyof EditHistory) {
    const step = stepEdit(edits, { items, place, query }, direction);
    if (!step) return;
    const { snapshot: next, history } = step;
    setEdits(history);
    setItems(next.items);
    clear();
    setPlace(next.place);
    setQuery(next.query);
    if (next.place !== place || next.query !== query) {
      positions.current = { library: 0, desk: 0 };
      setVisitId((n) => n + 1);
    }
    onFilesChange?.(next.items);
    notify(t(direction === "undo" ? "undone" : "redone"));
    container.current?.focus({ preventScroll: true });
  }
  const undo = () => replay("undo");
  const redo = () => replay("redo");
  function patch(ids: string[], changes: FileChanges, message: string) {
    commit(updateEntries(items, ids, changes), message);
  }
  function star(item: Entry) {
    patch(
      [item.id],
      { star: !item.star },
      item.star ? t("unstarred") : t("starred"),
    );
  }
  function rename(item: Entry | undefined, name: string) {
    const parent =
      item?.parent ??
      (modal?.type === "create" ? modal.parent : undefined) ??
      folder?.id ??
      "root";
    const error = nameError(items, name, parent, item?.id);
    if (error) return t(error);
    if (item?.name === name) {
      show(null);
      return;
    }
    if (item) patch([item.id], { name, date: Date.now() }, t("renamed"));
    else {
      commit(
        [
          ...items,
          {
            id: crypto.randomUUID(),
            parent,
            name,
            folder: true,
            date: Date.now(),
            color: ["blue", "orange", "green", "violet"][folders.length % 4],
          },
        ],
        t("created"),
      );
      if (mode === "library") go(parent);
    }
  }
  const [clipboard, setClipboard] = useState<{
    ids: string[];
    cut: boolean;
  } | null>(null);
  const clipIds =
    clipboard?.ids.filter((id) =>
      items.some((item) => item.id === id && !item.deleted),
    ) ?? [];
  const pasteTarget = folder?.id ?? (place === "root" ? "root" : null);
  function stage(ids: string[], cut: boolean) {
    if (!ids.length || place === "trash") return;
    setClipboard({ ids, cut });
    clear();
    notify(t(cut ? "cutReady" : "copyReady", { count: ids.length }));
    container.current?.focus({ preventScroll: true });
  }
  function trash(ids: string[]) {
    const next = trashEntries(items, ids);
    commit(next, t("trashed"));
    if (next.some((x) => x.id === place && x.deleted)) go("root");
  }
  function paste(target = pasteTarget) {
    if (!clipboard || !clipIds.length || !target) return;
    const success = move(clipIds, target, !clipboard.cut);
    if (success && clipboard.cut) setClipboard(null);
    if (success && query) setQuery("");
  }
  function move(ids: string[], target: string, copy = false) {
    const result = transferEntries(
      items,
      ids,
      target,
      copy ? () => crypto.randomUUID() : undefined,
    );
    if (!result.count) {
      notify(t(result.blocked ? "invalidTarget" : "sameLocation"));
      return;
    }
    commit(
      result.items,
      t(copy ? "copiedItems" : "moved", {
        count: result.count,
        folder: get(target)?.name || places.root,
      }),
    );
    return true;
  }
  function restore(ids: string[]) {
    commit(restoreFiles(items, ids), t("restored", { count: ids.length }));
  }
  const objectUrls = useRef(new Set<string>());
  useEffect(() => {
    const owned = objectUrls.current;
    return () => {
      for (const url of owned) URL.revokeObjectURL(url);
      owned.clear();
    };
  }, []);
  function upload(incoming: FileList | null) {
    if (!incoming?.length || modal) return;
    const parent = folder?.id || "root";
    const added = imported(incoming, parent, usedNames(items, parent));
    for (const entry of added) objectUrls.current.add(entry.url);
    commit([...added, ...items], t("added", { count: added.length }));
    go(parent);
    setSort(0);
    setFocus(added[0].id);
  }
  function toggle(id: string, shift: boolean, additive: boolean) {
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
    const range = rangeSelection(
      selectable.map((x) => x.id),
      base,
      id,
    );
    setSelected(additive ? [...new Set([...selected, ...range])] : range);
  }
  function activate(item: Entry, e: React.MouseEvent, checkbox = false) {
    const additive = e.ctrlKey || e.metaKey;
    if (checkbox || mode === "organize" || e.shiftKey || additive)
      toggle(item.id, e.shiftKey, additive);
    else open(item);
  }
  function entryProps(item: Entry) {
    function actions(e: React.SyntheticEvent) {
      e.preventDefault();
      e.stopPropagation();
      show({ type: "actions", item });
    }
    return {
      ...dragProps(item),
      "data-entry": item.id,
      onContextMenu: actions,
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10"))
          return actions(e);
        if (
          e.key === " " &&
          e.target instanceof Element &&
          !e.target.closest(".icon")
        ) {
          e.preventDefault();
          if (!e.repeat) toggle(item.id, e.shiftKey, e.ctrlKey || e.metaKey);
        }
      },
    };
  }
  function open(item: Entry) {
    if (item.folder) {
      if (item.deleted) {
        show({ type: "actions", item });
        return;
      }
      go(item.id);
      return;
    }
    if (mode !== "preview") setPreviewOrigin(mode);
    onFileOpen?.(item);
    setFocus(item.id);
    switchMode("preview");
  }
  function step(delta: number) {
    if (!files.length) return;
    setFocus(
      files[(files.indexOf(current) + delta + files.length) % files.length].id,
    );
  }
  const draggingIds = useRef<string[]>([]);
  function dragProps(item: Entry) {
    if (item.deleted) return {};
    return {
      draggable: true,
      onDragEnd: () => {
        draggingIds.current = [];
      },
      onDragStart: (e: DragEvent<HTMLElement>) => {
        const ids = selected.includes(item.id) ? selected : [item.id];
        e.dataTransfer.setData("application/x-folio", "files");
        draggingIds.current = ids;
        e.dataTransfer.effectAllowed = "move";
        setSelected(ids);
      },
    };
  }
  function destination(id: string) {
    return {
      onDragOver: (e: DragEvent<HTMLElement>) => {
        if (e.dataTransfer.types.includes("application/x-folio")) {
          e.preventDefault();
          e.currentTarget.classList.add("over");
        }
      },
      onDragLeave: (e: DragEvent<HTMLElement>) => {
        if (
          !(e.relatedTarget instanceof Node) ||
          !e.currentTarget.contains(e.relatedTarget)
        )
          e.currentTarget.classList.remove("over");
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        e.currentTarget.classList.remove("over");
        const data = e.dataTransfer.getData("application/x-folio");
        if (data) {
          e.preventDefault();
          e.stopPropagation();
          if (draggingIds.current.length) move(draggingIds.current, id);
          draggingIds.current = [];
        }
      },
    };
  }
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (!(e.target instanceof Element)) return;
      if (!globalShortcuts && !container.current?.contains(e.target)) return;
      if (modal || e.isComposing) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === "Escape") {
        if (wide) setWide(false);
        else if (e.target === search.current) {
          setQuery("");
          setSelected([]);
          search.current?.blur();
        } else if (mode === "preview") switchMode(previewOrigin);
        else if (drawer || selected.length) clear();
        else if (query) setQuery("");
        else if (mode === "organize") switchMode("library");
        return;
      }
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setWide(false);
        requestAnimationFrame(() => search.current?.select());
        return;
      }
      if (e.target.closest("input,select,textarea,[contenteditable]")) return;
      if (
        mode !== "preview" &&
        selected.length &&
        place !== "trash" &&
        e.key === "Delete"
      ) {
        e.preventDefault();
        trash(selected);
        return;
      }
      if (
        mode === "library" &&
        e.altKey &&
        ["ArrowLeft", "ArrowRight"].includes(e.key)
      ) {
        e.preventDefault();
        navigate(e.key === "ArrowLeft");
        return;
      }
      if (mod && mode !== "preview" && place !== "trash") {
        const key = e.key.toLowerCase();
        if ((key === "c" || key === "x") && selected.length) {
          e.preventDefault();
          stage(selected, key === "x");
          return;
        }
        if (key === "v" && clipIds.length && pasteTarget) {
          e.preventDefault();
          paste();
          return;
        }
      }
      if (
        mod &&
        (e.key.toLowerCase() === "z" ||
          (e.ctrlKey && e.key.toLowerCase() === "y"))
      ) {
        e.preventDefault();
        if (e.shiftKey || e.key.toLowerCase() === "y") redo();
        else undo();
        return;
      }
      if (e.key === "?") show({ type: "help" });
      if (mode === "preview") {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === " " && e.target.tagName !== "BUTTON") {
          e.preventDefault();
          setWide((w) => !w);
        }
      } else if (mod && e.key.toLowerCase() === "a") {
        e.preventDefault();
        anchor.current = null;
        setSelected(selectable.map((x) => x.id));
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  const drive = {
    ...i18n,
    available,
    container,
    showDemoInfo,
    canSwitchLocale: locale === undefined || !!onLocaleChange,
    dragging,
    setDragging,
    upload,
    toast,
    setToast,
    language,
    changeLanguage,
    previewOrigin,
    items,
    folders,
    tree,
    navigate,
    canGoBack: past.length > 0,
    canGoForward: future.length > 0,
    place,
    title,
    folder,
    go,
    mode,
    switchMode,
    query,
    setQuery,
    search,
    input,
    drawer,
    setDrawer,
    sort,
    setSort,
    list,
    setList,
    files,
    dirs,

    selected,
    setSelected,
    activate,
    selectable,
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
    trash,
    paste,
    clipIds,
    clipboard,
    setClipboard,
    pasteTarget,
    entryProps,
    destination,
    star,
    patch,
    rename,
    restore,
    get,
    notify,
    undo,
    redo,
    canUndo: !!edits.undo.length,
    canRedo: !!edits.redo.length,
    scrolling,
  };
  return drive;
}
export const Context = createContext<ReturnType<typeof useFileManager> | null>(
  null,
);
export function useDrive() {
  const drive = useContext(Context);
  if (!drive) throw new Error("Missing FileManager context");
  return drive;
}
