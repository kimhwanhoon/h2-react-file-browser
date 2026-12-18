import { FolderMenu } from "./Header";
import { FileWindow } from "./FileWindow";
import { useState, useEffect, type ReactNode } from "react";
import {
  Folder,
  Star,
  Clock3,
  Trash2,
  FolderPlus,
  Upload,
  ChevronLeft,
  ChevronRight,
  X,
  FolderInput,
  ClipboardPaste,
  Copy,
  Scissors,
  Pencil,
  HardDrive,
  ArchiveRestore,
  Plus,
  Files,
} from "lucide-react";
import { type Entry } from "@h2-internal/core";
import { Columns, Splitter } from "./Columns";
import { CustomButtons } from "./ActionButtons";
import { useMarquee } from "./marquee";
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
const navIcons = { root: Files, recent: Clock3, stars: Star, trash: Trash2 };
function FolderTree({ parent }: { parent: string }) {
  const { tree, place, go, t, destination, features } = useDrive();
  const [expanded, setExpanded] = useState<string[]>([]);
  useEffect(() => {
    const ancestor = tree
      .path(place)
      .find((x) => x.parent === parent && x.id !== place);
    if (ancestor)
      setExpanded((ids) =>
        ids.includes(ancestor.id) ? ids : [...ids, ancestor.id],
      );
  }, [place, parent, tree]);
  return (
    <div className="folder-tree">
      {tree.children.get(parent)?.map((item) => {
        const open = expanded.includes(item.id);
        const branch = tree.children.has(item.id);
        return (
          <div key={item.id}>
            <div className="tree-line" {...destination(item.id)}>
              {branch && (
                <Icon
                  icon={ChevronRight}
                  aria-expanded={open}
                  label={t(open ? "collapseFolder" : "expandFolder", {
                    name: item.name,
                  })}
                  onClick={() =>
                    setExpanded(
                      open
                        ? expanded.filter((id) => id !== item.id)
                        : [...expanded, item.id],
                    )
                  }
                />
              )}
              <button
                className={place === item.id ? "active" : ""}
                aria-current={place === item.id ? "location" : undefined}
                title={tree.label(item.id)}
                onClick={() => go(item.id)}
              >
                <Folder
                  className={
                    features.colors ? (item.color ?? "blue") : "neutral"
                  }
                  fill="currentColor"
                />
                <span>{item.name}</span>
              </button>
            </div>
            {branch && open && <FolderTree parent={item.id} />}
          </div>
        );
      })}
    </div>
  );
}
function Sidebar() {
  const {
    t,
    showDemoInfo,
    canEdit,
    places,
    labels,
    go,
    place,
    drawer,
    setDrawer,
    show,
  } = useDrive();
  const nav = (id: string, icon: ReactNode, label: string) => (
    <button
      key={id}
      className={place === id ? "active" : ""}
      aria-current={place === id ? "location" : undefined}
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
          {Object.entries(places).map(([id, label]) => {
            const Symbol = navIcons[id as keyof typeof navIcons];
            return nav(id, <Symbol />, label);
          })}
        </nav>
        <section>
          <h4>
            {t("myFolders")}
            {canEdit && (
              <Icon
                icon={Plus}
                label={t("addRootFolder")}
                onClick={() => show({ type: "create", parent: "root" })}
              />
            )}
          </h4>
          <FolderTree parent="root" />
        </section>
        {labels.length > 0 && (
          <section>
            <h4>{t("tags")}</h4>
            {labels.map((label, i) => nav("tag" + i, <Dot tag={i} />, label))}
          </section>
        )}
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
    controls,
    tree,
    navigate,
    clipIds,
    paste,
    pasteTarget,
    setClipboard,
    clipboard,
    canGoBack,
    toolbar,
    canEdit,
    canGoForward,
    folder,
    query,
    go,
    show,
    input,
    dirs,
    files,
    selected,
    layout,
    sidebar,
    setSidebar,
    selectable,
    scrolling,
    setSelected,
  } = useDrive();
  const marquee = useMarquee(selected, setSelected, files);
  return (
    <div
      className="library"
      style={{ "--side": sidebar + "px" } as React.CSSProperties}
    >
      <Sidebar />
      <Splitter
        value={sidebar}
        change={setSidebar}
        label={t("resizeSidebar")}
        sidebar
      />
      <main ref={scrolling} {...marquee.handlers}>
        {marquee.overlay}
        <div className="heading">
          <div className="path">
            {!controls.visible && <FolderMenu />}
            <div className="nav-steps">
              <Icon
                label={t("goBack")}
                disabled={!canGoBack}
                icon={ChevronLeft}
                onClick={() => navigate(true)}
              />
              <Icon
                label={t("goForward")}
                disabled={!canGoForward}
                icon={ChevronRight}
                onClick={() => navigate(false)}
              />
            </div>
            {folder && !query && (
              <>
                <button onClick={() => go("root")}>
                  {t("root")}
                  <ChevronRight />
                </button>
                {tree
                  .path(folder.id)
                  .slice(0, -1)
                  .map((ancestor) => (
                    <button key={ancestor.id} onClick={() => go(ancestor.id)}>
                      {ancestor.name}
                      <ChevronRight />
                    </button>
                  ))}
              </>
            )}
            <h1>{query ? t("results") : title}</h1>
          </div>
          {canEdit ? (
            <div className="buttons">
              <CustomButtons ids={selected} />
              {folder && !toolbar?.hidden?.includes("rename") && (
                <Icon
                  label={t("renameFolder")}
                  icon={Pencil}
                  onClick={() => show({ type: "rename", item: folder })}
                />
              )}
              {!toolbar?.hidden?.includes("create") && (
                <button
                  type="button"
                  className="outline compact-action"
                  title={t("newFolder")}
                  aria-label={t("newFolder")}
                  onClick={() => show({ type: "create" })}
                >
                  <FolderPlus />
                  {t("newFolder")}
                </button>
              )}
              {!toolbar?.hidden?.includes("upload") && (
                <button
                  type="button"
                  className="primary compact-action"
                  title={t("upload")}
                  aria-label={t("upload")}
                  onClick={() => input.current?.click()}
                >
                  <Upload />
                  {t("upload")}
                </button>
              )}
            </div>
          ) : (
            <small className="read-only">{t("readOnly")}</small>
          )}
        </div>
        {!!clipIds.length && (
          <div className="clipboard">
            <span>
              {t(clipboard?.cut ? "cutReady" : "copyReady", {
                count: clipIds.length,
              })}
            </span>
            {pasteTarget && (
              <button onClick={() => paste()}>
                <ClipboardPaste />
                {t("paste")}
              </button>
            )}
            <Icon
              label={t("clearClipboard")}
              icon={X}
              onClick={() => setClipboard(null)}
            />
          </div>
        )}
        {layout !== "columns" && dirs.length > 0 && (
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
            {layout === "columns" ? t("itemsLabel") : t("files")}{" "}
            <small>
              {number(layout === "columns" ? selectable.length : files.length)}
            </small>
          </h3>
          <Controls />
        </div>
        {layout === "columns" ? (
          <Columns />
        ) : files.length ? (
          layout === "list" ? (
            <Rows />
          ) : (
            <FileWindow grid>
              {(item, index) => (
                <Card
                  key={item.id}
                  item={item}
                  index={index}
                  count={files.length}
                />
              )}
            </FileWindow>
          )
        ) : (
          !dirs.length && <Empty />
        )}
      </main>
      {selected.length > 0 && <Selection />}
    </div>
  );
}
function Card({
  item,
  index,
  count,
}: {
  item: Entry;
  index: number;
  count: number;
}) {
  const { bytes, stamp, activate, selected, entryProps, features } = useDrive();
  return (
    <article
      role="listitem"
      data-index={index}
      aria-posinset={index + 1}
      aria-setsize={count}
      className={selected.includes(item.id) ? "picked" : ""}
      {...entryProps(item)}
    >
      <button className="card" onClick={(e) => activate(item, e)}>
        <div className="cover">
          <Thumb item={item} />
          {features.favorites && item.star && (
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
  const {
    t,
    canEdit,
    setSelected,
    selected,
    show,
    stage,
    features,
    trash,
    place,
    restore,
  } = useDrive();
  return (
    <div className="selection">
      <Icon
        icon={X}
        label={t("clearSelection")}
        onClick={() => setSelected([])}
      />
      {t("selected", { count: selected.length })}
      {!canEdit ? null : place === "trash" ? (
        <button onClick={() => restore(selected)}>
          <ArchiveRestore />
          {t("restore")}
        </button>
      ) : (
        <>
          <Icon
            icon={Copy}
            label={t("copyItem")}
            onClick={() => stage(selected, false)}
          />
          <Icon
            icon={Scissors}
            label={t("cut")}
            onClick={() => stage(selected, true)}
          />
          <button onClick={() => show({ type: "move" })}>
            <FolderInput />
            {t("move")}
          </button>
          {features.trash && (
            <button onClick={() => trash(selected)}>
              <Trash2 />
              {t("delete")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
