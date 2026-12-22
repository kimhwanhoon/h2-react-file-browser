import { SurfaceSlot } from "./slots";
import { BasketButton } from "./SelectionBasket";
import { useLongPress } from "./gestures";
import { useHoverPreview } from "./useHoverPreview";
import { useId, useMemo, useRef, useState } from "react";
import { DetailsPanel } from "./DetailsPanel";
import { FileName } from "./FileName";
import { FolderFeedback } from "./FolderFeedback";
import { NameField, NewFolder } from "./NameField";
import { PageControls } from "./Pagination";
import { FilterBar } from "./FiltersPanel";
import { FolderMenu } from "./Header";
import { FileWindow } from "./FileWindow";
import { Sidebar } from "./Sidebar";
import {
  Star,
  Trash2,
  FolderPlus,
  Upload,
  ChevronLeft,
  ChevronRight,
  X,
  FolderInput,
  Save,
  Files,
  PanelRight,
  ClipboardPaste,
  Copy,
  Scissors,
  Send,
  Download,
  Pencil,
  ArchiveRestore,
} from "./icons";
import { totalSize, trashPlace, type Entry } from "@h2-internal/core";
import { Columns } from "./Columns";
import { CustomButtons } from "./ActionButtons";
import { useMarquee } from "./marquee";
import { useDrive } from "./controller";
import {
  Icon,
  Thumb,
  Controls,
  FolderCard,
  Select,
  More,
  Rows,
  Empty,
  DeniedDelete,
  Where,
} from "./shared";
import { isElement } from "./dom";
import { attempt } from "./attempt";
import { HostBoundary } from "./HostContent";
export function Library() {
  const {
    t,
    pagination,
    saveAs,
    conflicts,
    detailsPanel,
    hoverPreview,
    gestures,
    disabled,
    waitingFolder,
    naming,
    number,
    title,
    controls,
    allowed,
    tree,
    navigate,
    clipIds,
    paste,
    pasteTarget,
    addHere,
    setClipboard,
    clipboard,
    place,
    canGoBack,
    toolbar,
    canEdit,
    canUpload,
    canCreate,
    canGoForward,
    folder,
    query,
    go,
    items,
    features,
    trashPath,
    localScope,
    setSearchScope,
    resetVisibleSelection,
    destination,
    canRemove,
    requestRemoval,
    show,
    input,
    folderInput,
    uploadOptions,
    dirs,
    files,
    selected,
    layout,
    selectable,
    scrolling,
    setSelected,
    picker,
    menuPoint,
  } = useDrive();
  /** Everything in Trash, also what a filter hides. */
  const trash = useMemo(
    () =>
      place === "trash"
        ? items
            .filter((x) => x.deleted && (!x.trashRoot || x.trashRoot === x.id))
            .map((x) => x.id)
        : [],
    [place, items],
  );
  const creating = naming?.type === "create";
  const press = useLongPress(gestures.longPress && !disabled && !picker);
  const hover = useHoverPreview(hoverPreview);
  const marquee = useMarquee(selected, setSelected, files, dirs);
  const options = typeof detailsPanel === "object" ? detailsPanel : undefined;
  const [detailState, setDetailState] = useState(options?.defaultOpen ?? false);
  const showDetails = options?.open ?? detailState;
  const detailsId = useId();
  const detailsTrigger = useRef<HTMLButtonElement>(null);
  function toggleDetails(open: boolean) {
    if (options?.open === undefined) setDetailState(open);
    options?.onOpenChange?.(open);
    if (!open) detailsTrigger.current?.focus();
  }
  const intake = addHere && (
    <>
      {canCreate && !toolbar?.hidden?.includes("create") && (
        <button
          type="button"
          className="outline compact-action"
          title={t("newFolder")}
          aria-label={t("newFolder")}
          onClick={(e) =>
            show({ type: "create", point: menuPoint(e.currentTarget) })
          }
        >
          <FolderPlus />
          {t("newFolder")}
        </button>
      )}
      {canUpload &&
        uploadOptions?.allowFolders &&
        !toolbar?.hidden?.includes("upload") && (
          <Icon
            label={t("uploadFolder")}
            icon={FolderInput}
            onClick={() => folderInput.current?.click()}
          />
        )}
      {canUpload && !toolbar?.hidden?.includes("upload") && (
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
    </>
  );
  return (
    <div className="library">
      {controls.sidebar && (
        <SurfaceSlot name="sidebar">
          <Sidebar />
        </SurfaceSlot>
      )}
      <main
        ref={scrolling}
        {...marquee.handlers}
        {...hover.handlers}
        data-long-press={(gestures.longPress && !picker) || undefined}
        onPointerDownCapture={(e) => {
          press.start(e);
          hover.handlers.onPointerDownCapture?.();
        }}
        onPointerMoveCapture={press.move}
        onPointerUpCapture={press.cancel}
        onPointerCancelCapture={press.cancel}
        onScrollCapture={() => {
          press.cancel();
          hover.handlers.onScrollCapture?.();
        }}
        onContextMenuCapture={press.contextMenu}
        onContextMenu={(e) => {
          // Item menus stop propagation; this handles empty space in the pane.
          const target = isElement(e.target) ? e.target : null;
          if (
            e.defaultPrevented ||
            target?.closest(
              "[data-entry],input,textarea,select,a[href],[contenteditable],dialog",
            )
          )
            return;
          e.preventDefault();
          show({
            type: "space",
            point: menuPoint(e.currentTarget, e.nativeEvent),
          });
        }}
      >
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
                <button
                  type="button"
                  onClick={() => go("root")}
                  {...destination("root")}
                >
                  {t("root")}
                  <ChevronRight />
                </button>
                {tree
                  .path(folder.id)
                  .slice(0, -1)
                  .map((ancestor) => (
                    <button
                      type="button"
                      key={ancestor.id}
                      onClick={() => go(ancestor.id)}
                      {...destination(ancestor.id)}
                    >
                      <bdi>{ancestor.name}</bdi>
                      <ChevronRight />
                    </button>
                  ))}
              </>
            )}
            {trashPath.length > 0 && !query && (
              <>
                <button type="button" onClick={() => go("trash")}>
                  {t("trash")}
                  <ChevronRight />
                </button>
                {trashPath.slice(0, -1).map((ancestor) => (
                  <button
                    type="button"
                    key={ancestor.id}
                    onClick={() => go(trashPlace(ancestor.id))}
                  >
                    <bdi>{ancestor.name}</bdi>
                    <ChevronRight />
                  </button>
                ))}
              </>
            )}
            <h1>
              <bdi>{query ? t("results") : title}</bdi>
            </h1>
            {!picker && <BasketButton />}
            {!!detailsPanel && (
              <Icon
                ref={detailsTrigger}
                icon={PanelRight}
                label={t("details")}
                aria-expanded={showDetails}
                aria-controls={showDetails ? detailsId : undefined}
                onClick={() => toggleDetails(!showDetails)}
              />
            )}
          </div>
          <SurfaceSlot name="toolbar">
            {canEdit ? (
              <div className="buttons">
                <CustomButtons ids={selected} />
                {!!conflicts?.items.length && (
                  <Icon
                    icon={Files}
                    label={t("reviewConflicts")}
                    onClick={(event) => {
                      event.currentTarget.focus();
                      show({ type: "conflicts" });
                    }}
                  />
                )}
                {saveAs && (
                  <Icon
                    icon={Save}
                    label={t("saveAs")}
                    onClick={(event) => {
                      event.currentTarget.focus();
                      show({ type: "saveAs" });
                    }}
                  />
                )}
                {folder &&
                  allowed(folder, "rename") &&
                  !toolbar?.hidden?.includes("rename") && (
                    <Icon
                      label={t("renameFolder")}
                      icon={Pencil}
                      onClick={(e) =>
                        show({
                          type: "rename",
                          item: folder,
                          point: menuPoint(e.currentTarget),
                        })
                      }
                    />
                  )}
                {intake}
                {features.emptyTrash && place === "trash" && !query && (
                  <button
                    type="button"
                    className="outline"
                    disabled={!canRemove(trash)}
                    onClick={() => requestRemoval(trash)}
                  >
                    <Trash2 />
                    {t("emptyTrash")}
                  </button>
                )}
              </div>
            ) : picker ? (
              (canCreate || canUpload) && (
                <div className="buttons">{intake}</div>
              )
            ) : (
              <div className="buttons">
                <CustomButtons ids={selected} />
                <small className="read-only">{t("readOnly")}</small>
              </div>
            )}
          </SurfaceSlot>
        </div>
        {query && folder && controls.search && (
          <div
            className="search-scope"
            role="group"
            aria-label={t("searchScope")}
          >
            {(["all", "folder"] as const).map((scope) => (
              <button
                type="button"
                key={scope}
                aria-pressed={localScope === scope}
                onClick={() => {
                  setSearchScope(scope);
                  resetVisibleSelection();
                }}
              >
                <bdi>{scope === "all" ? t("root") : folder.name}</bdi>
              </button>
            ))}
          </div>
        )}
        <FilterBar />
        {waitingFolder && <FolderFeedback folder={waitingFolder} />}
        {!!clipIds.length && (
          <div className="clipboard">
            <span>
              {t(clipboard?.cut ? "cutReady" : "copyReady", {
                count: clipIds.length,
              })}
            </span>
            {pasteTarget && (
              <button type="button" onClick={() => paste()}>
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
        {layout !== "columns" && (creating || dirs.length > 0) && (
          <section>
            <h3>
              {t("folders")} <small>{number(dirs.length)}</small>
            </h3>
            <FileWindow folders lead={creating && <NewFolder />}>
              {(item, index) => (
                <FolderCard key={item.id} item={item} index={index} />
              )}
            </FileWindow>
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
          !pagination?.loading &&
          !waitingFolder &&
          !dirs.length &&
          !creating && <Empty />
        )}
        {pagination && <PageControls options={pagination} />}
      </main>
      {hover.content}
      {!!detailsPanel && showDetails && (
        <DetailsPanel
          id={detailsId}
          options={options ?? {}}
          close={() => toggleDetails(false)}
        />
      )}
      {!picker && selected.length > 0 && <Selection />}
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
  const {
    renderFileCard,
    renderFileBadge,
    renderFileFooter,
    isDeletePending,
    bytes,
    stamp,
    activate,
    selected,
    entryProps,
    features,
    naming,
  } = useDrive();
  const plain = <FileName name={item.name} />;
  return (
    <article
      role="listitem"
      data-index={index}
      aria-posinset={index + 1}
      aria-setsize={count}
      className={selected.includes(item.id) ? "picked" : ""}
      {...entryProps(item)}
    >
      {naming?.item?.id === item.id ? (
        <div className="card">
          <div className="cover">
            <Thumb item={item} />
          </div>
          <div className="caption">
            <NameField item={item} />
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="card"
          disabled={isDeletePending(item)}
          aria-label={renderFileCard ? item.name : undefined}
          onClick={(e) => activate(item, e)}
        >
          {renderFileCard ? (
            <HostBoundary fallback={plain} reset={item}>
              {attempt(() => (
                <>
                  {renderFileCard({
                    file: item,
                    selected: selected.includes(item.id),
                  })}
                </>
              )) ?? plain}
            </HostBoundary>
          ) : (
            <>
              <div className="cover">
                <Thumb item={item} />
                {features.favorites && item.star && (
                  <span className="star">
                    <Star fill="currentColor" />
                  </span>
                )}
              </div>
              <div className="caption">
                <strong>
                  <FileName name={item.name} />
                </strong>
                <small>
                  {bytes(item.size)}
                  <span>·</span>
                  {stamp(item.date)}
                </small>
                <Where item={item} />
              </div>
            </>
          )}
          {renderFileBadge && (
            <HostBoundary reset={item}>
              <span className="file-badge">
                {attempt(() => renderFileBadge(item))}
              </span>
            </HostBoundary>
          )}
          {renderFileFooter && (
            <HostBoundary reset={item}>
              {attempt(() => renderFileFooter(item))}
            </HostBoundary>
          )}
        </button>
      )}
      <Select item={item} />
      <More item={item} />
    </article>
  );
}
function Selection() {
  const {
    t,
    canEdit,
    transfers,
    bulkRename,
    copyDetails,
    setSelected,
    selected,
    show,
    menuPoint,
    canBatch,
    stage,
    deletionMode,
    canRemove,
    requestRemoval,
    trashed,
    restore,
    known,
    bytes,
    canDownload,
    download,
  } = useDrive();
  const key = selected.join("\0");
  const size = useMemo(() => totalSize(known, selected), [known, key]);
  return (
    <div className="selection">
      <Icon
        icon={X}
        label={t("clearSelection")}
        onClick={() => setSelected([])}
      />
      <span>
        {t("selected", { count: selected.length })}
        {!!size && <small> · {bytes(size)}</small>}
      </span>
      {canDownload(selected) && (
        <Icon
          icon={Download}
          label={t("download")}
          onClick={() => download(selected)}
        />
      )}
      {copyDetails && !trashed && (
        <button
          type="button"
          disabled={!canBatch(selected, "copy")}
          onClick={() => show({ type: "copyDetails", ids: selected })}
        >
          {t("copyDetails")}
        </button>
      )}
      {!canEdit ? null : trashed ? (
        <>
          <button
            type="button"
            disabled={!canBatch(selected, "delete")}
            onClick={() => restore(selected)}
          >
            <ArchiveRestore />
            {t("restore")}
          </button>
          {canRemove(selected) && (
            <button type="button" onClick={() => requestRemoval(selected)}>
              <Trash2 />
              {t("deletePermanently")}
            </button>
          )}
        </>
      ) : (
        <>
          {transfers && (
            <Icon
              icon={Send}
              label={t("sendTo")}
              disabled={!canBatch(selected, "move")}
              onClick={(e) =>
                transfers.channel.begin(
                  transfers.panelId,
                  selected,
                  e.currentTarget,
                )
              }
            />
          )}
          {bulkRename && selected.length > 1 && (
            <Icon
              icon={Pencil}
              label={t("bulkRename")}
              onClick={() => show({ type: "bulkRename" })}
            />
          )}
          <Icon
            disabled={!canBatch(selected, "copy")}
            icon={Copy}
            label={t("copyItem")}
            onClick={() => stage(selected, false)}
          />
          <Icon
            disabled={!canBatch(selected, "move")}
            icon={Scissors}
            label={t("cut")}
            onClick={() => stage(selected, true)}
          />
          <button
            type="button"
            disabled={!canBatch(selected, "move")}
            onClick={(e) =>
              show({ type: "move", point: menuPoint(e.currentTarget) })
            }
          >
            <FolderInput />
            {t("move")}
          </button>
          {canRemove(selected) ? (
            <button type="button" onClick={() => requestRemoval(selected)}>
              <Trash2 />
              {t(deletionMode === "permanent" ? "deletePermanently" : "delete")}
            </button>
          ) : (
            <DeniedDelete ids={selected} />
          )}
        </>
      )}
    </div>
  );
}
