import type { Entry } from "./entries.ts";

export interface EditSnapshot {
  /** Optional operation required to replay this step in either direction. */
  feature?: "favorites" | "tags" | "colors" | "trash";
  items: readonly Entry[];
  place: string;
  query: string;
}
export interface EditHistory {
  undo: readonly EditSnapshot[];
  redo: readonly EditSnapshot[];
}
const limit = 50;

export function recordEdit(
  history: EditHistory,
  before: EditSnapshot,
  next: readonly Entry[],
): EditHistory {
  // Commands preserve object identity for skipped entries, including mixed batches.
  if (
    before.items.length === next.length &&
    next.every((item, i) => item === before.items[i])
  )
    return history;
  return { undo: [...history.undo.slice(1 - limit), before], redo: [] };
}

export function stepEdit(
  history: EditHistory,
  current: EditSnapshot,
  direction: keyof EditHistory,
) {
  const stack = history[direction];
  const snapshot = stack.at(-1);
  if (!snapshot) return;
  const opposite = direction === "undo" ? "redo" : "undo";
  return {
    snapshot,
    history: {
      ...history,
      [direction]: stack.slice(0, -1),
      [opposite]: [...history[opposite], current],
    },
  };
}
