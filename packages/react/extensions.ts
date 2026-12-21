import type { ReactNode } from "react";
import type { Entry } from "@h2-internal/core";

export type ToolbarAction = "create" | "rename" | "upload";
export type ItemMenuAction =
  | "sharing"
  | "versions"
  | "quick"
  | "open"
  | "preview"
  | "download"
  | "restore"
  | "copy"
  | "copyDetails"
  | "cut"
  | "paste"
  | "favorite"
  | "tag"
  | "rename"
  | "move"
  | "trash";

export interface ActionContext {
  readonly ids: readonly string[];
  readonly entries: readonly Entry[];
  readonly place: string;
  readonly language: string;
}
export interface CustomAction {
  id: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  onSelect: (context: ActionContext) => void;
}
export interface ActionGroup<T extends string> {
  hidden?: readonly T[];
  actions?: (context: ActionContext) => readonly CustomAction[];
}

export function actionContext(
  items: readonly Entry[],
  ids: readonly string[],
  place: string,
  language: string,
): ActionContext {
  const byId = new Map(items.map((item) => [item.id, item]));
  const entries = ids.flatMap((id) => byId.get(id) ?? []);
  return { place, language, entries, ids: entries.map((x) => x.id) };
}
export interface ItemMenuOptions extends ActionGroup<ItemMenuAction> {
  placement?: "center" | "pointer";
  /** Ordered allowlist. Prefix custom action IDs with "custom:". */
  groups?: readonly {
    label?: string;
    items: readonly (ItemMenuAction | `custom:${string}`)[];
  }[];
}
