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
  type Sort,
  nameError,
  moveFiles,
  restoreFiles,
  updateEntries,
  usedNames,
  visibleEntries,
  toggleSelection,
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
  | { type: "create" | "help" | "move"; item?: Entry }
  | { type: "actions" | "rename" | "tag"; item: Entry };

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
  const [items, setItems] = useState<readonly Entry[]>(initialFiles);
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
  const previous = useRef<{
    items: readonly Entry[];
    place: string;
    query: string;
  }>(null);
  const scrolling = useRef<HTMLDivElement>(null);
  const active = items.filter((x) => !x.deleted);
  const folders = active.filter((x) => x.folder);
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
  const current = files.find((x) => x.id === focus) || files[0];
  const [previewOrigin, setPreviewOrigin] =
    useState<Exclude<Mode, "preview">>("library");
  const positions = useRef({ library: 0, desk: 0 });
  useLayoutEffect(() => {
    if (mode === "preview") container.current?.focus({ preventScroll: true });
    if (scrolling.current)
      scrolling.current.scrollTop =
        mode === "library" ? positions.current.library : positions.current.desk;
  }, [mode]);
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
  function go(next: string) {
    setPlace(next);
    setQuery("");
    clear();
    setFocus(null);
    positions.current = { library: 0, desk: 0 };
    if (scrolling.current) scrolling.current.scrollTop = 0;
  }
  function switchMode(next: Mode) {
    setWide(false);
    setDrawer(false);
    show(null);
    captureScroll();
    setMode(next);
  }
  function commit(next: Entry[], message: string) {
    previous.current = { items, place, query };
    setItems(next);
    onFilesChange?.(next);
    clear();
    notify(message, true);
  }
  function undo() {
    if (!previous.current) return;
    const last = previous.current;
    setItems(last.items);
    onFilesChange?.(last.items);
    go(last.place);
    setQuery(last.query);
    previous.current = null;
    notify(t("undone"));
  }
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
    const parent = item?.parent ?? "root";
    const error = nameError(items, name, parent, item?.id);
    if (error) return t(error);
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
      if (mode === "library") go("root");
    }
  }
  function move(ids: string[], target: string) {
    const result = moveFiles(items, ids, target);
    if (!result.count) {
      notify(t("sameLocation"));
      return;
    }
    commit(
      result.items,
      t("moved", {
        count: result.count,
        folder: get(target)?.name || places.root,
      }),
    );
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
  function toggle(id: string) {
    setSelected((s) => toggleSelection(s, id));
  }
  function open(item: Entry) {
    if (item.folder) {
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
    if (item.folder || item.deleted) return {};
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
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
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
        setSelected(files.map((x) => x.id));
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
    toggle,
    current,
    open,
    step,
    setFocus,
    wide,
    setWide,
    show,
    modal,
    move,
    dragProps,
    destination,
    star,
    patch,
    rename,
    restore,
    get,
    notify,
    undo,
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
