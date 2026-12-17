import { type ReactNode } from "react";
import {
  Folder,
  Star,
  Clock3,
  Trash2,
  FolderPlus,
  Upload,
  ChevronRight,
  X,
  FolderInput,
  Pencil,
  HardDrive,
  ArchiveRestore,
  Plus,
  Files,
} from "lucide-react";
import { type Entry } from "@folio/core";
import { useDrive } from "./controller";
import {
  Icon,
  Dot,
  Thumb,
  Controls,
  FolderCard,
  Select,
  More,
  Rows,
  Empty,
} from "./shared";
const navIcons = [Files, Clock3, Star, Trash2];
function Sidebar() {
  const {
    t,
    showDemoInfo,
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
  const nav = (id: string, icon: ReactNode, label: string) => (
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
        {showDemoInfo && (
          <button className="local" onClick={() => show({ type: "help" })}>
            <HardDrive />
            <div>
              {t("demo")}
              <small>{t("reset")}</small>
            </div>
          </button>
        )}
      </aside>
    </>
  );
}
export function Library() {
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
            <button className="primary" onClick={() => input.current?.click()}>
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
function Card({ item }: { item: Entry }) {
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
