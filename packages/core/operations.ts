import {
  type Entry,
  folderIndex,
  nameKey,
  reserveName,
  usedNames,
} from "./entries.ts";

// A selection can contain both an ancestor and its descendants after a search.
function selectionRoots(items: readonly Entry[], ids: readonly string[]) {
  const wanted = new Set(ids);
  const tree = folderIndex(items);
  return items.filter(
    (item) =>
      !item.deleted &&
      wanted.has(item.id) &&
      !tree.path(item.parent).some((parent) => wanted.has(parent.id)),
  );
}

function subtreeOwners(
  items: readonly Entry[],
  roots: Entry[],
  includeDeleted = false,
) {
  const children = new Map<string, string[]>();
  for (const item of items) {
    if (item.deleted && !includeDeleted) continue;
    const group = children.get(item.parent) ?? [];
    group.push(item.id);
    children.set(item.parent, group);
  }
  const owners = new Map<string, string>();
  for (const root of roots) {
    const queue = [root.id];
    for (const id of queue) {
      if (owners.has(id)) continue;
      owners.set(id, root.id);
      for (const child of children.get(id) ?? []) queue.push(child);
    }
  }
  return owners;
}

export function transferEntries(
  items: readonly Entry[],
  ids: readonly string[],
  target: string,
  copyId?: () => string,
) {
  const copies = new Map<string, string>();
  const tree = folderIndex(items);
  if (target !== "root" && !tree.byId.has(target))
    throw new RangeError("Unknown destination");
  const roots = selectionRoots(items, ids);
  const destinationPath = new Set(tree.path(target).map((item) => item.id));
  if (roots.some((item) => destinationPath.has(item.id)))
    return { items: [...items], count: 0, blocked: true, copies };
  const used = usedNames(items, target);
  const names = new Map<string, string>();
  for (const root of roots) {
    if (copyId || root.parent !== target)
      names.set(root.id, reserveName(root.name, used, root.folder));
  }
  if (!copyId) {
    const next = items.map((item) => {
      const name = names.get(item.id);
      return name === undefined ? item : { ...item, parent: target, name };
    });
    return { items: next, count: names.size, blocked: false, copies };
  }
  const owners = subtreeOwners(items, roots);
  for (const id of owners.keys()) copies.set(id, copyId());
  const next = [...items];
  for (const item of items) {
    const id = copies.get(item.id);
    if (!id) continue;
    const parent = copies.get(item.parent) ?? target;
    next.push({ ...item, id, parent, name: names.get(item.id) ?? item.name });
  }
  return { items: next, count: names.size, blocked: false, copies };
}

// Preserve the file-only entry point for callers that pass mixed IDs.
export function moveFiles(
  items: readonly Entry[],
  ids: readonly string[],
  target: string,
) {
  const files = new Set(
    items.filter((entry) => !entry.folder).map((entry) => entry.id),
  );
  const { items: next, count } = transferEntries(
    items,
    ids.filter((id) => files.has(id)),
    target,
  );
  return { items: next, count };
}

export function trashEntries(items: readonly Entry[], ids: readonly string[]) {
  const owners = subtreeOwners(items, selectionRoots(items, ids));
  return items.map((item) => {
    const trashRoot = owners.get(item.id);
    return trashRoot ? { ...item, deleted: true, trashRoot } : item;
  });
}

/** Remove selected live entries and their descendants, including trashed children. */
export function deleteEntries(items: readonly Entry[], ids: readonly string[]) {
  const remove = subtreeOwners(items, selectionRoots(items, ids), true);
  return items.filter((item) => !remove.has(item.id));
}

/**
 * Trashed entries that go with the chosen ones. Something put in Trash on its
 * own keeps its place there, even if its folder followed later.
 */
function trashedWith(items: readonly Entry[], ids: readonly string[]) {
  const wanted = new Set(ids);
  const children = new Map<string, Entry[]>();
  const queue: Entry[] = [];
  for (const item of items) {
    if (!item.deleted) continue;
    if (wanted.has(item.id) || wanted.has(item.trashRoot ?? ""))
      queue.push(item);
    if (!item.trashRoot || item.trashRoot === item.id) continue;
    const group = children.get(item.parent) ?? [];
    group.push(item);
    children.set(item.parent, group);
  }
  const found = new Set<string>();
  for (const item of queue) {
    if (found.has(item.id)) continue;
    found.add(item.id);
    for (const child of children.get(item.id) ?? []) queue.push(child);
  }
  return found;
}

/** Remove chosen trashed entries for good, with what they were trashed with. */
export function purgeEntries(items: readonly Entry[], ids: readonly string[]) {
  const remove = trashedWith(items, ids);
  return items.filter((item) => !remove.has(item.id));
}

/** Bytes in the chosen entries and their folders. Undefined if a size is unknown. */
export function totalSize(items: readonly Entry[], ids: readonly string[]) {
  const wanted = new Set(ids);
  const roots = items.filter((item) => wanted.has(item.id));
  const owners = roots.some((item) => item.folder)
    ? subtreeOwners(items, roots, true)
    : wanted;
  let total = 0;
  for (const item of items) {
    if (item.folder || !owners.has(item.id)) continue;
    if (item.size === undefined) return;
    total += item.size;
  }
  return total;
}

/**
 * Put one action into the entries a host has now. Unlike taking `nextFiles`
 * whole, this keeps changes that were accepted while the action was saving.
 */
export function applyFileAction(
  files: readonly Entry[],
  action: {
    readonly ids: readonly string[];
    readonly nextFiles: readonly Entry[];
  },
) {
  const changed = new Set(action.ids);
  const next = new Map(
    action.nextFiles
      .filter((item) => changed.has(item.id))
      .map((item) => [item.id, item]),
  );
  const result: Entry[] = [];
  for (const item of files) {
    const update = changed.has(item.id) ? next.get(item.id) : item;
    if (update) result.push(update);
    next.delete(item.id);
  }
  return [...result, ...next.values()];
}

export function restoreFiles(items: readonly Entry[], ids: readonly string[]) {
  const chosen = trashedWith(items, ids);
  const restoring = (item: Entry) => chosen.has(item.id);
  const parents = new Set(
    items
      .filter((item) => item.folder && (!item.deleted || restoring(item)))
      .map((item) => item.id),
  );
  const names = new Map<string, Set<string>>();
  function scope(parent: string) {
    let used = names.get(parent);
    if (!used) {
      used = new Set();
      names.set(parent, used);
    }
    return used;
  }
  for (const item of items)
    if (!item.deleted) scope(item.parent).add(nameKey(item.name));
  return items.map((item) => {
    if (!restoring(item)) return item;
    const parent = parents.has(item.parent) ? item.parent : "root";
    const name = reserveName(item.name, scope(parent), item.folder);
    return { ...item, name, parent, deleted: false, trashRoot: undefined };
  });
}
