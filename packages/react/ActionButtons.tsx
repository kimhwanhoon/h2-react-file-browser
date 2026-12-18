import { Fragment } from "react";
import {
  Folder,
  Star,
  Trash2,
  Copy,
  Scissors,
  ClipboardPaste,
  Download,
  FolderInput,
  Pencil,
  Tag,
  Eye,
  ArchiveRestore,
} from "lucide-react";
import type { Entry } from "@h2-internal/core";
import { useDrive } from "./controller";
import { actionContext, type ItemMenuAction } from "./extensions";

export function CustomButtons({
  ids,
  menu = false,
}: {
  ids: readonly string[];
  menu?: boolean;
}) {
  const { items, place, language, toolbar, itemMenu, show } = useDrive();
  const actions = (menu ? itemMenu : toolbar)?.actions;
  if (!actions) return null;
  const context = actionContext(items, ids, place, language);
  return (
    <>
      {actions(context).map((action) => (
        <button
          key={action.id}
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
        </button>
      ))}
    </>
  );
}

export function ItemActions({ item, ids }: { item: Entry; ids: string[] }) {
  const {
    t,
    show,
    star,
    stage,
    trash,
    allowed,
    canBatch,
    clipIds,
    paste,
    open,
    restore,
    itemMenu,
    features,
    canEdit,
  } = useDrive();
  const single = ids.length === 1;
  const buttons = new Map<ItemMenuAction, React.ReactNode>();
  if (single) {
    buttons.set(
      "quick",
      <button onClick={() => show({ type: "quick", item })}>
        <Eye />
        {t("quick")}
      </button>,
    );
    if (item.folder) {
      if (!item.deleted)
        buttons.set(
          "open",
          <button onClick={() => open(item)}>
            <Folder />
            {t("openFolder")}
          </button>,
        );
    } else {
      buttons.set(
        "preview",
        <button onClick={() => open(item)}>
          <Eye />
          {t("preview")}
        </button>,
      );
      if (item.url)
        buttons.set(
          "download",
          <a href={item.url} download={item.name} onClick={() => show(null)}>
            <Download />
            {t("download")}
          </a>,
        );
    }
  }
  if (canEdit && item.deleted) {
    buttons.set(
      "restore",
      <button onClick={() => restore(ids)}>
        <ArchiveRestore />
        {t("restore")}
      </button>,
    );
  } else if (canEdit) {
    buttons.set(
      "copy",
      <button onClick={() => stage(ids, false)}>
        <Copy />
        {t("copyItem")}
      </button>,
    );
    buttons.set(
      "cut",
      <button onClick={() => stage(ids, true)}>
        <Scissors />
        {t("cut")}
      </button>,
    );
    if (single && item.folder && clipIds.length)
      buttons.set(
        "paste",
        <button
          onClick={() => {
            paste(item.id);
            show(null);
          }}
        >
          <ClipboardPaste />
          {t("pasteInto")}
        </button>,
      );
    if (single && !item.folder) {
      buttons.set(
        "favorite",
        <button onClick={() => star(item)}>
          <Star />
          {t(item.star ? "removeFavorite" : "favorite")}
        </button>,
      );
      buttons.set(
        "tag",
        <button onClick={() => show({ type: "tag", item })}>
          <Tag />
          {t("editTag")}
        </button>,
      );
    }
    if (single)
      buttons.set(
        "rename",
        <button onClick={() => show({ type: "rename", item })}>
          <Pencil />
          {t("rename")}
        </button>,
      );
    buttons.set(
      "move",
      <button
        onClick={() => show(single ? { type: "move", item } : { type: "move" })}
      >
        <FolderInput />
        {t("move")}
      </button>,
    );
    buttons.set(
      "trash",
      <button className="danger" onClick={() => trash(ids)}>
        <Trash2 />
        {t("toTrash")}
      </button>,
    );
  }
  if (!allowed(item, "preview")) {
    buttons.delete("preview");
    buttons.delete("quick");
  }
  if (!allowed(item, "download")) buttons.delete("download");
  if (!allowed(item, "rename")) buttons.delete("rename");
  if (!canBatch(ids, "delete")) {
    buttons.delete("trash");
    buttons.delete("restore");
  }
  if (!canBatch(ids, "copy")) buttons.delete("copy");
  if (!canBatch(ids, "move")) {
    buttons.delete("move");
    buttons.delete("cut");
  }
  if (!features.favorites) buttons.delete("favorite");
  if (!features.tags) buttons.delete("tag");
  if (!features.trash) {
    buttons.delete("trash");
    buttons.delete("restore");
  }
  return (
    <>
      {canEdit && <CustomButtons ids={ids} menu />}
      {Array.from(buttons, ([key, node]) =>
        itemMenu?.hidden?.includes(key) ? null : (
          <Fragment key={key}>{node}</Fragment>
        ),
      )}
    </>
  );
}
