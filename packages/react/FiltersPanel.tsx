import { useDialogFields } from "./useDialogFields";
import { useState } from "react";
import { ListFilter, X } from "./icons";
import { useDrive } from "./controller";
import type { FileFilters } from "./filters";
import { exits } from "./motionEffects";

function useFilterLabels() {
  const { t, tagLabel, number } = useDrive();
  const types = {
    image: t("filterImages"),
    pdf: "PDF",
    video: t("filterVideo"),
    audio: t("filterAudio"),
    code: t("filterText"),
    other: t("filterOther"),
  };
  return {
    types,
    caption: (v: FileFilters) => ({
      fileType: v.fileType ? types[v.fileType] : "",
      minSize: t("minBytes") + " · " + number(v.minSize ?? 0),
      maxSize: t("maxBytes") + " · " + number(v.maxSize ?? 0),
      from: t("dateFrom") + " · " + v.from,
      to: t("dateTo") + " · " + v.to,
      tag: tagLabel(v.tag) ?? "",
    }),
  };
}
export function FilterBar() {
  const {
    t,
    filters,
    filterValue: value,
    customFilters,
    show,
    applyFilters,
  } = useDrive();
  const { caption } = useFilterLabels();
  if (!filters) return null;
  const titles = caption(value);
  const chip = (key: string, label: string, next: FileFilters) => (
    <button
      type="button"
      key={key}
      ref={exits}
      className="filter-chip"
      aria-label={t("removeFilter", { name: label })}
      onClick={() => applyFilters(next)}
    >
      {label}
      <X />
    </button>
  );
  return (
    <div className="filter-bar">
      <button
        type="button"
        className="outline"
        aria-haspopup="dialog"
        onClick={() => show({ type: "filters" })}
      >
        <ListFilter />
        {t("filters")}
      </button>
      {(Object.keys(titles) as (keyof typeof titles)[]).map(
        (key) =>
          value[key] !== undefined &&
          chip(key, titles[key], { ...value, [key]: undefined }),
      )}
      {customFilters.map(
        (filter) =>
          value.custom?.includes(filter.id) &&
          chip("custom-" + filter.id, filter.label, {
            ...value,
            custom: value.custom.filter((id) => id !== filter.id),
          }),
      )}
      {!!Object.keys(value).length && (
        <button
          type="button"
          className="clear-filters"
          onClick={() => applyFilters({})}
        >
          {t("resetFilters")}
        </button>
      )}
    </div>
  );
}
export function FiltersPanel() {
  const { t, filters, filterValue, customFilters, applyFilters, tags } =
    useDrive();
  const { types } = useFilterLabels();
  const [value, set] = useState(filterValue);
  const dialog = useDialogFields(() => applyFilters(value));
  if (!filters) return null;
  return (
    <div className="filter-panel dialog-fields" {...dialog.fields}>
      {filters.fileType !== false && (
        <label>
          {t("fileType")}
          <select
            value={value.fileType ?? ""}
            onChange={(e) =>
              set({
                ...value,
                fileType: e.target.value as FileFilters["fileType"],
              })
            }
          >
            <option value="">{t("filterAny")}</option>
            {Object.entries(types).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {filters.modifiedDate !== false && (
        <div>
          {(["from", "to"] as const).map((key) => (
            <label key={key}>
              {t(key === "from" ? "dateFrom" : "dateTo")}
              <input
                type="date"
                form={dialog.formId}
                value={value[key] ?? ""}
                min={key === "to" ? value.from : undefined}
                onChange={(e) => set({ ...value, [key]: e.target.value })}
              />
            </label>
          ))}
        </div>
      )}
      {filters.fileSize !== false && (
        <div>
          {(["minSize", "maxSize"] as const).map((key) => (
            <label key={key}>
              {t(key === "minSize" ? "minBytes" : "maxBytes")}
              <input
                type="number"
                form={dialog.formId}
                min={key === "maxSize" ? (value.minSize ?? 0) : 0}
                value={value[key] ?? ""}
                onChange={(e) =>
                  set({
                    ...value,
                    [key]:
                      e.target.value === ""
                        ? undefined
                        : e.target.valueAsNumber,
                  })
                }
              />
            </label>
          ))}
        </div>
      )}
      {filters.tags !== false && !!tags.length && (
        <label>
          {t("tags")}
          <select
            value={value.tag ?? ""}
            onChange={(e) =>
              set({
                ...value,
                tag: e.target.value === "" ? undefined : Number(e.target.value),
              })
            }
          >
            <option value="">{t("filterAny")}</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {customFilters.map((f) => (
        <label className="filter-toggle" key={f.id}>
          <input
            type="checkbox"
            form={dialog.formId}
            checked={value.custom?.includes(f.id) ?? false}
            onChange={(e) =>
              set({
                ...value,
                custom: e.target.checked
                  ? [...(value.custom ?? []), f.id]
                  : value.custom?.filter((id) => id !== f.id),
              })
            }
          />
          {f.label}
        </label>
      ))}
      <div>
        <button
          type="button"
          className="outline"
          onClick={() => applyFilters({})}
        >
          {t("resetFilters")}
        </button>
        <button type="button" className="primary" onClick={dialog.apply}>
          {t("applyFilters")}
        </button>
      </div>
    </div>
  );
}
