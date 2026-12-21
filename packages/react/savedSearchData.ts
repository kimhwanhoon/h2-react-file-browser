import type { FileFilters } from "./filters";

export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  filters?: FileFilters;
}
export interface SavedSearchOptions {
  value?: readonly SavedSearch[];
  defaultValue?: readonly SavedSearch[];
  onChange?: (searches: readonly SavedSearch[]) => void;
}

export const savedSearchLimit = 30;

function object(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function date(value: unknown) {
  return typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value))
    ? value
    : undefined;
}

export function readSavedSearches(data: unknown): SavedSearch[] {
  if (!Array.isArray(data)) return [];
  const result: SavedSearch[] = [];
  const seen = new Set<string>();
  for (const raw of data.slice(0, savedSearchLimit)) {
    const { id, name, query, filters } = object(raw);
    if (
      typeof id !== "string" ||
      !id ||
      seen.has(id) ||
      typeof name !== "string" ||
      !name.trim() ||
      typeof query !== "string"
    )
      continue;
    const source = object(filters);
    const parsed: FileFilters = {};
    const kind = source.fileType;
    if (
      kind === "image" ||
      kind === "pdf" ||
      kind === "code" ||
      kind === "audio" ||
      kind === "video" ||
      kind === "other"
    )
      parsed.fileType = kind;
    for (const key of ["minSize", "maxSize", "tag"] as const) {
      const n = source[key];
      if (typeof n === "number" && Number.isSafeInteger(n) && n >= 0)
        parsed[key] = n;
    }
    parsed.from = date(source.from);
    parsed.to = date(source.to);
    if (Array.isArray(source.custom))
      parsed.custom = source.custom
        .filter((value): value is string => typeof value === "string")
        .slice(0, 100);
    seen.add(id);
    result.push({ id, name: name.trim(), query, filters: parsed });
  }
  return result;
}
