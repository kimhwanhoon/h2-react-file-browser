import { useState, useRef, useLayoutEffect } from "react";
import {
  Folder,
  Star,
  Trash2,
  Copy,
  Scissors,
  ClipboardPaste,
  X,
  Download,
  FolderInput,
  Pencil,
  Tag,
  Eye,
  ArchiveRestore,
} from "lucide-react";
import { useDrive, type DialogState } from "./controller";
import { AppearancePanel } from "./AppearancePanel";
import { QuickLook, Commands } from "./Surfaces";
import { Icon, Dot } from "./shared";
export function Popup({ modal }: { modal: DialogState }) {
  const {
    t,
    showDemoInfo,
    controlled,
    labels,
    show,
    rename,
    star,
    stage,
    trash,
    clipIds,
    paste,
    patch,
    open,
    folders,
    tree,
    selected,
    mode,
    move,
    restore,
  } = useDrive();
  const { type, item } = modal;
  const bulk =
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
    dialog.querySelector<HTMLButtonElement>(".menu button")?.focus();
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
    appearance: t("appearance"),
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
        {type === "appearance" && <AppearancePanel />}
        {type === "commands" && <Commands item={item} />}
        {type === "quick" && <QuickLook item={item} />}
        {type === "help" && (
          <>
            {showDemoInfo && <p>{t("helpText")}</p>}
            {[
              [t("commands"), "⌘ / Ctrl + K"],
              [t("search"), "/"],
              [t("quick"), "Space"],
              [t("toggleItem"), "Ctrl + Space"],
              [t("rangeSelect"), "Shift + Space"],
              [t("contextActions"), "Shift + F10"],
              [t("selectFiles"), "⌘ / Ctrl + A"],
              [t("copyItem"), "⌘ / Ctrl + C"],
              [t("cut"), "⌘ / Ctrl + X"],
              [t("paste"), "⌘ / Ctrl + V"],
              ...(controlled
                ? []
                : [
                    [t("undoLast"), "⌘ / Ctrl + Z"],
                    [t("redoLast"), "⌘ / Ctrl + Shift + Z"],
                  ]),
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
          {type === "actions" && (
            <>
              {!bulk && (
                <button onClick={() => show({ type: "quick", item })}>
                  <Eye />
                  {t("quick")}
                </button>
              )}
              {bulk ? null : item.folder ? (
                !item.deleted && (
                  <button onClick={() => open(item)}>
                    <Folder />
                    {t("openFolder")}
                  </button>
                )
              ) : (
                <>
                  <button onClick={() => open(item)}>
                    <Eye />
                    {t("preview")}
                  </button>
                  <a href={item.url} download={item.name} onClick={close}>
                    <Download />
                    {t("download")}
                  </a>
                </>
              )}
              {item.deleted ? (
                <button onClick={() => restore(ids)}>
                  <ArchiveRestore />
                  {t("restore")}
                </button>
              ) : (
                <>
                  <button onClick={() => stage(ids, false)}>
                    <Copy />
                    {t("copyItem")}
                  </button>
                  <button onClick={() => stage(ids, true)}>
                    <Scissors />
                    {t("cut")}
                  </button>
                  {!bulk && item.folder && !!clipIds.length && (
                    <button
                      onClick={() => {
                        paste(item.id);
                        close();
                      }}
                    >
                      <ClipboardPaste />
                      {t("pasteInto")}
                    </button>
                  )}
                  {!bulk && !item.folder && (
                    <>
                      <button onClick={() => star(item)}>
                        <Star />
                        {item.star ? t("removeFavorite") : t("favorite")}
                      </button>
                      <button onClick={() => show({ type: "tag", item })}>
                        <Tag />
                        {t("editTag")}
                      </button>
                    </>
                  )}
                  {!bulk && (
                    <button onClick={() => show({ type: "rename", item })}>
                      <Pencil />
                      {t("rename")}
                    </button>
                  )}
                  <button
                    onClick={() =>
                      show(bulk ? { type: "move" } : { type: "move", item })
                    }
                  >
                    <FolderInput />
                    {t("move")}
                  </button>
                  <button className="danger" onClick={() => trash(ids)}>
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
                {x.id === "root" ? x.name : tree.label(x.id)}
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
