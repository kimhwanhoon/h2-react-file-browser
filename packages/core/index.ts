export interface Entry {
  id: string;
  parent: string;
  name: string;
  date: number;
  folder?: boolean;
  color?: string;
  tag?: number;
  star?: boolean;
  deleted?: boolean;
  url?: string;
  size?: number;
  image?: boolean;
  body?: string;
}

export type FileChanges = Partial<
  Pick<Entry, "name" | "date" | "tag" | "star" | "deleted">
>;
export type Sort = "newest" | "name" | "size";

export interface Query {
  place: string;
  query: string;
  language: string;
  sort: Sort;
}

export function visibleEntries(
  items: readonly Entry[],
  { place, query, language, sort }: Query,
) {
  const needle = query.trim().toLocaleLowerCase(language);
  const visible = items.filter((item) => {
    if (Boolean(item.deleted) !== (place === "trash")) return false;
    if (needle) return item.name.toLocaleLowerCase(language).includes(needle);
    if (place === "trash") return true;
    if (place === "stars") return item.star;
    if (place === "recent") return !item.folder;
    if (/^tag\d+$/.test(place)) return item.tag === Number(place.slice(3));
    return item.parent === place;
  });
  if (sort === "name") {
    const collator = new Intl.Collator(language, {
      numeric: true,
      sensitivity: "base",
    });
    return visible.sort((a, b) => collator.compare(a.name, b.name));
  }
  if (sort === "size")
    return visible.sort((a, b) => (b.size ?? 0) - (a.size ?? 0));
  return visible.sort((a, b) => b.date - a.date);
}

export function toggleSelection(selected: readonly string[], id: string) {
  return selected.includes(id)
    ? selected.filter((value) => value !== id)
    : [...selected, id];
}

export function updateEntries(
  items: readonly Entry[],
  ids: readonly string[],
  changes: FileChanges,
) {
  const selected = new Set(ids);
  return items.map((item) =>
    selected.has(item.id) ? { ...item, ...changes } : item,
  );
}

export function nameError(
  items: readonly Entry[],
  name: string,
  parent: string,
  exceptId?: string,
) {
  if (!name.trim() || name.includes("/")) return "invalidName";
  if (
    items.some(
      (x) =>
        !x.deleted &&
        x.parent === parent &&
        x.id !== exceptId &&
        x.name === name,
    )
  )
    return "duplicate";
}

export function usedNames(items: readonly Entry[], parent: string) {
  return new Set(
    items.filter((x) => !x.deleted && x.parent === parent).map((x) => x.name),
  );
}

// Reserve each generated name so a single batch cannot create duplicates.
export function reserveName(name: string, used: Set<string>) {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  let next = name;
  for (let n = 2; used.has(next); n++)
    next = stem + " (" + n + ")" + name.slice(stem.length);
  used.add(next);
  return next;
}

export function moveFiles(
  items: readonly Entry[],
  ids: readonly string[],
  target: string,
) {
  if (
    target !== "root" &&
    !items.some((x) => x.id === target && x.folder && !x.deleted)
  ) {
    throw new RangeError("Unknown destination");
  }
  const used = usedNames(items, target);
  const selected = new Set(ids);
  let count = 0;
  const next = items.map((item) => {
    if (
      !selected.has(item.id) ||
      item.folder ||
      item.deleted ||
      item.parent === target
    )
      return item;
    count++;
    return { ...item, parent: target, name: reserveName(item.name, used) };
  });
  return { items: next, count };
}

export function restoreFiles(items: readonly Entry[], ids: readonly string[]) {
  const selected = new Set(ids);
  const names = new Map<string, Set<string>>();
  for (const item of items) {
    if (item.deleted) continue;
    const used = names.get(item.parent) ?? new Set<string>();
    used.add(item.name);
    names.set(item.parent, used);
  }
  return items.map((item) => {
    if (!item.deleted || !selected.has(item.id)) return item;
    const used = names.get(item.parent) ?? new Set<string>();
    names.set(item.parent, used);
    return { ...item, deleted: false, name: reserveName(item.name, used) };
  });
}
