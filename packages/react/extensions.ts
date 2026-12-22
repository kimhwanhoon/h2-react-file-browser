import type { ReactNode } from "react";
import type { Entry } from "@h2-internal/core";
import { attempt } from "./attempt.ts";

export type ToolbarAction = "create" | "rename" | "upload";
export type ItemMenuAction =
  | "sharing"
  | "versions"
  | "quick"
  | "open"
  | "showInFolder"
  | "preview"
  | "download"
  | "restore"
  | "copy"
  | "copyDetails"
  | "cut"
  | "paste"
  | "favorite"
  | "tag"
  | "color"
  | "rename"
  | "move"
  | "trash"
  | "delete";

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
  /** Keep this host action available in a ready, read-only browser. */
  allowInReadOnly?: boolean;
  onSelect: (context: ActionContext) => void;
}
export type PluginActionKey = `plugin:${string}:${string}`;

/** Instance-local contributions to the two action surfaces. */
export interface FileBrowserPlugin {
  id: string;
  toolbar?: (context: ActionContext) => readonly CustomAction[];
  itemMenu?: (context: ActionContext) => readonly CustomAction[];
}

/** @deprecated Use FileBrowserPlugin. */
export type ExperimentalFileBrowserPlugin = FileBrowserPlugin;

const pluginSegment = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;

export function collectBrowserActions(
  context: ActionContext,
  custom: readonly CustomAction[],
  plugins: readonly FileBrowserPlugin[],
  surface: "toolbar" | "itemMenu",
) {
  const result = new Map(
    custom.map((action) => ["custom:" + action.id, action]),
  );
  const registered = new Set<string>();
  for (const plugin of plugins) {
    if (!pluginSegment.test(plugin.id) || registered.has(plugin.id)) continue;
    registered.add(plugin.id);
    for (const action of attempt(() => plugin[surface]?.(context)) ?? []) {
      const key = "plugin:" + plugin.id + ":" + action.id;
      if (pluginSegment.test(action.id) && !result.has(key))
        result.set(key, action);
    }
  }
  return result;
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
  /** Default "pointer": a non-modal popover at the pointer or invoking element. "center" keeps the modal dialog. */
  placement?: "center" | "pointer";
  /** Preferred popover width in CSS pixels. The panel and viewport still limit it. */
  width?: number;
  /** Tallest popover in CSS pixels before it scrolls. The panel and viewport still limit it. */
  maxHeight?: number;
  /** Ordered allowlist. Use "custom:id" or "plugin:pluginId:actionId" for contributions. */
  groups?: readonly {
    label?: string;
    items: readonly (ItemMenuAction | `custom:${string}` | PluginActionKey)[];
  }[];
}
