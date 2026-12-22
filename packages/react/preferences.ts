import { readSavedSearches, type SavedSearch } from "./savedSearchData";
import { useEffect, useRef, useState } from "react";
import type { Sort } from "@h2-internal/core";
import { readChoice, type ThemeChoice } from "./themeEditor";
import type { Appearance } from "./appearance";
import type { Layout } from "./controller";

export interface Preferences {
  key: string;
  /** Defaults to localStorage, which is only read in the browser. */
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">;
}
const store = (adapter: Preferences) => adapter.storage ?? window.localStorage;
interface Values extends Partial<Appearance> {
  style?: ThemeChoice;
  locale?: string;
  view?: Layout;
  sort?: Sort;
  thumbnail?: number;
  collapsed?: boolean;
  width?: number;
  searches?: readonly SavedSearch[];
}
export function readPreferences(adapter?: Preferences): Values {
  if (!adapter?.key) return {};
  try {
    const data = JSON.parse(store(adapter).getItem(adapter.key) ?? "null");
    if (data?.version !== 1) return {};
    const result: Values = {
      style: readChoice(data.style),
      searches: Array.isArray(data.searches)
        ? readSavedSearches(data.searches)
        : undefined,
    };
    if (["dark", "light", "system"].includes(data.theme))
      result.theme = data.theme;
    if (typeof data.reduceMotion === "boolean")
      result.reduceMotion = data.reduceMotion;
    if (typeof data.collapsed === "boolean") result.collapsed = data.collapsed;
    if (typeof data.locale === "string") result.locale = data.locale;
    if (["list", "grid", "columns"].includes(data.view))
      result.view = data.view;
    if (["name", "size", "newest"].includes(data.sort)) result.sort = data.sort;
    if (
      Number.isFinite(data.thumbnail) &&
      data.thumbnail >= 112 &&
      data.thumbnail <= 340
    )
      result.thumbnail = data.thumbnail;
    if (Number.isFinite(data.width) && data.width >= 176 && data.width <= 380)
      result.width = data.width;
    return result;
  } catch {
    return {};
  }
}
export function useSavePreferences(
  adapter: Preferences | undefined,
  values: Values,
) {
  const snapshot = JSON.stringify({ version: 1, ...values });
  const last = useRef(snapshot);
  const reset = useRef(false);
  // A reset of host-owned values changes nothing here, so render for the effect.
  const [, render] = useState(0);
  useEffect(() => {
    const changed = last.current !== snapshot;
    last.current = snapshot;
    if (reset.current) {
      reset.current = false;
      return;
    }
    if (!adapter?.key || !changed) return;
    try {
      store(adapter).setItem(adapter.key, snapshot);
    } catch {
      /* Storage is optional. */
    }
  });
  return () => {
    if (!adapter?.key) return false;
    reset.current = true;
    render((n) => n + 1);
    try {
      store(adapter).removeItem(adapter.key);
    } catch {
      /* Still restore the in-memory defaults. */
    }
    return true;
  };
}
