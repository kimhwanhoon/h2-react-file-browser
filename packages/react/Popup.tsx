import { useState, useRef, useLayoutEffect } from "react";
import { Folder, X } from "lucide-react";
import { ItemActions } from "./ActionButtons";
import { useDrive, type DialogState } from "./controller";
import { FiltersPanel } from "./FiltersPanel";
import { AppearancePanel } from "./AppearancePanel";
import { QuickLook, Commands } from "./Surfaces";
import { Icon, Dot } from "./shared";
export function Popup({ modal }: { modal: DialogState }) {
  const {
    t,
    features,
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
  const titles = {
    filters: t("filters"),
    appearance: settingsTitle,
    quick: item?.name,
    commands: t("commands"),
    help: t(showDemoInfo ? "help" : "shortcuts"),
    create: t("newFolder"),
    rename: t("rename"),
    actions: bulk ? t("selected", { count: ids.length }) : item?.name,
    move: t("destination"),
    tag: t("editTag"),
  };
  return (
    <dialog
      ref={ref}
      className={type + "-dialog"}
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
              [t("goBackKey"), keys.hint("back")],
              [t("goForwardKey"), keys.hint("forward")],
              ...(canEdit && features.trash
                ? [[t("toTrash"), keys.hint("trash")]]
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
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("filename") ?? "",
              );
              setError(rename(item, name.trim()) ?? "");
            }}
          >
            <input
              name="filename"
              aria-label={t("name")}
              maxLength={120}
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
          {type === "actions" && <ItemActions item={item} ids={ids} />}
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
                {x.id === "root" ? x.name : tree.label(x.id)}
              </button>
            ))}
          {type === "tag" &&
            [...labels, t("noTag")].map((name, i) => (
              <button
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
