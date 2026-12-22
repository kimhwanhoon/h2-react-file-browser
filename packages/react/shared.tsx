import { detached } from "./useDialogFields";
import { FileName } from "./FileName";
import { StatusMessage } from "./StatusView";
import { ColumnHeading } from "./listColumns";
import { FileWindow } from "./FileWindow";
import { NameField } from "./NameField";
import {
  useState,
  type ComponentPropsWithRef,
  type ComponentType,
} from "react";
import {
  LayoutGrid,
  Columns3,
  Star,
  ChevronRight,
  Check,
  Ellipsis,
  List,
  ArrowDownWideNarrow,
  FileText,
  FileCode,
  Film,
  Music,
  FileType,
  Trash2,
  Upload,
} from "./icons";
import {
  type Entry,
  type Sort,
  previewKind,
  sorts,
  tooLarge,
} from "@h2-internal/core";
import { useDrive } from "./controller";
import { attempt } from "./attempt";
import { HostBoundary } from "./HostContent";
export function Icon({
  icon: Symbol,
  label,
  ...props
}: ComponentPropsWithRef<"button"> & {
  icon: ComponentType;
  label: string;
}) {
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
export function Dot({ tag }: { tag?: number }) {
  const { tags, features } = useDrive();
  if (!features.colors) return null;
  const { label, color } = tags.find((x) => x.id === tag) ?? {};
  return (
    <i
      className={"dot tag" + tag}
      title={label}
      style={color ? { background: color } : undefined}
    />
  );
}
export function FolderArt({ item }: { item: Pick<Entry, "color"> }) {
  const { features } = useDrive();
  return (
    <div
      aria-hidden
      className={
        "folder-art " + (features.colors ? (item.color ?? "blue") : "neutral")
      }
    >
      <i />
      <b />
      <span />
    </div>
  );
}
export function Thumb({ item }: { item: Entry }) {
  const { fileIcon, allowed, limits } = useDrive();
  const [broken, setBroken] = useState<string>();
  if (item.folder) return <FolderArt item={item} />;
  const custom = attempt(() => fileIcon?.(item));
  if (custom != null)
    return (
      <div className="doc custom-icon" aria-hidden>
        <HostBoundary fallback={<FileText />} reset={item}>
          {custom}
        </HostBoundary>
      </div>
    );
  const Symbol = {
    pdf: FileType,
    video: Film,
    audio: Music,
    code: FileCode,
    image: FileText,
  }[previewKind(item) ?? "image"];
  // The size limit applies to the original file, not a host-supplied thumbnail.
  const src =
    item.thumbnailUrl ??
    (previewKind(item) !== "image" || tooLarge(item, "image", limits)
      ? undefined
      : item.url);
  if (allowed(item, "preview") && src && src !== broken)
    return (
      <img
        loading="lazy"
        decoding="async"
        src={src}
        alt=""
        draggable="false"
        onError={() => setBroken(src)}
      />
    );
  return (
    <div className="doc">
      <Symbol />
      {item.name.split(".").pop()?.slice(0, 6).toUpperCase()}
    </div>
  );
}
/** Where a search result is. */
export function Where({ item }: { item: Entry }) {
  const { query, tree, t } = useDrive();
  if (!query || item.deleted) return null;
  return (
    <small className="where">
      <bdi>{tree.label(item.parent) || t("root")}</bdi>
    </small>
  );
}
const sortLabels = {
  newest: "newest",
  oldest: "oldest",
  name: "byName",
  "name-desc": "byNameDesc",
  size: "bySize",
  smallest: "smallest",
} as const satisfies Record<Sort, string>;
/** A header of the default list. Pressing it again reverses the order. */
function SortHeading({
  first,
  second,
  label,
  className,
}: {
  first: Sort;
  second: Sort;
  label: string;
  className?: string;
}) {
  const { sort, setSort, ranked } = useDrive();
  const active = !ranked && (sort === first || sort === second);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={active}
      onClick={() => setSort(active && sort === first ? second : first)}
    >
      {label}
      {active && (sort === "name" || sort === "oldest" || sort === "smallest")
        ? " ↑"
        : active && " ↓"}
    </button>
  );
}
export function Controls() {
  const {
    list,
    t,
    sort,
    setSort,
    ranked,
    query,
    searchResults,
    setByRelevance,
    mode,
    layout,
    setLayout,
    thumbnail,
    setThumbnail,
  } = useDrive();
  return (
    <div className="controls">
      {mode === "library" && layout === "grid" && (
        <input
          className="thumb-size"
          aria-label={t("thumbnailSize")}
          title={t("thumbnailSize")}
          type="range"
          form={detached}
          min="112"
          max="340"
          step="4"
          value={thumbnail ?? 204}
          onChange={(e) => setThumbnail(+e.target.value)}
        />
      )}
      <label className="sort">
        <ArrowDownWideNarrow />
        {list?.sort
          ? t("sort")
          : t(ranked ? "relevance" : (sortLabels[sort] ?? "newest"))}
        <select
          aria-label={t("sort")}
          value={list?.sort ? "" : ranked ? "relevance" : sort}
          onChange={(e) =>
            e.target.value === "relevance"
              ? setByRelevance(true)
              : setSort(e.target.value as Sort)
          }
        >
          {list?.sort && (
            <option value="" disabled>
              {t("sort")}
            </option>
          )}
          {!!query && searchResults && (
            <option value="relevance">{t("relevance")}</option>
          )}
          {sorts.map((value) => (
            <option key={value} value={value}>
              {t(sortLabels[value])}
            </option>
          ))}
        </select>
      </label>
      {mode === "library" && (
        <div className="switch">
          <Icon
            icon={LayoutGrid}
            label={t("grid")}
            aria-pressed={layout === "grid"}
            onClick={() => setLayout("grid")}
          />
          <Icon
            icon={List}
            label={t("list")}
            aria-pressed={layout === "list"}
            onClick={() => setLayout("list")}
          />
          <Icon
            icon={Columns3}
            label={t("columns")}
            aria-pressed={layout === "columns"}
            onClick={() => setLayout("columns")}
          />
        </div>
      )}
    </div>
  );
}
export function FolderCard({
  item,
  index,
  desk = false,
}: {
  item: Entry;
  index?: number;
  desk?: boolean;
}) {
  const {
    t,
    tree,
    entryProps,
    activate,
    renderFolderCard,
    features,
    canAdd,
    isDeletePending,
    folderCount,
    dirs,
    open,
    destination,
    canBatch,
    selected,
    move,
    naming,
  } = useDrive();
  const count = folderCount(item);
  const target = desk && selected.length > 0;
  const pending = isDeletePending(item);
  return (
    <div
      className={
        "folder-card" + (!desk && selected.includes(item.id) ? " picked" : "")
      }
      data-index={index}
      role={index === undefined ? undefined : "listitem"}
      aria-posinset={index === undefined ? undefined : index + 1}
      aria-setsize={index === undefined ? undefined : dirs.length}
      {...(desk
        ? {
            "data-delete-pending": pending || undefined,
            "aria-busy": pending || undefined,
          }
        : entryProps(item))}
      {...(item.deleted ? {} : destination(item.id))}
    >
      {!desk && naming?.item?.id === item.id ? (
        <div className="naming">
          <FolderArt item={item} />
          <NameField item={item} />
        </div>
      ) : (
        <button
          type="button"
          disabled={
            pending ||
            (target && (!canAdd(item.id) || !canBatch(selected, "move")))
          }
          aria-label={!desk && renderFolderCard ? item.name : undefined}
          onClick={(e) =>
            desk
              ? target
                ? move(selected, item.id)
                : open(item)
              : activate(item, e)
          }
        >
          {!desk && renderFolderCard ? (
            <HostBoundary fallback={<bdi>{item.name}</bdi>} reset={item}>
              {attempt(() => (
                <>
                  {renderFolderCard({
                    folder: item,
                    selected: selected.includes(item.id),
                    count: count ?? 0,
                    countKnown: count !== undefined,
                  })}
                </>
              )) ?? <bdi>{item.name}</bdi>}
            </HostBoundary>
          ) : (
            <>
              <FolderArt item={item} />
              <div className="truncate">
                <strong>
                  <bdi>
                    {desk && item.id !== "root"
                      ? tree.label(item.id)
                      : item.name}
                  </bdi>
                </strong>
                <small>
                  {count === undefined
                    ? "\u00A0"
                    : t(
                        tree.children.has(item.id) || item.deleted
                          ? "itemCount"
                          : "fileCount",
                        {
                          count,
                        },
                      )}
                </small>
                {!desk && <Where item={item} />}
              </div>
              {!desk && features.favorites && item.star && (
                <Star className="gold" fill="currentColor" />
              )}
              {desk && <ChevronRight />}
            </>
          )}
        </button>
      )}
      {!desk && <Select item={item} />}
      {!desk && <More item={item} />}
    </div>
  );
}
/** Shown in place of Delete. It says which entry prevents it. */
export function DeniedDelete({ ids }: { ids: readonly string[] }) {
  const { t, undeletable, notify, deletionMode } = useDrive();
  const reason = undeletable(ids);
  if (!reason) return null;
  return (
    <button
      type="button"
      aria-disabled
      aria-description={reason}
      title={reason}
      onClick={() => notify(reason)}
    >
      <Trash2 />
      {t(deletionMode === "permanent" ? "deletePermanently" : "delete")}
    </button>
  );
}
export function Select({ item }: { item: Entry }) {
  const { t, selected, activate, eligible } = useDrive();
  return (
    <button
      type="button"
      className="check"
      role="checkbox"
      disabled={!eligible(item)}
      aria-label={t("selectItem", { name: item.name })}
      aria-checked={selected.includes(item.id)}
      onClick={(e) => activate(item, e, true)}
    >
      <Check />
    </button>
  );
}
export function More({ item }: { item: Entry }) {
  const { t, show, isDeletePending, menuPoint } = useDrive();
  return (
    <Icon
      icon={Ellipsis}
      disabled={isDeletePending(item)}
      label={t("itemMenu", { name: item.name })}
      onClick={(e) =>
        show({ type: "actions", item, point: menuPoint(e.currentTarget) })
      }
    />
  );
}
export function Rows() {
  const {
    t,
    features,
    bytes,
    stamp,
    files,
    selected,
    setSelected,
    activate,
    entryProps,
    isDeletePending,
    list,
    choices: selectable,
    limit,
    naming,
  } = useDrive();
  const selectedIds = new Set(selected);
  const all =
    selected.length > 0 &&
    (selected.length >= limit ||
      selectable.every((x) => selectedIds.has(x.id)));
  return (
    <div className="rows" data-custom-list={list ? true : undefined}>
      <div className="row columns" style={list?.style}>
        <button
          type="button"
          role="checkbox"
          className="check"
          aria-label={t("selectAll")}
          aria-checked={all || (selected.length ? "mixed" : false)}
          onClick={() => setSelected(all ? [] : selectable.map((x) => x.id))}
        >
          <Check />
        </button>
        {list ? (
          list.cells.map((col, i) => {
            const label =
              col.label ??
              (col.key === "name"
                ? t("fileName")
                : col.key === "date" || col.key === "modified"
                  ? t("modified")
                  : col.key === "size"
                    ? t("size")
                    : col.key);
            return (
              <ColumnHeading
                model={list}
                key={col.key}
                index={i}
                label={label}
                resizeLabel={t("resizeColumn", { name: label })}
              />
            );
          })
        ) : (
          <>
            <SortHeading
              first="name"
              second="name-desc"
              label={t("fileName")}
            />
            <SortHeading
              className="date"
              first="newest"
              second="oldest"
              label={t("modified")}
            />
            <SortHeading first="size" second="smallest" label={t("size")} />
          </>
        )}
      </div>
      <FileWindow>
        {(item, index) => (
          <div
            style={list?.style}
            role="listitem"
            aria-posinset={index + 1}
            aria-setsize={files.length}
            data-index={index}
            key={item.id}
            className={"row " + (selected.includes(item.id) ? "picked" : "")}
            {...entryProps(item)}
          >
            <Select item={item} />
            {list ? (
              list.cells.map((col) => {
                const name = col.key === "name";
                const plain = name && <FileName name={item.name} />;
                const value = col.render ? (
                  <HostBoundary fallback={plain} reset={item}>
                    {attempt(() => <>{col.render!(item)}</>) ?? plain}
                  </HostBoundary>
                ) : name ? (
                  <>
                    <Thumb item={item} />
                    <span className="row-text">
                      <strong>
                        <FileName name={item.name} />
                      </strong>
                      <Where item={item} />
                    </span>
                    {features.favorites && item.star && (
                      <Star className="gold" fill="currentColor" />
                    )}
                  </>
                ) : col.key === "size" ? (
                  bytes(item.size)
                ) : col.key === "date" || col.key === "modified" ? (
                  stamp(item.date)
                ) : null;
                return name && naming?.item?.id === item.id ? (
                  <div
                    key={col.key}
                    style={col.style}
                    className="naming row-name"
                  >
                    <Thumb item={item} />
                    <NameField item={item} />
                  </div>
                ) : name ? (
                  <button
                    type="button"
                    key={col.key}
                    style={col.style}
                    className="row-name"
                    disabled={isDeletePending(item)}
                    aria-label={item.name}
                    onClick={(e) => activate(item, e)}
                  >
                    {value}
                  </button>
                ) : (
                  <div key={col.key} style={col.style} className="file-cell">
                    {value}
                  </div>
                );
              })
            ) : (
              <>
                {" "}
                {naming?.item?.id === item.id ? (
                  <div className="naming row-name">
                    <Thumb item={item} />
                    <NameField item={item} />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="row-name"
                    disabled={isDeletePending(item)}
                    onClick={(e) => activate(item, e)}
                  >
                    <Thumb item={item} />
                    <span className="row-text">
                      <strong>
                        <FileName name={item.name} />
                      </strong>
                      <Where item={item} />
                    </span>
                    {features.favorites && item.star && (
                      <Star className="gold" fill="currentColor" />
                    )}
                  </button>
                )}
                <span className="date">{stamp(item.date)}</span>
                <span>{bytes(item.size)}</span>
              </>
            )}
            <More item={item} />
          </div>
        )}
      </FileWindow>
    </div>
  );
}
export function Empty() {
  const {
    t,
    go,
    query,
    setQuery,
    resetVisibleSelection,
    folder,
    addHere,
    canUpload,
    toolbar,
    input,
    place,
    mode,
    folders,
  } = useDrive();
  const upload =
    !!folder && addHere && canUpload && !toolbar?.hidden?.includes("upload");
  return (
    <div className="empty">
      <StatusMessage kind="empty" />
      {query ? (
        <button
          type="button"
          className="outline"
          onClick={() => {
            setQuery("");
            resetVisibleSelection();
          }}
        >
          {t("clearSearch")}
        </button>
      ) : upload ? (
        <>
          <small>{t("drop")}</small>
          <button
            type="button"
            className="primary"
            onClick={() => input.current?.click()}
          >
            <Upload />
            {t("upload")}
          </button>
        </>
      ) : place !== "root" ? (
        <button type="button" className="outline" onClick={() => go("root")}>
          {t("showAll")}
        </button>
      ) : (
        mode === "organize" &&
        folders.length > 0 && <small>{t("chooseSource")}</small>
      )}
    </div>
  );
}
