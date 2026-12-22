import { Fragment } from "react";
import { DeniedDelete } from "./shared";
import {
  Folder,
  Star,
  Trash2,
  Copy,
  Scissors,
  ClipboardPaste,
  Download,
  FolderInput,
  FolderSearch,
  Palette,
  Pencil,
  Tag,
  Eye,
  Users,
  History,
  ArchiveRestore,
} from "./icons";
import type { Entry } from "@h2-internal/core";
import { useDrive } from "./controller";
import { DownloadLink } from "./DownloadLink";
import {
  actionContext,
  collectBrowserActions,
  type ItemMenuAction,
} from "./extensions";
import { attempt } from "./attempt";

function useCustomActions(ids: readonly string[], menu: boolean) {
  const {
    known,
    place,
    language,
    toolbar,
    itemMenu,
    plugins,
    show,
    canEdit,
    disabled,
    picker,
    status,
  } = useDrive();
  const actions = (menu ? itemMenu : toolbar)?.actions;
  const result = new Map<string, React.ReactNode>();
  if (
    disabled ||
    picker ||
    status !== "ready" ||
    (!actions && !plugins?.length)
  )
    return result;
  const context = actionContext(known, ids, place, language);
  const contributed = collectBrowserActions(
    context,
    attempt(() => actions?.(context)) ?? [],
    plugins ?? [],
    menu ? "itemMenu" : "toolbar",
  );
  for (const [key, action] of contributed) {
    if (!canEdit && !action.allowInReadOnly) continue;
    result.set(
      key,
      <button
        key={key}
        type="button"
        className={menu ? "custom-action" : "outline custom-action"}
        disabled={action.disabled}
        onClick={() => {
          if (menu) show(null);
          action.onSelect(context);
        }}
      >
        {action.icon}
        {action.label}
      </button>,
    );
  }
  return result;
}
export function CustomButtons({ ids }: { ids: readonly string[] }) {
  return <>{Array.from(useCustomActions(ids, false).values())}</>;
}
export function ItemActions({ item, ids }: { item: Entry; ids: string[] }) {
  const {
    t,
    show,
    star,
    starred,
    canDownload,
    download,
    getSelectionItem,
    query,
    openFolder,
    showInFolder,
    stage,
    requestRemoval,
    canRemove,
    deletionMode,
    allowed,
    canBatch,
    canAdd,
    clipIds,
    paste,
    open,
    restore,
    sharing,
    versionHistory,
    itemMenu,
    features,
    canEdit,
    copyDetails,
  } = useDrive();
  const single = ids.length === 1;
  const buttons = new Map<ItemMenuAction, React.ReactNode>();
  if (single) {
    buttons.set(
      "quick",
      <button type="button" onClick={() => show({ type: "quick", item })}>
        <Eye />
        {t("quick")}
      </button>,
    );
    if (item.folder) {
      buttons.set(
        "open",
        <button type="button" onClick={() => open(item)}>
          <Folder />
          {t("openFolder")}
        </button>,
      );
    } else {
      buttons.set(
        "preview",
        <button type="button" onClick={() => open(item)}>
          <Eye />
          {t("preview")}
        </button>,
      );
      const source = item.downloadUrl ?? item.url;
      if (source)
        buttons.set(
          "download",
          <DownloadLink
            href={source}
            download={item.name}
            onClick={() => show(null)}
          >
            <Download />
            {t("download")}
          </DownloadLink>,
        );
    }
  }
  if (single && !item.deleted && (query || item.parent !== openFolder))
    buttons.set(
      "showInFolder",
      <button type="button" onClick={() => showInFolder(item)}>
        <FolderSearch />
        {t("showInFolder")}
      </button>,
    );
  if (!buttons.has("download") && canDownload(ids))
    buttons.set(
      "download",
      <button
        type="button"
        onClick={() => {
          show(null);
          download(ids);
        }}
      >
        <Download />
        {t("download")}
      </button>,
    );
  if (canEdit && item.deleted) {
    buttons.set(
      "restore",
      <button type="button" onClick={() => restore(ids)}>
        <ArchiveRestore />
        {t("restore")}
      </button>,
    );
    if (canRemove(ids))
      buttons.set(
        "delete",
        <button
          type="button"
          className="danger"
          onClick={() => requestRemoval(ids)}
        >
          <Trash2 />
          {t("deletePermanently")}
        </button>,
      );
  } else if (canEdit) {
    buttons.set(
      "copy",
      <button type="button" onClick={() => stage(ids, false)}>
        <Copy />
        {t("copyItem")}
      </button>,
    );
    buttons.set(
      "cut",
      <button type="button" onClick={() => stage(ids, true)}>
        <Scissors />
        {t("cut")}
      </button>,
    );
    if (single && item.folder && clipIds.length && canAdd(item.id))
      buttons.set(
        "paste",
        <button
          type="button"
          onClick={() => {
            paste(item.id);
            show(null);
          }}
        >
          <ClipboardPaste />
          {t("pasteInto")}
        </button>,
      );
    const target = single ? { item } : {};
    buttons.set(
      "favorite",
      <button type="button" onClick={() => star(ids)}>
        <Star />
        {t(starred(ids) ? "removeFavorite" : "favorite")}
      </button>,
    );
    buttons.set(
      "tag",
      <button type="button" onClick={() => show({ type: "tag", ...target })}>
        <Tag />
        {t("editTag")}
      </button>,
    );
    if (features.colors && ids.every((id) => getSelectionItem(id)?.folder))
      buttons.set(
        "color",
        <button
          type="button"
          onClick={() => show({ type: "color", ...target })}
        >
          <Palette />
          {t("editColor")}
        </button>,
      );
    if (single)
      buttons.set(
        "rename",
        <button type="button" onClick={() => show({ type: "rename", item })}>
          <Pencil />
          {t("rename")}
        </button>,
      );
    buttons.set(
      "move",
      <button type="button" onClick={() => show({ type: "move", ...target })}>
        <FolderInput />
        {t("move")}
      </button>,
    );
    if (canRemove(ids))
      buttons.set(
        deletionMode === "permanent" ? "delete" : "trash",
        <button
          type="button"
          className="danger"
          onClick={() => requestRemoval(ids)}
        >
          <Trash2 />
          {t(deletionMode === "permanent" ? "deletePermanently" : "toTrash")}
        </button>,
      );
    else if (!single)
      buttons.set(
        deletionMode === "permanent" ? "delete" : "trash",
        <DeniedDelete ids={ids} />,
      );
  }
  if (
    single &&
    !item.folder &&
    !item.deleted &&
    allowed(item, "versions") &&
    versionHistory?.(item)
  )
    buttons.set(
      "versions",
      <button type="button" onClick={() => show({ type: "versions", item })}>
        <History />
        {t("versions")}
      </button>,
    );
  if (single && !item.deleted && allowed(item, "share") && sharing?.(item))
    buttons.set(
      "sharing",
      <button type="button" onClick={() => show({ type: "sharing", item })}>
        <Users />
        {t("sharing")}
      </button>,
    );
  if (!allowed(item, "preview")) {
    buttons.delete("preview");
    buttons.delete("quick");
  }
  if (!allowed(item, "download")) buttons.delete("download");
  if (!allowed(item, "rename")) buttons.delete("rename");
  if (!canBatch(ids, "delete")) buttons.delete("restore");
  if (!canBatch(ids, "copy")) buttons.delete("copy");
  if (copyDetails && !item.deleted && canBatch(ids, "copy"))
    buttons.set(
      "copyDetails",
      <button type="button" onClick={() => show({ type: "copyDetails", ids })}>
        {t("copyDetails")}
      </button>,
    );
  if (!canBatch(ids, "move")) {
    buttons.delete("move");
    buttons.delete("cut");
  }
  if (!features.favorites) buttons.delete("favorite");
  if (!features.tags) buttons.delete("tag");
  if (!features.trash) buttons.delete("restore");
  const all = useCustomActions(ids, true);
  for (const [id, node] of buttons)
    if (!itemMenu?.hidden?.includes(id)) all.set(id, node);
  const groups = itemMenu?.groups ?? [
    { label: undefined, items: [...all.keys()] },
  ];
  const used = new Set<string>();
  return (
    <>
      {groups.map(({ label, items }, index) => {
        const nodes = items.flatMap((id) => {
          if (used.has(id) || !all.has(id)) return [];
          used.add(id);
          return [<Fragment key={id}>{all.get(id)}</Fragment>];
        });
        return nodes.length ? (
          <Fragment key={index}>
            {label && <strong className="menu-heading">{label}</strong>}
            {nodes}
          </Fragment>
        ) : null;
      })}
    </>
  );
}
