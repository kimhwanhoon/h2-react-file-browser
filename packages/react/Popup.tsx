import { Conflicts } from "./Conflicts";
import { SavedSearches } from "./SavedSearches";
import { CopyDetails } from "./CopyDetails";
import { SaveAs } from "./SaveAs";
import { SelectionBasket } from "./SelectionBasket";
import { useDialogFields } from "./useDialogFields";
import { FileName } from "./FileName";
import { useState, useRef, useLayoutEffect } from "react";
import { Folder, X } from "./icons";
import { ItemActions } from "./ActionButtons";
import { useDrive, type DialogState } from "./controller";
import { Sharing } from "./Sharing";
import { Versions } from "./Versions";
import { BulkRename } from "./BulkRename";
import { FiltersPanel } from "./FiltersPanel";
import { AppearancePanel } from "./AppearancePanel";
import { QuickLook, Commands } from "./Surfaces";
import { Icon, Dot } from "./shared";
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
    labels,
    show,
    rename,
    tag,
    folders,
    tree,
    selected,
    mode,
    move,
    saveAs,
    copyDetails,
    conflicts,
  } = useDrive();
  const { type, item } = modal;
  const bulk =
    canEdit &&
    type === "actions" &&
    mode !== "preview" &&
    selected.length > 1 &&
    selected.includes(item.id);
  const ids = bulk || !item ? selected : [item.id];
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);
  const nameFields = useDialogFields(() => {
    if (nameInput.current)
      setError(rename(item, nameInput.current.value.trim()) ?? "");
  });
  const close = () => show(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    const offsets: { node: HTMLElement; x: number; y: number }[] = [];
    if (trigger instanceof HTMLElement)
      for (let node = trigger.parentElement; node; node = node.parentElement) {
        if (
          node.scrollHeight > node.clientHeight ||
          node.scrollWidth > node.clientWidth
        )
          offsets.push({ node, x: node.scrollLeft, y: node.scrollTop });
      }
    dialog.showModal();
    dialog
      .querySelector<HTMLElement>(".quick-body")
      ?.focus({ preventScroll: true });
    dialog
      .querySelector<HTMLButtonElement>(
        ".menu button:not(:disabled), .menu a[href]",
      )
      ?.focus();
    dialog
      .querySelector<HTMLInputElement>("input:not([type=checkbox])")
      ?.select();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
      for (const { node, x, y } of offsets) {
        node.scrollTop = y;
        node.scrollLeft = x;
      }
    };
  }, []);
  const point = modal.type === "actions" ? modal.point : undefined;
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!point || !dialog) return;
    function place() {
      if (!dialog || !point) return;
      const box = dialog.getBoundingClientRect();
      dialog.style.left =
        Math.max(8, Math.min(point.x, innerWidth - box.width - 8)) + "px";
      dialog.style.top =
        Math.max(8, Math.min(point.y, innerHeight - box.height - 8)) + "px";
    }
    place();
    window.addEventListener("resize", place);
    const observer = new ResizeObserver(place);
    observer.observe(dialog);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [point]);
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
    delete: t("deletePermanently"),
    move: t("destination"),
    tag: t("editTag"),
  };
  return (
    <dialog
      ref={ref}
      className={type + "-dialog"}
      aria-label={titles[type]}
      data-pointer={point ? true : undefined}
      onKeyDown={(e) => {
        if (
          type !== "actions" ||
          !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)
        )
          return;
        const entries = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>(
            ".menu button:not(:disabled), .menu a[href]",
          ),
        );
        if (!entries.length) return;
        e.preventDefault();
        const index = entries.indexOf(document.activeElement as HTMLElement);
        const next =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? entries.length - 1
              : index + (e.key === "ArrowDown" ? 1 : -1);
        entries[(next + entries.length) % entries.length]?.focus();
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
              ...(controls.search ? [[t("search"), keys.hint("search")]] : []),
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
        {["create", "rename"].includes(type) && (
          <div className="dialog-fields" {...nameFields.fields}>
            <input
              name="filename"
              ref={nameInput}
              form={nameFields.formId}
              aria-label={t("name")}
              maxLength={120}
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
          {type === "move" &&
            [{ id: "root", name: t("root") }, ...folders].map((x) => (
              <button
                type="button"
                key={x.id}
                onClick={() => {
                  move(item ? [item.id] : selected, x.id);
                  close();
                }}
              >
                <Folder />
                {x.id === "root" ? x.name : tree.label(x.id)}
              </button>
            ))}
          {type === "tag" &&
            [...labels, t("noTag")].map((name, i) => (
              <button
                type="button"
                key={i}
                onClick={() => tag(item, i === labels.length ? undefined : i)}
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
