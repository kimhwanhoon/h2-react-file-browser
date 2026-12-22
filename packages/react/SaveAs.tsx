import { useState } from "react";
import { type Entry, nameError, nameKey } from "@h2-internal/core";
import { useDrive } from "./controller";
import { useIntent, type IntentResult } from "./useIntent";
import { useDialogFields } from "./useDialogFields";

export interface SaveAsRequest {
  folderId: string;
  name: string;
  replaceId?: string;
}

export interface SaveAsOptions {
  defaultName?: string;
  canUseFolder?: (id: string) => boolean;
  findConflict?: (
    target: Pick<SaveAsRequest, "folderId" | "name">,
  ) => Entry | undefined;
  allowOverwrite?: boolean | ((entry: Entry) => boolean);
  validate?: (request: SaveAsRequest) => string | undefined;
  onSave: (request: SaveAsRequest) => IntentResult;
}

export function SaveAs({
  options,
  close,
}: {
  options: SaveAsOptions;
  close: () => void;
}) {
  const { t, items, folders, place, tree, canEdit, canAdd, allowed } =
    useDrive();
  const permitted = (id: string) =>
    canAdd(id) && options.canUseFolder?.(id) !== false;
  const destinations = [
    "root",
    ...folders.filter((f) => !f.deleted).map((f) => f.id),
  ].filter(permitted);
  const [folderId, choose] = useState(
    destinations.includes(place) ? place : (destinations[0] ?? ""),
  );
  const [text, setName] = useState(options.defaultName ?? "");
  const [permission, setPermission] = useState("");
  const [error, setError] = useState("");
  const { pending, message, submit } = useIntent(t("intentFailed"));
  const name = text.trim();
  const target = { folderId, name };
  const existing = name
    ? (options.findConflict?.(target) ??
      items.find(
        (item) =>
          !item.deleted &&
          item.parent === folderId &&
          nameKey(item.name) === nameKey(name),
      ))
    : undefined;
  const mayReplace =
    existing &&
    !existing.folder &&
    !existing.deleted &&
    allowed(existing, "delete") &&
    (typeof options.allowOverwrite === "function"
      ? options.allowOverwrite(existing)
      : options.allowOverwrite === true);
  const key = existing ? JSON.stringify([folderId, name, existing.id]) : "";
  const replaceId = mayReplace && permission === key ? existing?.id : undefined;

  const fields = useDialogFields(() => {
    if (!canEdit || pending) return;
    if (!destinations.includes(folderId)) return setError(t("unavailableItem"));
    if (nameError([], name, folderId)) return setError(t("invalidName"));
    if (existing && !replaceId) return setError(t("duplicate"));
    const request = replaceId ? { ...target, replaceId } : target;
    const rejected = options.validate?.(request);
    if (rejected) return setError(rejected);
    setError("");
    void submit(() => options.onSave(request), close);
  });

  function change(action: () => void) {
    setError("");
    setPermission("");
    action();
  }
  return (
    <div
      className="advanced-panel dialog-fields"
      {...fields.fields}
      aria-busy={pending}
    >
      <label>
        {t("saveFolder")}
        <select
          value={folderId}
          onChange={(event) => change(() => choose(event.target.value))}
          disabled={pending}
        >
          {!destinations.includes(folderId) && (
            <option value={folderId} disabled>
              {t("unavailableItem")}
            </option>
          )}
          {destinations.map((id) => (
            <option key={id} value={id}>
              {id === "root" ? t("root") : tree.label(id)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("name")}
        <input
          form={fields.formId}
          value={text}
          onChange={(event) => change(() => setName(event.target.value))}
          maxLength={Math.max(120, options.defaultName?.length ?? 0)}
          required
          disabled={pending}
        />
      </label>
      {existing && <p>{t("duplicate")}</p>}
      {mayReplace && (
        <label className="filter-toggle">
          <input
            form={fields.formId}
            type="checkbox"
            checked={permission === key}
            onChange={(event) => {
              setPermission(event.target.checked ? key : "");
              setError("");
            }}
            disabled={pending}
          />
          {t("replaceExisting")}
        </label>
      )}
      {(error || message) && <p role="alert">{error || message}</p>}
      <button
        type="button"
        className="primary"
        onClick={fields.apply}
        disabled={pending || !destinations.length}
      >
        {t("save")}
      </button>
    </div>
  );
}
