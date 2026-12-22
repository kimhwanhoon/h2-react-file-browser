import { nameError, nameKey, type Entry } from "./entries.ts";

export interface RenamePattern {
  prefix?: string;
  suffix?: string;
  find?: string;
  replace?: string;
  start?: number;
  /** Text between the name and its number. */
  separator?: string;
  /** Pad numbers with zeros to this length, so that names sort in order. */
  digits?: number;
  includeExtension?: boolean;
}

// Check the final sibling set, allowing an item to take a name another item vacates.
export function planRename(
  entries: readonly Entry[],
  ids: readonly string[],
  pattern: RenamePattern,
) {
  const index = new Map(entries.map((item) => [item.id, item]));
  const changes = new Map<string, string>();
  const unnamed = new Set<string>();
  for (const id of ids) {
    const item = index.get(id);
    if (!item || item.deleted || changes.has(id)) continue;
    const dot =
      item.folder || pattern.includeExtension ? -1 : item.name.lastIndexOf(".");
    const stem = dot > 0 ? item.name.slice(0, dot) : item.name;
    const extension = dot > 0 ? item.name.slice(dot) : "";
    const value = pattern.find
      ? stem.split(pattern.find).join(pattern.replace ?? "")
      : stem;
    const sequence =
      pattern.start === undefined
        ? ""
        : (pattern.separator ?? "") +
          String(pattern.start + changes.size).padStart(
            Math.min(pattern.digits ?? 0, 12),
            "0",
          );
    const base =
      (pattern.prefix ?? "") + value + (pattern.suffix ?? "") + sequence;
    // Only the extension is left, which hides the file on many systems.
    if (!base.trim()) unnamed.add(id);
    changes.set(id, base + extension);
  }
  const counts = new Map<string, number>();
  const key = (parent: string, name: string) =>
    JSON.stringify([parent, nameKey(name)]);
  for (const item of entries) {
    if (item.deleted) continue;
    const k = key(item.parent, changes.get(item.id) ?? item.name);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return Array.from(changes, ([id, name]) => {
    const item = index.get(id)!;
    const error: "invalidName" | "duplicate" | undefined =
      (unnamed.has(id) ? "invalidName" : nameError([], name, item.parent)) ??
      ((counts.get(key(item.parent, name)) ?? 0) > 1
        ? ("duplicate" as const)
        : undefined);
    return { item, name, error };
  });
}
