import type { Entry } from "@h2-internal/core";
import { attempt } from "./attempt.ts";

export type FilePermissions = Partial<
  Record<
    | "share"
    | "manageAccess"
    | "versions"
    | "restoreVersion"
    | "preview"
    | "download"
    | "rename"
    | "delete"
    | "move"
    | "copy"
    /** Put things in this folder: create, upload, paste or move. */
    | "add",
    boolean
  >
>;
export type BatchAction = "move" | "copy" | "delete" | "download";
export type PermissionResolver = (entry: Entry) => FilePermissions | undefined;

export function permissionChecks(
  entries: readonly Entry[],
  resolve?: PermissionResolver,
) {
  const index = new Map<string, Entry>();
  const children = new Map<string, string[]>();
  if (resolve)
    for (const item of entries) {
      index.set(item.id, item);
      const group = children.get(item.parent) ?? [];
      group.push(item.id);
      children.set(item.parent, group);
    }
  function allowed(item: Entry, action: keyof FilePermissions) {
    if (!resolve) return true;
    // Without an answer from the host, nothing is allowed.
    const answer = attempt(() => ({ value: resolve(item) }));
    return !!answer && answer.value?.[action] !== false;
  }
  // Copying or deleting a parent must also respect its protected descendants.
  function firstDenied(ids: readonly string[], action: BatchAction) {
    if (!resolve) return;
    const queue = new Set(ids);
    for (const id of queue) {
      const item = index.get(id);
      if (!item || !allowed(item, action)) return id;
      if (item.folder)
        for (const child of children.get(id) ?? []) queue.add(child);
    }
  }
  const canBatch = (ids: readonly string[], action: BatchAction) =>
    firstDenied(ids, action) === undefined;
  function canRestoreSnapshot(snapshot: readonly Entry[]) {
    if (!resolve) return true;
    const before = new Map(snapshot.map((item) => [item.id, item]));
    for (const item of entries) {
      const other = before.get(item.id);
      if (other === item) continue;
      if (!other || other.deleted !== item.deleted) {
        if (!allowed(item, "delete")) return false;
      } else if (other.parent !== item.parent && !canBatch([item.id], "move"))
        return false;
      else if (other.name !== item.name && !allowed(item, "rename"))
        return false;
    }
    return snapshot.every(
      (item) => index.has(item.id) || allowed(item, "copy"),
    );
  }
  return { allowed, canBatch, firstDenied, canRestoreSnapshot };
}
