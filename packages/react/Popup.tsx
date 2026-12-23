import { Conflicts } from "./Conflicts";
import { SavedSearches } from "./SavedSearches";
import { CopyDetails } from "./CopyDetails";
import { SaveAs } from "./SaveAs";
import { SelectionBasket } from "./SelectionBasket";
import { detached, useDialogFields } from "./useDialogFields";
import { nameKey } from "@h2-internal/core";
import { FileName } from "./FileName";
import { useState, useRef, useLayoutEffect, useMemo } from "react";
import { useFixedWindow } from "./useFixedWindow";
import {
  ClipboardPaste,
  Columns3,
  Folder,
  FolderPlus,
  LayoutGrid,
  List,
  ListChecks,
  Search,
  Upload,
  X,
} from "./icons";
import { ItemActions } from "./ActionButtons";
import { folderColors, useDrive, type DialogState } from "./controller";
import { Sharing } from "./Sharing";
import { Versions } from "./Versions";
import { BulkRename } from "./BulkRename";
import { FiltersPanel } from "./FiltersPanel";
import { AppearancePanel } from "./AppearancePanel";
import { QuickLook, Commands } from "./Surfaces";
import { Icon, Dot } from "./shared";
import { activeElement, eventTarget, isElement, isNode } from "./dom";
import { exits, leave } from "./motionEffects";
import { HostBoundary } from "./HostContent";
export function Popup({ modal }: { modal: DialogState }) {
  const {
    t,
    deletionMode,
    confirmDeletion,
    canRemove,
    keys,
    showDemoInfo,
    settingsTitle,
    allowed,
    controls,
    controlled,
    canEdit,
    tags,
    canPlace,
    language,
    show,
    go,
    rename,
    tag,
    paint,
    folders,
    tree,
    selected,
    mode,
    move,
    saveAs,
    copyDetails,
    conflicts,
    title,
    input,
    toolbar,
    itemMenu,
    paste,
    clipIds,
    pasteTarget,
    addHere,
    openRows,
    selectVisible,
    menuOpener,
    canCreate,
    canUpload,
    layout,
    setLayout,
  } = useDrive();
  const { type, item } = modal;
  const bulk =
    canEdit &&
    type === "actions" &&
    mode !== "preview" &&
    selected.length > 1 &&
    selected.includes(item.id);
  const ids = bulk || !item ? selected : [item.id];
  // Where a folder can go, without the folder itself and what is in it.
  const moving = ids.join("\0");
  const targets = useMemo(
    () =>
      type === "move"
        ? [
            { id: "root", label: t("root") },
            ...folders
              .filter((x) => !tree.path(x.id).some((f) => ids.includes(f.id)))
              .map((x) => ({ id: x.id, label: tree.label(x.id) })),
          ]
        : [],
    [type, tree, moving, language],
  );
  const [filter, setFilter] = useState("");
  const key = nameKey(filter.trim()).toLocaleLowerCase(language);
  const matches = useMemo(
    () =>
      targets.filter((x) =>
        nameKey(x.label).toLocaleLowerCase(language).includes(key),
      ),
    [targets, key, language],
  );
  const list = useFixedWindow(matches.length, 40, "dialog");
  const target = (x: { id: string; label: string }) => (
    <button
      type="button"
      key={x.id}
      title={list.windowed ? x.label : undefined}
      disabled={!canPlace(ids, x.id)}
      onClick={() => {
        move(ids, x.id);
        close();
      }}
    >
      <Folder />
      {list.windowed ? <span>{x.label}</span> : x.label}
    </button>
  );
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);
  const nameFields = useDialogFields(() => {
    if (nameInput.current)
      setError(rename(item, nameInput.current.value.trim()) ?? "");
  });
  const close = () => show(null);
  const point = "point" in modal ? modal.point : undefined;
  // The command palette covers its own panel, not the host page around it.
  const contained = type === "commands";
  // Dialogs at a point and the palette are non-modal; everything else is modal.
  const popover = !!point || contained;
  const restoreFocus = useRef(true);
  const opener = useRef<Element | null>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const trigger = activeElement(dialog);
    // Safari does not focus clicked buttons, so prefer the recorded invoker.
    opener.current = menuOpener.current ?? trigger;
    menuOpener.current = null;
    const offsets: { node: HTMLElement; x: number; y: number }[] = [];
    if (isElement(trigger))
      for (let node = trigger.parentElement; node; node = node.parentElement) {
        if (
          node.scrollHeight > node.clientHeight ||
          node.scrollWidth > node.clientWidth
        )
          offsets.push({ node, x: node.scrollLeft, y: node.scrollTop });
      }
    if (contained) {
      const root = dialog.closest(".h2fb");
      const box = root?.getBoundingClientRect();
      const view = dialog.ownerDocument.defaultView ?? window;
      // Too little of the panel is on screen to use the palette.
      if (
        box &&
        Math.min(view.innerHeight, box.bottom) - Math.max(0, box.top) < 240
      )
        root?.scrollIntoView({ block: "nearest", behavior: "instant" });
      // Focus moves before the palette is placed; keep that from scrolling the page.
      Object.assign(dialog.style, { position: "fixed", left: "0", top: "0" });
    }
    if (popover) dialog.show();
    else dialog.showModal();
    dialog
      .querySelector<HTMLElement>(".quick-body")
      ?.focus({ preventScroll: true });
    dialog
      .querySelector<HTMLButtonElement>(
        ".menu button:not(:disabled), .menu a[href]",
      )
      ?.focus();
    const field = dialog.querySelector<HTMLInputElement>(
      "input:not([type=checkbox])",
    );
    field?.focus();
    field?.select();
    if (contained) dialog.style.position = "";
    return () => {
      leave(dialog);
      dialog.close();
      if (!restoreFocus.current) return;
      if (isElement(trigger) && trigger.isConnected)
        trigger.focus({ preventScroll: true });
      for (const { node, x, y } of offsets) {
        node.scrollTop = y;
        node.scrollLeft = x;
      }
    };
  }, []);
  // Keys and Escape need the focus to stay in the dialog when a control leaves.
  const hadFocus = !!ref.current?.contains(activeElement(ref.current));
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!hadFocus || !dialog?.open || activeElement(dialog)) return;
    const body = dialog.querySelector<HTMLElement>(".quick-body");
    (body ?? dialog).focus({ preventScroll: true });
  });
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!popover || !dialog) return;
    const view = dialog.ownerDocument.defaultView ?? window;
    function place() {
      if (!dialog) return;
      // A non-modal dialog is positioned against the panel root's padding box.
      const root = dialog.closest(".h2fb");
      const panel = root?.getBoundingClientRect();
      // A host can scale or zoom the panel. Measure on screen, place in its units.
      const scale =
        (panel && isElement(root) && root.offsetWidth
          ? panel.width / root.offsetWidth
          : 1) || 1;
      const originX = panel && root ? panel.left + root.clientLeft * scale : 0,
        originY = panel && root ? panel.top + root.clientTop * scale : 0;
      const left = Math.max(0, panel?.left ?? 0) + 8,
        top = Math.max(0, panel?.top ?? 0) + 8,
        right = Math.min(view.innerWidth, panel?.right ?? Infinity) - 8,
        bottom = Math.min(view.innerHeight, panel?.bottom ?? Infinity) - 8;
      const room = Math.min(
        Math.max(0, bottom - top),
        ((point && itemMenu?.maxHeight) ?? Infinity) * scale,
      );
      if (point)
        dialog.style.width =
          itemMenu?.width === undefined ? "" : itemMenu.width + "px";
      dialog.style.maxWidth = Math.max(0, right - left) / scale + "px";
      dialog.style.maxHeight = room / scale + "px";
      // Layout sizes ignore the entrance animation's transform.
      const width = dialog.offsetWidth * scale,
        height = Math.min(dialog.offsetHeight * scale, room);
      if (!point) {
        dialog.style.left =
          ((left + right - width) / 2 - originX) / scale + "px";
        dialog.style.top =
          ((top + bottom - height) / 2 - originY) / scale + "px";
        return;
      }
      const rtl = getComputedStyle(dialog).direction === "rtl";
      const x = Math.max(
        left,
        Math.min(rtl ? point.x - width : point.x, right - width),
      );
      const y = Math.max(
        top,
        Math.min(
          point.y + height <= bottom || point.top - height < top
            ? point.y
            : point.top - height,
          bottom - height,
        ),
      );
      dialog.style.left = (x - originX) / scale + "px";
      dialog.style.top = (y - originY) / scale + "px";
    }
    place();
    view.addEventListener("resize", place);
    const observer = new ResizeObserver(place);
    observer.observe(dialog);
    const panel = dialog.closest(".h2fb");
    if (panel) observer.observe(panel);
    const doc = dialog.ownerDocument;
    const trigger = opener.current;
    let triggerPress: number | undefined;
    function onTrigger(target: EventTarget | null) {
      return (
        trigger?.tagName === "BUTTON" &&
        isNode(target) &&
        trigger.contains(target)
      );
    }
    function toggleOff(e: MouseEvent) {
      if (!onTrigger(eventTarget(e))) return;
      e.preventDefault();
      e.stopPropagation();
      close();
    }
    function dismiss(e: Event) {
      const origin = eventTarget(e);
      const target = isNode(origin) ? origin : null;
      if (!popover || (target && dialog?.contains(target))) return;
      // Keep focus in the menu until the trigger click completes. A press
      // canceled outside the trigger leaves no click handler behind.
      if (
        "pointerId" in e &&
        (e as PointerEvent).button === 0 &&
        onTrigger(target)
      ) {
        triggerPress = (e as PointerEvent).pointerId;
        e.preventDefault();
        return;
      }
      // The palette's backdrop closes on click, so the press cannot reach files.
      if (contained && target && panel?.contains(target)) return;
      restoreFocus.current = false;
      close();
    }
    function endPress(e: PointerEvent) {
      if (e.pointerId !== triggerPress) return;
      triggerPress = undefined;
      if (e.type === "pointercancel" || !onTrigger(eventTarget(e))) close();
    }
    doc.addEventListener("click", toggleOff, true);
    doc.addEventListener("pointerup", endPress, true);
    doc.addEventListener("pointercancel", endPress, true);
    doc.addEventListener("pointerdown", dismiss, true);
    if (point) doc.addEventListener("wheel", dismiss, true);
    return () => {
      observer.disconnect();
      view.removeEventListener("resize", place);
      doc.removeEventListener("click", toggleOff, true);
      doc.removeEventListener("pointerup", endPress, true);
      doc.removeEventListener("pointercancel", endPress, true);
      doc.removeEventListener("pointerdown", dismiss, true);
      doc.removeEventListener("wheel", dismiss, true);
    };
  }, [point, itemMenu?.width, itemMenu?.maxHeight]);
  const titles = {
    sharing: t("sharing"),
    versions: t("versions"),
    basket: t("selectionBasket"),
    conflicts: t("reviewConflicts"),
    savedSearches: t("savedSearches"),
    saveAs: t("saveAs"),
    copyDetails: t("copyDetails"),
    bulkRename: t("bulkRename"),
    filters: t("filters"),
    appearance: settingsTitle,
    quick: item?.name,
    commands: t("commands"),
    help: t(showDemoInfo ? "help" : "shortcuts"),
    create: t("newFolder"),
    rename: t("rename"),
    actions: bulk ? t("selected", { count: ids.length }) : item?.name,
    space: title,
    path: t("hiddenFolders"),
    delete: t("deletePermanently"),
    move: t("destination"),
    tag: t("editTag"),
    color: t("editColor"),
  };
  return (
    <>
      {contained && (
        <div
          ref={exits}
          className="shade contained"
          // Keep focus in the palette until the click closes it.
          onMouseDown={(e) => e.preventDefault()}
          onClick={close}
        />
      )}
      <dialog
        ref={ref}
        tabIndex={-1}
        className={type + "-dialog"}
        aria-label={titles[type]}
        data-pointer={point ? true : undefined}
        data-contained={contained || undefined}
        onBlur={(e) => {
          if (
            popover &&
            // StrictMode's simulated unmount closes the dialog and moves focus.
            e.currentTarget.open &&
            isNode(e.relatedTarget) &&
            !e.currentTarget.contains(e.relatedTarget)
          ) {
            restoreFocus.current = false;
            close();
          }
        }}
        onKeyDown={(e) => {
          if (popover && e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            close();
            return;
          }
          if (
            !["actions", "space", "path", "move", "tag", "color"].includes(
              type,
            ) ||
            !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) ||
            (["Home", "End"].includes(e.key) &&
              isElement(e.target) &&
              e.target.matches("input"))
          )
            return;
          if (list.windowed) {
            const row = isElement(e.target)
              ? e.target.closest<HTMLElement>("[data-window-index]")
              : null;
            const last = matches.length - 1;
            const step = ["ArrowUp", "End"].includes(e.key) ? -1 : 1;
            const from = row ? Number(row.dataset.windowIndex) : -1;
            let next =
              e.key === "Home" ? 0 : e.key === "End" ? last : from + step;
            if (next < 0 || next > last) next = step < 0 ? last : 0;
            // The folder that holds the selection cannot be chosen.
            while (matches[next] && !canPlace(ids, matches[next].id))
              next += step;
            e.preventDefault();
            list.focus(next, "button");
            return;
          }
          const entries = Array.from(
            e.currentTarget.querySelectorAll<HTMLElement>(
              ".menu button:not(:disabled), .menu a[href]",
            ),
          );
          if (!entries.length) return;
          e.preventDefault();
          const index = entries.indexOf(
            activeElement(e.currentTarget) as HTMLElement,
          );
          const next =
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? entries.length - 1
                : index + (e.key === "ArrowDown" ? 1 : -1);
          const target = entries[(next + entries.length) % entries.length];
          target.focus();
          // Firefox leaves a partly clipped item where it is on focus.
          target.scrollIntoView({ block: "nearest" });
        }}
        onCancel={close}
        onClick={(e) => {
          if (e.target === ref.current) close();
        }}
      >
        <div className="popup">
          <h3>
            {titles[type] && <FileName name={titles[type]} />}
            <Icon label={t("close")} icon={X} onClick={close} />
          </h3>
          <HostBoundary
            fallback={<p role="alert">{t("unavailableItem")}</p>}
            reset={item}
          >
            {type === "sharing" && <Sharing item={item} />}
            {type === "versions" && <Versions item={item} />}
            {type === "saveAs" && saveAs && canEdit && (
              <SaveAs options={saveAs} close={close} />
            )}
            {type === "copyDetails" && copyDetails && (
              <CopyDetails
                ids={modal.ids}
                options={typeof copyDetails === "object" ? copyDetails : {}}
              />
            )}
            {type === "savedSearches" && <SavedSearches close={close} />}
            {type === "conflicts" && conflicts && canEdit && (
              <Conflicts options={conflicts} close={close} />
            )}
            {type === "basket" && <SelectionBasket close={close} />}
            {type === "bulkRename" && <BulkRename />}
            {type === "filters" && <FiltersPanel />}
            {type === "appearance" && <AppearancePanel />}
            {type === "commands" && <Commands item={item} />}
            {type === "quick" && allowed(item, "preview") && (
              <QuickLook item={item} />
            )}
            {type === "help" && (
              <>
                {showDemoInfo && <p>{t("helpText")}</p>}
                {[
                  [t("commands"), keys.hint("commands")],
                  ...(controls.search
                    ? [[t("search"), keys.hint("search")]]
                    : []),
                  [t("quick"), keys.hint("quick")],
                  [t("toggleItem"), "Ctrl + Space"],
                  [t("rangeSelect"), "Shift + Space"],
                  [t("contextActions"), "Shift + F10"],
                  [t("selectFiles"), keys.hint("selectAll")],
                  ...(canEdit
                    ? [
                        [t("copyItem"), keys.hint("copy")],
                        [t("cut"), keys.hint("cut")],
                        [t("paste"), keys.hint("paste")],
                      ]
                    : []),
                  ...(!canEdit || controlled
                    ? []
                    : [
                        [t("undoLast"), keys.hint("undo")],
                        [t("redoLast"), keys.hint("redo")],
                      ]),
                  [t("shortcuts"), keys.hint("help")],
                  [t("goBack"), keys.hint("back")],
                  [t("goForward"), keys.hint("forward")],
                  ...(canEdit && deletionMode !== "disabled"
                    ? [
                        [
                          t(
                            deletionMode === "permanent"
                              ? "deletePermanently"
                              : "toTrash",
                          ),
                          keys.hint("trash"),
                        ],
                      ]
                    : []),
                  [t("navigate"), "←   →"],
                  [t("escape"), "Esc"],
                ]
                  .filter(([, key]) => !!key)
                  .map(([label, key]) => (
                    <div className="hint" key={label}>
                      {label}
                      <kbd>{key}</kbd>
                    </div>
                  ))}
              </>
            )}
          </HostBoundary>
          {["create", "rename"].includes(type) && (
            <div className="dialog-fields" {...nameFields.fields}>
              <input
                name="filename"
                ref={nameInput}
                form={nameFields.formId}
                aria-label={t("name")}
                maxLength={Math.max(120, item?.name.length ?? 0)}
                required
                dir="auto"
                defaultValue={item?.name}
                placeholder={item ? t("name") : t("folderName")}
              />
              {error && <p role="alert">{error}</p>}
              <button
                type="button"
                className="primary"
                onClick={nameFields.apply}
              >
                {item ? t("save") : t("create")}
              </button>
            </div>
          )}
          {type === "delete" && (
            <p>{t("confirmPermanentDelete", { count: modal.ids.length })}</p>
          )}
          {targets.length > 8 && (
            <label className="menu-filter">
              <Search />
              <input
                type="search"
                form={detached}
                aria-label={t("findFolder")}
                placeholder={t("findFolder")}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  ref.current
                    ?.querySelector<HTMLElement>(".menu button:not(:disabled)")
                    ?.click();
                }}
              />
            </label>
          )}
          <div className="menu">
            {type === "delete" && (
              <>
                <button type="button" onClick={close}>
                  {t("cancelPick")}
                </button>
                <button
                  type="button"
                  className="danger"
                  disabled={!canRemove(modal.ids)}
                  onClick={() => confirmDeletion(modal.ids)}
                >
                  {t("deletePermanently")}
                </button>
              </>
            )}
            {type === "actions" && <ItemActions item={item} ids={ids} />}
            {type === "space" && (
              <>
                {addHere &&
                  canCreate &&
                  !toolbar?.hidden?.includes("create") && (
                    <button
                      type="button"
                      onClick={() => show({ type: "create" })}
                    >
                      <FolderPlus />
                      {t("newFolder")}
                    </button>
                  )}
                {addHere &&
                  canUpload &&
                  !toolbar?.hidden?.includes("upload") && (
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        input.current?.click();
                      }}
                    >
                      <Upload />
                      {t("upload")}
                    </button>
                  )}
                {canEdit && clipIds.length > 0 && pasteTarget && (
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      paste();
                    }}
                  >
                    <ClipboardPaste />
                    {t("paste")}
                  </button>
                )}
                {openRows.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      selectVisible();
                    }}
                  >
                    <ListChecks />
                    {t("selectAll")}
                  </button>
                )}
                {(
                  [
                    ["grid", LayoutGrid],
                    ["list", List],
                    ["columns", Columns3],
                  ] as const
                ).map(([view, Glyph]) => (
                  <button
                    type="button"
                    key={view}
                    aria-pressed={layout === view}
                    onClick={() => {
                      close();
                      setLayout(view);
                    }}
                  >
                    <Glyph />
                    {t(view)}
                  </button>
                ))}
              </>
            )}
            {type === "move" &&
              (list.windowed ? (
                <div
                  ref={list.ref}
                  className="windowed-menu"
                  style={list.style}
                >
                  {matches
                    .slice(list.range.start, list.range.end)
                    .map((x, i) => (
                      <div
                        key={x.id}
                        className="menu"
                        data-window-index={list.range.start + i}
                      >
                        {target(x)}
                      </div>
                    ))}
                </div>
              ) : (
                matches.map(target)
              ))}
            {type === "path" &&
              modal.places.map((place) => (
                <button
                  type="button"
                  key={place.id}
                  onClick={() => {
                    close();
                    go(place.id);
                  }}
                >
                  <Folder />
                  <bdi>{place.name}</bdi>
                </button>
              ))}
            {type === "tag" &&
              [...tags, { id: undefined, label: t("noTag") }].map(
                ({ id, label }) => (
                  <button
                    type="button"
                    key={id ?? "none"}
                    onClick={() => tag(ids, id)}
                  >
                    <Dot tag={id} />
                    {label}
                  </button>
                ),
              )}
            {type === "color" &&
              folderColors.map((color) => (
                <button
                  type="button"
                  key={color}
                  onClick={() => paint(ids, color)}
                >
                  <Folder
                    className={color}
                    fill="currentColor"
                    style={{ color: "var(--folder)" }}
                  />
                  {t(color)}
                </button>
              ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
