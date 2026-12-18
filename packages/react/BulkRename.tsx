import { FileName } from "./FileName";
import { useState } from "react";
import { planRename, type RenamePattern } from "@h2-internal/core";
import { useDrive } from "./controller";

export function BulkRename() {
  const { t, items, selected, allowed, canEdit, bulkRename, applyNames } =
    useDrive();
  const [pattern, set] = useState<RenamePattern>({});
  const rows = planRename(items, selected, pattern).map((row) => ({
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
  function field(key: "prefix" | "suffix" | "find" | "replace") {
    return (
      <label>
        {t(key)}
        <input
          value={pattern[key] ?? ""}
          onChange={(e) => set({ ...pattern, [key]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <form
      className="filter-panel"
      onSubmit={(e) => {
        e.preventDefault();
        if (!blocked) applyNames(changes);
      }}
    >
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
        <label className="filter-toggle">
          <input
            type="checkbox"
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
      <button className="primary" disabled={blocked}>
        {t("applyNames", { count: changes.size })}
      </button>
    </form>
  );
}
