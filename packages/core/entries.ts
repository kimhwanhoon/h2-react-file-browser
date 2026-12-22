export interface Entry<TMetadata = unknown> {
  metadata?: TMetadata;
  id: string;
  parent: string;
  name: string;
  date: number;
  folder?: boolean;
  color?: string;
  tag?: number;
  star?: boolean;
  deleted?: boolean;
  trashRoot?: string;
  url?: string;
  /** Smaller image for cards and thumbnails. Preview and download keep using url. */
  thumbnailUrl?: string;
  /** Address for the built-in download links. Defaults to url. */
  downloadUrl?: string;
  size?: number;
  image?: boolean;
  mime?: string;
  body?: string;
}

export type FileChanges = Partial<
  Pick<Entry, "name" | "date" | "tag" | "star" | "color" | "deleted">
>;
export const sorts = [
  "newest",
  "oldest",
  "name",
  "name-desc",
  "size",
  "smallest",
] as const;
export type Sort = (typeof sorts)[number];

export interface Query {
  place: string;
  query: string;
  language: string;
  sort: Sort;
}

/** The place that lists what a trashed folder holds. */
export const trashPlace = (id: string) => "trash:" + id;
export const inTrash = (place: string) =>
  place === "trash" || place.startsWith("trash:");

/** Compare names by this. macOS often decomposes accents and Hangul. */
export const nameKey = (name: string) => name.normalize("NFC");

export function visibleEntries(
  items: readonly Entry[],
  { place, query, language, sort }: Query,
) {
  const needle = nameKey(query.trim()).toLocaleLowerCase(language);
  const trash = inTrash(place);
  const visible = items.filter((item) => {
    if (Boolean(item.deleted) !== trash) return false;
    const nested = !!item.trashRoot && item.trashRoot !== item.id;
    if (trash && place !== "trash" && !needle)
      return nested && trashPlace(item.parent) === place;
    if (nested) return false;
    if (needle)
      return nameKey(item.name).toLocaleLowerCase(language).includes(needle);
    if (place === "trash") return true;
    if (place === "stars") return item.star;
    if (place === "recent") return !item.folder;
    if (/^tag\d+$/.test(place)) return item.tag === Number(place.slice(3));
    return item.parent === place;
  });
  return visible.sort(sortBy(sort, language));
}

export function sortEntries(
  items: readonly Entry[],
  sort: Sort,
  language: string,
) {
  return [...items].sort(sortBy(sort, language));
}

function nameOrder(language: string) {
  const collator = new Intl.Collator(language, {
    numeric: true,
    sensitivity: "base",
  });
  return (a: Entry, b: Entry) => collator.compare(a.name, b.name);
}
function sortBy(sort: Sort, language: string) {
  if (sort === "name") return nameOrder(language);
  if (sort === "name-desc") {
    const order = nameOrder(language);
    return (a: Entry, b: Entry) => order(b, a);
  }
  if (sort === "size" || sort === "smallest") {
    const sign = sort === "size" ? 1 : -1;
    return (a: Entry, b: Entry) => sign * ((b.size ?? 0) - (a.size ?? 0));
  }
  const sign = sort === "oldest" ? -1 : 1;
  return (a: Entry, b: Entry) => sign * ((b.date || 0) - (a.date || 0));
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
  const keys = Object.keys(changes) as (keyof FileChanges)[];
  return items.map((item) =>
    selected.has(item.id) && keys.some((key) => item[key] !== changes[key])
      ? { ...item, ...changes }
      : item,
  );
}

export function nameError(
  items: readonly Entry[],
  name: string,
  parent: string,
  exceptId?: string,
) {
  // Control characters, slashes and dot names have no safe path on a server.
  if (!name.trim() || /^\.\.?$|[/\\\p{Cc}]/u.test(name.trim()))
    return "invalidName";
  const key = nameKey(name);
  if (
    items.some(
      (x) =>
        !x.deleted &&
        x.parent === parent &&
        x.id !== exceptId &&
        nameKey(x.name) === key,
    )
  )
    return "duplicate";
}

/** Name keys taken in a folder, for reserveName. */
export function usedNames(items: readonly Entry[], parent: string) {
  return new Set(
    items
      .filter((x) => !x.deleted && x.parent === parent)
      .map((x) => nameKey(x.name)),
  );
}

// Reserve each generated name so a single batch cannot create duplicates.
export function reserveName(name: string, used: Set<string>, folder = false) {
  // A folder has no extension, so "v1.2" is numbered at the end.
  const dot = folder ? -1 : name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  let next = name;
  for (let n = 2; used.has(nameKey(next)); n++)
    next = stem + " (" + n + ")" + name.slice(stem.length);
  used.add(nameKey(next));
  return next;
}

// Repair the first broken link on each walk without changing stable IDs.
export function normalizeTree(entries: readonly Entry[]) {
  const folders = new Map(
    entries.filter((item) => item.folder).map((item) => [item.id, item]),
  );
  // Untyped host data can lack a name, which every view reads.
  if (entries.some((item) => typeof item.name !== "string"))
    entries = entries.map((item) =>
      typeof item.name === "string"
        ? item
        : { ...item, name: String(item.name ?? "") },
    );
  const settled = new Set<string>();
  const repair = new Set<string>();
  for (const entry of entries) {
    const path = new Set<string>();
    let current = entry;
    while (!settled.has(current.id) && current.parent !== "root") {
      path.add(current.id);
      const parent = folders.get(current.parent);
      if (
        !parent ||
        path.has(parent.id) ||
        (!current.deleted && parent.deleted)
      ) {
        repair.add(current.id);
        break;
      }
      current = parent;
    }
    for (const id of path) settled.add(id);
  }
  if (!repair.size) return entries;
  const names = usedNames(entries, "root");
  return entries.map((item) =>
    repair.has(item.id)
      ? {
          ...item,
          parent: "root",
          name: reserveName(item.name, names, item.folder),
        }
      : item,
  );
}

/** With a language, folders are in name order. */
export function folderIndex(entries: readonly Entry[], language?: string) {
  const folders = entries.filter((item) => item.folder && !item.deleted);
  if (language) folders.sort(nameOrder(language));
  const byId = new Map(folders.map((item) => [item.id, item]));
  const children = new Map<string, Entry[]>();
  for (const folder of folders) {
    const group = children.get(folder.parent) ?? [];
    group.push(folder);
    children.set(folder.parent, group);
  }
  function path(id: string) {
    const result: Entry[] = [];
    let current = byId.get(id);
    while (current && result.length < folders.length) {
      result.push(current);
      current = byId.get(current.parent);
    }
    return result.reverse();
  }
  return {
    folders,
    byId,
    children,
    path,
    label: (id: string) =>
      path(id)
        .map((f) => f.name)
        .join(" / "),
  };
}

export function rangeSelection(
  ordered: readonly string[],
  anchor: string | undefined,
  target: string,
) {
  const end = ordered.indexOf(target);
  if (end < 0) return [];
  const start = anchor === undefined ? -1 : ordered.indexOf(anchor);
  if (start < 0) return [target];
  return ordered.slice(Math.min(start, end), Math.max(start, end) + 1);
}

// Preserve folder-first order inside each visible branch. Search and smart
// locations have one flat result pane, even when matching nested folders.
export function columnEntries(
  entries: readonly Entry[],
  query: Query,
  path: readonly Entry[],
) {
  const parents =
    query.query.trim() || !path.length
      ? [query.place]
      : ["root", ...path.map((x) => x.id)];
  const groups = new Map(parents.map((parent) => [parent, [] as Entry[]]));
  if (parents.length > 1)
    for (const item of entries) groups.get(item.parent)?.push(item);
  return parents.map((parent) => {
    const rows = visibleEntries(
      parents.length === 1 ? entries : groups.get(parent)!,
      { ...query, place: parent },
    );
    return {
      parent,
      rows: [...rows.filter((x) => x.folder), ...rows.filter((x) => !x.folder)],
    };
  });
}

export function reconcileLocation(
  place: string,
  folderIds: ReadonlyMap<string, Entry>,
) {
  return folderIds.has(place) ||
    ["root", "recent", "stars", "trash"].includes(place) ||
    /^tag\d+$/.test(place)
    ? place
    : "root";
}
export function retainVisible(ids: string[], scope: readonly Entry[]) {
  if (!ids.length) return ids;
  const visible = new Set(scope.map((item) => item.id));
  const next = ids.filter((id) => visible.has(id));
  return next.length === ids.length ? ids : next;
}
