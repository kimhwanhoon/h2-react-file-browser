import type { Entry } from "@h2-internal/core";
export type FileProgress = { id: string } & (
  | { status: "active"; percent?: number }
  | { status: "failed"; message?: string }
  | { status: "complete" | "cancelled" }
);
export interface ProgressProps {
  fileProgress?: readonly FileProgress[];
  onRetryFiles?: (ids: readonly string[]) => void;
  onCancelFiles?: (ids: readonly string[]) => void;
}
export function liveProgress(
  items: readonly Entry[],
  updates: readonly FileProgress[],
) {
  const byId = new Map(
    items.filter((x) => !x.deleted && !x.folder).map((x) => [x.id, x]),
  );
  const latest = new Map(updates.map((x) => [x.id, x]));
  return Array.from(latest.values()).flatMap((update) => {
    const item = byId.get(update.id);
    if (!item) return [];
    const percent =
      update.status === "active" &&
      typeof update.percent === "number" &&
      Number.isFinite(update.percent)
        ? Math.max(0, Math.min(100, Math.round(update.percent)))
        : undefined;
    return [{ item, update, percent }];
  });
}
