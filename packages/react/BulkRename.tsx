import { useDialogFields } from "./useDialogFields";
import { FileName } from "./FileName";
import { useState } from "react";
import { planRename, type RenamePattern } from "@h2-internal/core";
import { useDrive } from "./controller";

export function BulkRename() {
  const {
    t,
    known,
    selected,
    selectable,
    allowed,
    canEdit,
    bulkRename,
    applyNames,
  } = useDrive();
  const [pattern, set] = useState<RenamePattern>({ separator: "-" });
  // Number files as they are listed. Entries of other pages follow.
  const chosen = new Set(selected);
  const ordered = selectable
    .map((item) => item.id)
    .filter((id) => chosen.has(id));
  const rows = planRename(
    known,
    [...new Set([...ordered, ...selected])],
    pattern,
  ).map((row) => ({
    ...row,
    reason: allowed(row.item, "rename") ? row.error : ("renameDenied" as const),
  }));
  const changes = new Map(
    rows.filter((r) => r.name !== r.item.name).map((r) => [r.item.id, r.name]),
  );
  const blocked =
    !bulkRename ||
    !canEdit ||
    !changes.size ||
    rows.length !== selected.length ||
    rows.length < 2 ||
    rows.some((r) => r.reason) ||
    (pattern.start !== undefined &&
      (!Number.isSafeInteger(pattern.start + rows.length) ||
        pattern.start < 0));
  const dialog = useDialogFields(() => {
    if (!blocked) applyNames(changes);
  });
  function field(key: "prefix" | "suffix" | "find" | "replace" | "separator") {
    return (
      <label>
        {t(key === "separator" ? "numberSeparator" : key)}
        <input
          form={dialog.formId}
          value={pattern[key] ?? ""}
          onChange={(e) => set({ ...pattern, [key]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <div className="filter-panel dialog-fields" {...dialog.fields}>
      <div>
        {field("prefix")}
        {field("suffix")}
      </div>
      <div>
        {field("find")}
        {field("replace")}
      </div>
      <div>
        <label>
          {t("numberStart")}
          <input
            type="number"
            form={dialog.formId}
            min={0}
            placeholder={t("noNumber")}
            value={pattern.start ?? ""}
            onChange={(e) =>
              set({
                ...pattern,
                start:
                  e.target.value === "" ? undefined : e.target.valueAsNumber,
              })
            }
          />
        </label>
        {pattern.start !== undefined && field("separator")}
        {pattern.start !== undefined && (
          <label>
            {t("numberDigits")}
            <input
              type="number"
              form={dialog.formId}
              min={1}
              max={12}
              value={pattern.digits ?? 1}
              onChange={(e) =>
                set({
                  ...pattern,
                  digits: Number(e.target.value) || undefined,
                })
              }
            />
          </label>
        )}
        <label className="filter-toggle">
          <input
            type="checkbox"
            form={dialog.formId}
            checked={!!pattern.includeExtension}
            onChange={(e) =>
              set({ ...pattern, includeExtension: e.target.checked })
            }
          />
          {t("includeExt")}
        </label>
      </div>
      <ul aria-live="polite" className="advanced-rows">
        {rows.map(({ item, name, reason }) => (
          <li key={item.id}>
            <small>
              <FileName name={item.name} />
            </small>
            <strong>
              <FileName name={name} />
            </strong>
            {reason && <span role="alert">{t(reason)}</span>}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="primary"
        disabled={blocked}
        onClick={dialog.apply}
      >
        {t("applyNames", { count: changes.size })}
      </button>
    </div>
  );
}
