import type { DirectoryUpload } from "./intake";
import type { Entry } from "@h2-internal/core";

export type ActionDetails =
  | { type: "create"; parentId: string; name: string }
  | { type: "bulkRename"; names: ReadonlyMap<string, string> }
  | { type: "rename"; previousName: string; name: string }
  | { type: "move"; targetId: string }
  | { type: "copy"; targetId: string; copies: ReadonlyMap<string, string> }
  | { type: "trash" | "restore" | "undo" | "redo" }
  | { type: "delete"; readonly requestedIds: readonly string[] }
  | { type: "favorite"; star: boolean }
  | { type: "tag"; tag: number | undefined }
  | { type: "color"; color: string }
  | {
      type: "import";
      parentId: string;
      files: readonly File[];
      uploads?: readonly DirectoryUpload[];
    };

export type FileAction = ActionDetails & {
  readonly ids: readonly string[];
  readonly nextFiles: readonly Entry[];
};

// Operations preserve unchanged object references, even across a partial batch.
// Include removed entries as well, e.g. undoing a copy or import.
export function describeAction(
  before: readonly Entry[],
  nextFiles: readonly Entry[],
  details: ActionDetails,
): FileAction {
  const previous = new Map(before.map((item) => [item.id, item]));
  const ids: string[] = [];
  for (const item of nextFiles) {
    if (previous.get(item.id) !== item) ids.push(item.id);
    previous.delete(item.id);
  }
  return { ...details, ids: [...ids, ...previous.keys()], nextFiles };
}
