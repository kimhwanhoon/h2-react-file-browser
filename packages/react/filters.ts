import { previewKind, type Entry, type PreviewKind } from "@h2-internal/core";

export interface FileFilters {
  fileType?: PreviewKind | "other";
  minSize?: number;
  maxSize?: number;
  from?: string;
  to?: string;
  tag?: number;
  custom?: readonly string[];
}
export interface FilterOptions {
  fileType?: boolean;
  fileSize?: boolean;
  modifiedDate?: boolean;
  tags?: boolean;
  manual?: boolean;
}
export interface CustomFilter {
  id: string;
  label: string;
  predicate: (file: Entry) => boolean;
}
export function activeFilters(
  value: FileFilters,
  options: FilterOptions,
  tags: boolean,
  custom: readonly CustomFilter[],
) {
  const result: FileFilters = {};
  if (options.fileType !== false && value.fileType)
    result.fileType = value.fileType;
  if (options.fileSize !== false) {
    if (value.minSize !== undefined) result.minSize = value.minSize;
    if (value.maxSize !== undefined) result.maxSize = value.maxSize;
  }
  if (options.modifiedDate !== false) {
    if (value.from) result.from = value.from;
    if (value.to) result.to = value.to;
  }
  if (tags && options.tags !== false && value.tag !== undefined)
    result.tag = value.tag;
  const ids = custom
    .filter((f) => value.custom?.includes(f.id))
    .map((f) => f.id);
  if (ids.length) result.custom = ids;
  return result;
}
export function filterEntries(
  entries: readonly Entry[],
  value: FileFilters,
  custom: readonly CustomFilter[],
) {
  if (!Object.keys(value).length) return entries;
  const from = value.from
    ? new Date(value.from + "T00:00:00").getTime()
    : -Infinity;
  const to = value.to
    ? new Date(value.to + "T23:59:59.999").getTime()
    : Infinity;
  const rules = custom.filter((f) => value.custom?.includes(f.id));
  return entries.filter(
    (item) =>
      item.folder ||
      ((!value.fileType || (previewKind(item) ?? "other") === value.fileType) &&
        item.date >= from &&
        item.date <= to &&
        (value.minSize === undefined ||
          (item.size !== undefined && item.size >= value.minSize)) &&
        (value.maxSize === undefined ||
          (item.size !== undefined && item.size <= value.maxSize)) &&
        (value.tag === undefined || item.tag === value.tag) &&
        rules.every((f) => f.predicate(item))),
  );
}
