import {
  useMemo,
  useLayoutEffect,
  useEffect,
  useState,
  useRef,
  useContext,
  createContext,
} from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutGrid,
  Columns2,
  Search,
  Keyboard,
  Folder,
  Star,
  Clock3,
  Trash2,
  FolderPlus,
  Upload,
  ChevronRight,
  ChevronLeft,
  Check,
  X,
  Ellipsis,
  List,
  ArrowDownWideNarrow,
  Download,
  FileText,
  FolderInput,
  Pencil,
  Undo2,
  ArrowRight,
  ArrowLeft,
  PanelRight,
  Maximize2,
  Minimize2,
  HardDrive,
  Image as ImageIcon,
  Tag,
  Menu,
  Eye,
  ArchiveRestore,
  Plus,
  Files,
  Globe,
} from "lucide-react";
import { initial, unique, imported, palette } from "./model";
import { catalogs, createI18n, initialLanguage, saveLanguage } from "./i18n";
import "./style.css";

const navIcons = [Files, Clock3, Star, Trash2];
const Context = createContext(null);
const useDrive = () => useContext(Context);
function Icon({ icon: Symbol, label, ...props }) {
  return (
    <button
      type="button"
      className="icon"
      title={label}
      aria-label={label}
      {...props}
    >
      <Symbol />
    </button>
  );
}
function Dot({ tag }) {
  const { labels } = useDrive();
  return <i className={"dot tag" + tag} title={labels[tag]} />;
}
function FolderArt({ item }) {
  return (
    <div aria-hidden className={"folder-art " + item.color}>
      <i />
      <b />
      <span />
    </div>
  );
}
function Thumb({ item }) {
  const [broken, setBroken] = useState(false);
  if (item.folder) return <FolderArt item={item} />;
  if (item.image && !broken)
    return (
      <img
        src={item.url}
        alt=""
        draggable="false"
        onError={() => setBroken(true)}
      />
    );
  return (
    <div className="doc">
      <FileText />
      {item.name.split(".").pop().slice(0, 6).toUpperCase()}
    </div>
  );
}
function App() {
  const [language, setLanguage] = useState(initialLanguage);
  const i18n = useMemo(() => createI18n(language), [language]);
  const { t, labels, places, compare } = i18n;
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t("pageTitle");
  }, [language, t]);
  function changeLanguage(next) {
    setLanguage(next);
    saveLanguage(next);
    setToast(null);
  }
  const [items, setItems] = useState(initial);
  const [mode, setMode] = useState(0);
  const [place, setPlace] = useState("root");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(0);
  const [selected, setSelected] = useState([]);
  const [focus, setFocus] = useState("photo0");
  const [modal, show] = useState(null);
  const [toast, setToast] = useState(null);
  const [list, setList] = useState(false);
  const [wide, setWide] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);
  const search = useRef(null);
  const previous = useRef(null);
  const scrolling = useRef(null);
  const active = items.filter((x) => !x.deleted);
  const folders = active.filter((x) => x.folder);
  const folder = folders.find((x) => x.id === place);
  const title = places[place] || folder?.name || labels[Number(place.slice(3))];
  const get = (id) => items.find((x) => x.id === id);
  const scope = place === "trash" ? items.filter((x) => x.deleted) : active;
  const visible = scope
    .filter((x) => {
      if (query.trim())
        return x.name
          .toLocaleLowerCase(language)
          .includes(query.trim().toLocaleLowerCase(language));
      if (place === "trash") return true;
      if (place === "stars") return x.star;
      if (place === "recent") return !x.folder;
      if (place.startsWith("tag")) return x.tag === Number(place.slice(3));
      return x.parent === place;
    })
    .sort((a, b) =>
      sort === 1
        ? compare(a.name, b.name)
        : sort === 2
          ? (b.size || 0) - (a.size || 0)
          : b.date - a.date,
    );
  const files = visible.filter((x) => !x.folder);
  const dirs = visible.filter((x) => x.folder);
  const current = files.find((x) => x.id === focus) || files[0];
  const [previewOrigin, setPreviewOrigin] = useState(0);
  const positions = useRef({ library: 0, desk: 0 });
  useLayoutEffect(() => {
    if (scrolling.current)
      scrolling.current.scrollTop =
        mode === 0 ? positions.current.library : positions.current.desk;
  }, [mode]);
  function captureScroll() {
    if (!scrolling.current) return;
    if (mode === 0) positions.current.library = scrolling.current.scrollTop;
    if (mode === 2) positions.current.desk = scrolling.current.scrollTop;
  }
  const notify = (message, undoable = false) => setToast({ message, undoable });
  function clear() {
    setSelected([]);
    setDrawer(false);
    show(null);
  }
  function go(next) {
    setPlace(next);
    setQuery("");
    clear();
    setFocus(null);
    positions.current = { library: 0, desk: 0 };
    if (scrolling.current) scrolling.current.scrollTop = 0;
  }
  function switchMode(next) {
    setWide(false);
    setDrawer(false);
    show(null);
    captureScroll();
    setMode(next);
  }
  function commit(next, message) {
    previous.current = { items, place, query };
    setItems(next);
    clear();
    notify(message, true);
  }
  function undo() {
    if (!previous.current) return;
    const last = previous.current;
    setItems(last.items);
    go(last.place);
    setQuery(last.query);
    previous.current = null;
    notify(t("undone"));
  }
  function patch(ids, data, message) {
    commit(
      items.map((x) => (ids.includes(x.id) ? { ...x, ...data } : x)),
      message,
    );
  }
  function star(item) {
    patch(
      [item.id],
      { star: !item.star },
      item.star ? t("unstarred") : t("starred"),
    );
  }
  function rename(item, name) {
    if (!name || name.includes("/")) return t("invalidName");
    const parent = item?.parent || "root";
    if (
      active.some(
        (x) => x.parent === parent && x.id !== item?.id && x.name === name,
      )
    )
      return t("duplicate");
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
      if (mode === 0) go("root");
    }
  }
  function move(ids, target) {
    const moving = items.filter(
      (x) =>
        ids.includes(x.id) && !x.folder && !x.deleted && x.parent !== target,
    );
    if (!moving.length) {
      notify(t("sameLocation"));
      return;
    }
    const used = new Set(
      active.filter((x) => x.parent === target).map((x) => x.name),
    );
    const next = items.map((x) =>
      moving.includes(x)
        ? { ...x, parent: target, name: unique(x.name, used) }
        : x,
    );
    commit(
      next,
      t("moved", {
        count: moving.length,
        folder: get(target)?.name || places.root,
      }),
    );
  }
  function restore(ids) {
    const used = new Map(folders.map((x) => [x.id, new Set()]));
    used.set("root", new Set());
    for (const x of active) {
      if (!used.has(x.parent)) used.set(x.parent, new Set());
      used.get(x.parent).add(x.name);
    }
    commit(
      items.map((x) =>
        ids.includes(x.id)
          ? { ...x, deleted: false, name: unique(x.name, used.get(x.parent)) }
          : x,
      ),
      t("restored", { count: ids.length }),
    );
  }
  function upload(incoming) {
    if (!incoming.length || modal) return;
    const parent = folder?.id || "root";
    const added = imported(
      incoming,
      parent,
      new Set(active.filter((x) => x.parent === parent).map((x) => x.name)),
    );
    commit([...added, ...items], t("added", { count: added.length }));
    go(parent);
    setSort(0);
    setFocus(added[0].id);
  }
  function toggle(id) {
    setSelected((s) =>
      s.includes(id) ? s.filter((i) => i !== id) : [...s, id],
    );
  }
  function open(item) {
    if (item.folder) {
      go(item.id);
      return;
    }
    if (mode !== 1) setPreviewOrigin(mode);
    setFocus(item.id);
    switchMode(1);
  }
  function step(delta) {
    if (!files.length) return;
    setFocus(
      files[(files.indexOf(current) + delta + files.length) % files.length].id,
    );
  }
  function dragProps(item) {
    if (item.folder || item.deleted) return {};
    return {
      draggable: true,
      onDragStart: (e) => {
        const ids = selected.includes(item.id) ? selected : [item.id];
        e.dataTransfer.setData("application/x-folio", JSON.stringify(ids));
        e.dataTransfer.effectAllowed = "move";
        setSelected(ids);
      },
    };
  }
  function destination(id) {
    return {
      onDragOver: (e) => {
        if (e.dataTransfer.types.includes("application/x-folio")) {
          e.preventDefault();
          e.currentTarget.classList.add("over");
        }
      },
      onDragLeave: (e) => {
        if (!e.currentTarget.contains(e.relatedTarget))
          e.currentTarget.classList.remove("over");
      },
      onDrop: (e) => {
        e.currentTarget.classList.remove("over");
        const data = e.dataTransfer.getData("application/x-folio");
        if (data) {
          e.preventDefault();
          e.stopPropagation();
          move(JSON.parse(data), id);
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
    function handle(e) {
      if (modal || e.isComposing) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === "Escape") {
        if (wide) setWide(false);
        else if (e.target === search.current) {
          setQuery("");
          setSelected([]);
          search.current.blur();
        } else if (mode === 1) switchMode(previewOrigin);
        else if (drawer || selected.length) clear();
        else if (query) setQuery("");
        else if (mode === 2) switchMode(0);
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
      if (mode === 1) {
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
    visible,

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
  return (
    <Context.Provider value={drive}>
      <div
        className={"app mode" + mode + (wide ? " wide" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          if (e.dataTransfer.types.includes("Files")) setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.relatedTarget) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files);
        }}
      >
        <input
          hidden
          ref={input}
          multiple
          type="file"
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
        {!wide && <Header />}
        {mode === 0 ? <Library /> : mode === 1 ? <Lightbox /> : <Desk />}
        {modal && <Popup key={modal.type} />}
        {toast && (
          <div className="toast" role="status">
            <Check />
            {toast.message}
            {toast.undoable && (
              <button onClick={undo}>
                <Undo2 />
                {t("undo")}
              </button>
            )}
            <Icon label={t("close")} icon={X} onClick={() => setToast(null)} />
          </div>
        )}
        {dragging && (
          <div className="drop">
            <Upload />
            {t("drop")}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
function Header() {
  const {
    t,
    language,
    changeLanguage,
    mode,
    switchMode,
    show,
    query,
    setQuery,
    search,
    setSelected,
    setDrawer,
  } = useDrive();
  return (
    <header>
      <div className="brand">
        {mode === 0 && (
          <Icon
            icon={Menu}
            label={t("openMenu")}
            onClick={() => setDrawer(true)}
          />
        )}
        <span className="logo">
          <i />
          <i />
          <i />
        </span>
        Folio
      </div>
      <label className="search">
        <Search />
        <input
          aria-label={t("search")}
          placeholder={t("search")}
          ref={search}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected([]);
          }}
        />
        {query ? (
          <Icon
            icon={X}
            label={t("clearSearch")}
            onClick={() => {
              setQuery("");
              setSelected([]);
            }}
          />
        ) : (
          <kbd>⌘ K</kbd>
        )}
      </label>
      <div className="tools">
        <label className="language">
          <Globe />
          <select
            value={language}
            aria-label={t("language")}
            onChange={(event) => changeLanguage(event.target.value)}
          >
            {Object.entries(catalogs).map(([code, messages]) => (
              <option key={code} value={code} lang={code}>
                {messages.languageName}
              </option>
            ))}
          </select>
        </label>
        <Icon
          icon={Keyboard}
          label={t("help")}
          onClick={() => show({ type: "help" })}
        />
        {mode !== 1 && (
          <button
            className={mode === 2 ? "primary" : "outline"}
            onClick={() => switchMode(mode === 2 ? 0 : 2)}
          >
            {mode === 2 ? <Check /> : <Columns2 />}
            {t(mode === 2 ? "done" : "organize")}
          </button>
        )}
      </div>
    </header>
  );
}
function Sidebar() {
  const {
    t,
    places,
    labels,
    go,
    folders,
    place,
    drawer,
    setDrawer,
    show,
    destination,
  } = useDrive();
  const nav = (id, icon, label) => (
    <button
      key={id}
      className={place === id ? "active" : ""}
      onClick={() => go(id)}
    >
      {icon}
      {label}
    </button>
  );
  return (
    <>
      {drawer && <div className="shade" onClick={() => setDrawer(false)} />}
      <aside className={drawer ? "shown" : ""}>
        <nav>
          {Object.entries(places).map(([id, label], i) => {
            const Symbol = navIcons[i];
            return nav(id, <Symbol />, label);
          })}
        </nav>
        <section>
          <h4>
            {t("myFolders")}
            <Icon
              icon={Plus}
              label={t("addRootFolder")}
              onClick={() => show({ type: "create" })}
            />
          </h4>
          {folders.map((x) => (
            <div key={x.id} {...destination(x.id)}>
              <button
                className={place === x.id ? "active" : ""}
                onClick={() => go(x.id)}
              >
                <Folder className={x.color} fill="currentColor" />
                <span>{x.name}</span>
              </button>
            </div>
          ))}
        </section>
        <section>
          <h4>{t("tags")}</h4>
          {labels.map((label, i) => nav("tag" + i, <Dot tag={i} />, label))}
        </section>
        <button className="local" onClick={() => show({ type: "help" })}>
          <HardDrive />
          <div>
            {t("demo")}
            <small>{t("reset")}</small>
          </div>
        </button>
      </aside>
    </>
  );
}
function Controls() {
  const { t, sort, setSort, mode, list, setList } = useDrive();
  return (
    <div className="controls">
      <label className="sort">
        <ArrowDownWideNarrow />
        {[t("newest"), t("byName"), t("bySize")][sort]}
        <select
          aria-label={t("sort")}
          value={sort}
          onChange={(e) => setSort(+e.target.value)}
        >
          <option value="0">{t("newest")}</option>
          <option value="1">{t("byName")}</option>
          <option value="2">{t("bySize")}</option>
        </select>
      </label>
      {mode === 0 && (
        <div className="switch">
          <Icon
            icon={LayoutGrid}
            label={t("grid")}
            aria-pressed={!list}
            onClick={() => setList(false)}
          />
          <Icon
            icon={List}
            label={t("list")}
            aria-pressed={list}
            onClick={() => setList(true)}
          />
        </div>
      )}
    </div>
  );
}
function Library() {
  const {
    t,
    number,
    title,
    folder,
    query,
    go,
    show,
    input,
    dirs,
    files,
    selected,
    list,
    scrolling,
  } = useDrive();
  return (
    <div className="library">
      <Sidebar />
      <main ref={scrolling}>
        <div className="heading">
          <div className="path">
            {folder && !query && (
              <button onClick={() => go("root")}>
                {t("root")} <ChevronRight />
              </button>
            )}
            <h1>{query ? t("results") : title}</h1>
          </div>
          <div className="buttons">
            {folder && (
              <Icon
                label={t("renameFolder")}
                icon={Pencil}
                onClick={() => show({ type: "rename", item: folder })}
              />
            )}
            {!folder && (
              <button
                className="outline"
                onClick={() => show({ type: "create" })}
              >
                <FolderPlus />
                {t("newFolder")}
              </button>
            )}
            <button className="primary" onClick={() => input.current.click()}>
              <Upload />
              {t("upload")}
            </button>
          </div>
        </div>
        {dirs.length > 0 && (
          <section>
            <h3>
              {t("folders")} <small>{number(dirs.length)}</small>
            </h3>
            <div className="folders">
              {dirs.map((x) => (
                <FolderCard key={x.id} item={x} />
              ))}
            </div>
          </section>
        )}
        <div className="file-head">
          <h3>
            {t("files")} <small>{number(files.length)}</small>
          </h3>
          <Controls />
        </div>
        {files.length ? (
          list ? (
            <Rows />
          ) : (
            <div className="grid">
              {files.map((x) => (
                <Card key={x.id} item={x} />
              ))}
            </div>
          )
        ) : (
          <Empty />
        )}
        {selected.length > 0 && <Selection />}
      </main>
    </div>
  );
}
function FolderCard({ item, desk = false }) {
  const { t, items, open, destination, show, selected, move } = useDrive();
  const count = items.filter((x) => x.parent === item.id && !x.deleted).length;
  const target = desk && selected.length > 0;
  return (
    <div className="folder-card" {...destination(item.id)}>
      <button onClick={() => (target ? move(selected, item.id) : open(item))}>
        <FolderArt item={item} />
        <div className="truncate">
          <strong>{item.name}</strong>
          <small>{t("fileCount", { count })}</small>
        </div>
        {desk && <ChevronRight />}
      </button>
      {!desk && (
        <Icon
          label={t("renameItem", { name: item.name })}
          icon={Ellipsis}
          onClick={() => show({ type: "rename", item })}
        />
      )}
    </div>
  );
}
function Select({ item }) {
  const { t, selected, toggle } = useDrive();
  return (
    <button
      className="check"
      role="checkbox"
      aria-label={t("selectItem", { name: item.name })}
      aria-checked={selected.includes(item.id)}
      onClick={() => toggle(item.id)}
    >
      <Check />
    </button>
  );
}
function More({ item }) {
  const { t, show } = useDrive();
  return (
    <Icon
      icon={Ellipsis}
      label={t("itemMenu", { name: item.name })}
      onClick={() => show({ type: "actions", item })}
    />
  );
}
function Card({ item }) {
  const { bytes, stamp, open, selected, toggle, dragProps, show } = useDrive();
  return (
    <article
      className={selected.includes(item.id) ? "picked" : ""}
      {...dragProps(item)}
      onContextMenu={(e) => {
        e.preventDefault();
        show({ type: "actions", item });
      }}
    >
      <button
        className="card"
        onClick={(e) =>
          e.metaKey || e.ctrlKey || e.shiftKey ? toggle(item.id) : open(item)
        }
      >
        <div className="cover">
          <Thumb item={item} />
          {item.star && (
            <span className="star">
              <Star fill="currentColor" />
            </span>
          )}
        </div>
        <div className="caption">
          <strong>{item.name}</strong>
          <small>
            {bytes(item.size)}
            <span>·</span>
            {stamp(item.date)}
          </small>
        </div>
      </button>
      <Select item={item} />
      <More item={item} />
    </article>
  );
}
function Rows() {
  const {
    t,
    bytes,
    stamp,
    files,
    selected,
    setSelected,
    open,
    toggle,
    dragProps,
    mode,
  } = useDrive();
  const all = selected.length === files.length;
  return (
    <div className="rows">
      <div className="row columns">
        <button
          role="checkbox"
          className="check"
          aria-label={t("selectAll")}
          aria-checked={all}
          onClick={() => setSelected(all ? [] : files.map((x) => x.id))}
        >
          <Check />
        </button>
        <span>{t("fileName")}</span>
        <span className="date">{t("modified")}</span>
        <span>{t("size")}</span>
      </div>
      {files.map((item) => (
        <div
          key={item.id}
          className={"row " + (selected.includes(item.id) ? "picked" : "")}
          {...dragProps(item)}
        >
          <Select item={item} />
          <button
            className="row-name"
            onClick={() => (mode === 2 ? toggle(item.id) : open(item))}
          >
            <Thumb item={item} />
            <strong>{item.name}</strong>
            {item.star && <Star className="gold" fill="currentColor" />}
          </button>
          <span className="date">{stamp(item.date)}</span>
          <span>{bytes(item.size)}</span>
          <More item={item} />
        </div>
      ))}
    </div>
  );
}
function Empty() {
  const { t, go, query, place } = useDrive();
  return (
    <div className="empty">
      <Files />
      {query
        ? t("noResults")
        : place === "trash"
          ? t("trashEmpty")
          : t("empty")}
      <button className="outline" onClick={() => go("root")}>
        {t("showAll")}
      </button>
    </div>
  );
}
function Selection() {
  const { t, setSelected, selected, show, patch, place, restore } = useDrive();
  return (
    <div className="selection">
      <Icon
        icon={X}
        label={t("clearSelection")}
        onClick={() => setSelected([])}
      />
      {t("selected", { count: selected.length })}
      {place === "trash" ? (
        <button onClick={() => restore(selected)}>
          <ArchiveRestore />
          {t("restore")}
        </button>
      ) : (
        <>
          <button onClick={() => show({ type: "move" })}>
            <FolderInput />
            {t("move")}
          </button>
          <button
            onClick={() => patch(selected, { deleted: true }, t("trashed"))}
          >
            <Trash2 />
            {t("delete")}
          </button>
        </>
      )}
    </div>
  );
}
function Lightbox() {
  const {
    t,
    bytes,
    stamp,
    places,
    labels,
    number,
    previewOrigin,
    current: item,
    files,
    step,
    setFocus,
    wide,
    setWide,
    star,
    show,
    get,
    switchMode,
    go,
    notify,
    restore,
  } = useDrive();
  const [info, setInfo] = useState(
    () => !matchMedia("(max-width:740px)").matches,
  );
  const [colors, setColors] = useState([]);
  const [failed, setFailed] = useState(false);
  const strip = useRef(null);
  const touch = useRef(null);
  useEffect(() => {
    strip.current
      ?.querySelector("[aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [item, wide]);
  if (!item)
    return (
      <div className="empty">
        <Files />
        {t("empty")}
        <button className="outline" onClick={() => switchMode(previewOrigin)}>
          {t(previewOrigin === 2 ? "backDesk" : "back")}
        </button>
      </div>
    );
  const num = files.indexOf(item) + 1;
  function copy(color) {
    if (!navigator.clipboard) {
      notify(color);
      return;
    }
    navigator.clipboard
      .writeText(color)
      .then(() => notify(t("copied", { color })))
      .catch(() => notify(color));
  }
  return (
    <div className={"lightbox " + (info ? "" : "no-info")}>
      <div className="viewer">
        <div className="viewer-bar">
          <Icon
            icon={ArrowLeft}
            label={t(previewOrigin === 2 ? "backDesk" : "back")}
            onClick={() => switchMode(previewOrigin)}
          />
          <strong>{item.name}</strong>
          <span>
            {number(num)} / {number(files.length)}
          </span>
          <div className="spacer" />
          <Icon
            icon={wide ? Minimize2 : Maximize2}
            label={wide ? t("shrink") : t("expand")}
            onClick={() => setWide(!wide)}
          />
          {!wide && (
            <Icon
              icon={PanelRight}
              label={t("details")}
              aria-pressed={info}
              onClick={() => setInfo(!info)}
            />
          )}
        </div>
        <div
          className="stage"
          onTouchStart={(e) => {
            touch.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            const delta = touch.current - e.changedTouches[0].clientX;
            if (Math.abs(delta) > 60) step(Math.sign(delta));
          }}
        >
          <Icon icon={ChevronLeft} label={t("prev")} onClick={() => step(-1)} />
          {item.image && failed !== item.id ? (
            <img
              key={item.id}
              alt={item.name}
              src={item.url}
              onClick={() => setWide(!wide)}
              onError={() => setFailed(item.id)}
              onLoad={(e) => {
                setColors(palette(e.target));
              }}
            />
          ) : (
            <div className="paper">
              <FileText />
              <h2>{item.name}</h2>
              <p>{item.body || t("unsupported")}</p>
              <a className="outline" href={item.url} download={item.name}>
                <Download />
                {t("download")}
              </a>
            </div>
          )}
          <Icon icon={ChevronRight} label={t("next")} onClick={() => step(1)} />
        </div>
        {!wide && (
          <div className="strip" ref={strip}>
            {files.map((x) => (
              <button
                key={x.id}
                aria-label={x.name}
                aria-pressed={item === x}
                onClick={() => {
                  setFocus(x.id);
                }}
              >
                <Thumb item={x} />
              </button>
            ))}
          </div>
        )}
      </div>
      {!wide && info && (
        <div className="info">
          <h3>
            {t("details")}
            <Icon
              label={t("closeInfo")}
              icon={X}
              onClick={() => setInfo(false)}
            />
          </h3>
          <div className="info-title">
            {item.image ? <ImageIcon /> : <FileText />}
            <strong>{item.name}</strong>
            {!item.deleted && (
              <Icon
                label={t("toggleFavorite")}
                icon={Star}
                style={item.star ? { color: "#ffc456", fill: "#ffc456" } : {}}
                onClick={() => star(item)}
              />
            )}
          </div>
          <dl>
            <dt>{t("location")}</dt>
            <dd>
              <button
                onClick={() => {
                  go(item.deleted ? "trash" : item.parent);
                  switchMode(0);
                }}
              >
                <Folder />
                {item.deleted
                  ? t("trash")
                  : get(item.parent)?.name || places.root}
              </button>
            </dd>
            <dt>{t("fileSize")}</dt>
            <dd>{bytes(item.size)}</dd>
            <dt>{t("modified")}</dt>
            <dd>{stamp(item.date)}</dd>
            <dt>{t("tags")}</dt>
            <dd>
              {item.deleted ? (
                labels[item.tag] || t("none")
              ) : (
                <button onClick={() => show({ type: "tag", item })}>
                  <Dot tag={item.tag} />
                  {labels[item.tag] || t("addTag")}
                </button>
              )}
            </dd>
          </dl>
          {item.image && failed !== item.id && colors.length > 0 && (
            <div className="palette">
              <h4>{t("colors")}</h4>
              <div>
                {colors.map((color) => (
                  <button
                    aria-label={t("copy", { color })}
                    title={t("copy", { color })}
                    key={color}
                    style={{ background: color }}
                    onClick={() => copy(color)}
                  />
                ))}
              </div>
            </div>
          )}
          <div className="actions">
            <a href={item.url} download={item.name} className="primary">
              <Download />
              {t("download")}
            </a>
            {item.deleted ? (
              <button className="outline" onClick={() => restore([item.id])}>
                <ArchiveRestore />
                {t("restore")}
              </button>
            ) : (
              <button
                className="outline"
                onClick={() => show({ type: "actions", item })}
              >
                <Ellipsis />
                {t("manage")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
function Desk() {
  const {
    t,
    number,
    places,
    labels,
    scrolling,
    files,
    selected,
    setSelected,
    folders,
    place,
    go,
    show,
    query,
    restore,
  } = useDrive();
  const locations = [
    { id: "root", name: t("root"), color: "blue" },
    ...folders,
  ];
  return (
    <main className="desk">
      <div className="heading">
        <div>
          <h1>{t("deskTitle")}</h1>
          <p>{place === "trash" ? t("restoreHint") : t("moveHint")}</p>
        </div>
        <button className="outline" onClick={() => show({ type: "create" })}>
          <FolderPlus />
          {t("newFolder")}
        </button>
      </div>
      <div className="board">
        <section>
          <div className="board-top">
            <select
              aria-label={t("source")}
              value={place}
              onChange={(e) => go(e.target.value)}
            >
              {Object.entries(places).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
              {folders.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
              {labels.map((label, i) => (
                <option key={i} value={"tag" + i}>
                  {label}
                </option>
              ))}
            </select>
            <small>{number(files.length)}</small>
            <Controls />
          </div>
          <div className="scroll" ref={scrolling}>
            {files.length ? <Rows /> : <Empty />}
          </div>
        </section>
        <div className="bridge">
          <ArrowRight />
        </div>
        <section className="targets">
          <div className="board-top">
            <h3>{place === "trash" ? t("restore") : t("destination")}</h3>
          </div>
          <div className="scroll">
            <div className="summary">
              <div className="stack">
                {files
                  .filter((x) => selected.includes(x.id))
                  .slice(0, 3)
                  .map((x) => (
                    <Thumb key={x.id} item={x} />
                  ))}
                {!selected.length && <Files />}
              </div>
              <strong>{t("selected", { count: selected.length })}</strong>
              {!!selected.length && (
                <Icon
                  icon={X}
                  label={t("clearSelection")}
                  onClick={() => setSelected([])}
                />
              )}
            </div>
            {place === "trash" ? (
              <button
                className="primary"
                disabled={!selected.length}
                onClick={() => restore(selected)}
              >
                <ArchiveRestore />
                {t("restoreTo")}
              </button>
            ) : (
              locations
                .filter((x) => query || x.id !== place)
                .map((x) => <FolderCard key={x.id} item={x} desk />)
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
function Popup() {
  const {
    t,
    places,
    labels,
    modal,
    show,
    rename,
    star,
    patch,
    open,
    folders,
    selected,
    move,
    restore,
  } = useDrive();
  const { type, item } = modal;
  const ref = useRef(null);
  const [error, setError] = useState("");
  const close = () => show(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector("input")?.select();
    return () => dialog.close();
  }, []);
  const titles = {
    help: t("help"),
    create: t("newFolder"),
    rename: t("rename"),
    actions: item?.name,
    move: t("destination"),
    tag: t("editTag"),
  };
  return (
    <dialog
      ref={ref}
      aria-label={titles[type]}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="popup">
        <h3>
          {titles[type]}
          <Icon label={t("close")} icon={X} onClick={close} />
        </h3>
        {type === "help" && (
          <>
            <p>{t("helpText")}</p>
            {[
              [t("search"), "⌘ / Ctrl + K"],
              [t("selectFiles"), "⌘ / Ctrl + A"],
              [t("undoLast"), "⌘ / Ctrl + Z"],
              [t("navigate"), "←   →"],
              [t("escape"), "Esc"],
            ].map(([label, key]) => (
              <div className="hint" key={key}>
                {label}
                <kbd>{key}</kbd>
              </div>
            ))}
          </>
        )}
        {["create", "rename"].includes(type) && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError(rename(item, e.target.elements.filename.value.trim()));
            }}
          >
            <input
              name="filename"
              aria-label={t("name")}
              maxLength="120"
              required
              defaultValue={item?.name}
              placeholder={item ? t("name") : t("folderName")}
            />
            {error && <p role="alert">{error}</p>}
            <button className="primary">
              {item ? t("save") : t("create")}
            </button>
          </form>
        )}
        <div className="menu">
          {type === "actions" && (
            <>
              <button onClick={() => open(item)}>
                <Eye />
                {t("preview")}
              </button>
              <a href={item.url} download={item.name} onClick={close}>
                <Download />
                {t("download")}
              </a>
              {item.deleted ? (
                <button onClick={() => restore([item.id])}>
                  <ArchiveRestore />
                  {t("restore")}
                </button>
              ) : (
                <>
                  <button onClick={() => star(item)}>
                    <Star />
                    {item.star ? t("removeFavorite") : t("favorite")}
                  </button>
                  <button onClick={() => show({ type: "tag", item })}>
                    <Tag />
                    {t("editTag")}
                  </button>
                  <button onClick={() => show({ type: "rename", item })}>
                    <Pencil />
                    {t("rename")}
                  </button>
                  <button onClick={() => show({ type: "move", item })}>
                    <FolderInput />
                    {t("move")}
                  </button>
                  <button
                    className="danger"
                    onClick={() =>
                      patch([item.id], { deleted: true }, t("trashed"))
                    }
                  >
                    <Trash2 />
                    {t("toTrash")}
                  </button>
                </>
              )}
            </>
          )}
          {type === "move" &&
            [{ id: "root", name: t("root") }, ...folders].map((x) => (
              <button
                key={x.id}
                onClick={() => {
                  move(item ? [item.id] : selected, x.id);
                  close();
                }}
              >
                <Folder />
                {x.name}
              </button>
            ))}
          {type === "tag" &&
            [...labels, t("noTag")].map((name, i) => (
              <button
                key={i}
                onClick={() =>
                  patch(
                    [item.id],
                    { tag: i === labels.length ? undefined : i },
                    t("tagChanged"),
                  )
                }
              >
                <Dot tag={i} />
                {name}
              </button>
            ))}
        </div>
      </div>
    </dialog>
  );
}
createRoot(document.getElementById("root")).render(<App />);
