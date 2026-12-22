import { useLayoutEffect, useRef, useState } from "react";
import type { Entry } from "@h2-internal/core";

export interface LazyFolders {
  canLoad: (folder: Entry) => boolean;
  load: (folder: Entry, signal: AbortSignal) => Promise<readonly Entry[]>;
  onLoaded: (folder: Entry, children: readonly Entry[]) => void;
}

type State = "pending" | "empty" | "error" | "ready";
export function useLazyFolders(
  options: LazyFolders | undefined,
  folders: Map<string, Entry>,
  items: readonly Entry[],
) {
  const [states, setStates] = useState(new Map<string, State>());
  const requests = useRef(new Map<string, AbortController>());
  const children = useRef(new Map<string, readonly string[]>());
  // Loaded folders that are in Trash, missing or inactive for now.
  const paused = useRef(new Set<string>());
  const latest = useRef({ options, folders });
  function update(id: string, state: State) {
    setStates((prev) => new Map(prev).set(id, state));
  }
  useLayoutEffect(() => {
    latest.current = { options, folders };
    for (const [id, request] of requests.current) {
      const folder = folders.get(id);
      if (!folder || !options?.canLoad(folder)) {
        request.abort();
        requests.current.delete(id);
      }
    }
    const invalid = [...states].flatMap(([id, state]) => {
      const folder = folders.get(id);
      if (!folder || !options?.canLoad(folder)) {
        if (state !== "ready" && state !== "empty") return id;
        paused.current.add(id);
        return [];
      }
      if (!paused.current.delete(id)) return [];
      // The host may have replaced its files and dropped the loaded children.
      const loaded = new Set(children.current.get(id));
      return items.some((item) => item.parent === id || loaded.has(item.id))
        ? []
        : id;
    });
    if (invalid.length)
      setStates((prev) => {
        const next = new Map(prev);
        invalid.forEach((id) => next.delete(id));
        return next;
      });
  });
  useLayoutEffect(() => {
    // Activity keeps the state of a request that hiding the panel aborted.
    setStates((prev) => {
      const idle = [...prev].filter(
        ([id, state]) => state === "pending" && !requests.current.has(id),
      );
      if (!idle.length) return prev;
      const next = new Map(prev);
      for (const [id] of idle) next.delete(id);
      return next;
    });
    return () => {
      for (const request of requests.current.values()) request.abort();
      requests.current.clear();
    };
  }, []);
  async function request(folder: Entry, retry = false) {
    const id = folder.id;
    if (
      !options ||
      !options.canLoad(folder) ||
      requests.current.has(id) ||
      (!retry && states.has(id))
    )
      return;
    const controller = new AbortController();
    requests.current.set(id, controller);
    update(id, "pending");
    try {
      // Strict Mode can dispose a newly mounted panel before the first paint.
      await Promise.resolve();
      if (controller.signal.aborted) return;
      const loaded = await options.load(folder, controller.signal);
      const current = latest.current.folders.get(id);
      if (
        controller.signal.aborted ||
        !current ||
        !latest.current.options?.canLoad(current)
      )
        return;
      if (
        loaded.some((child) => child.parent !== id || child.id === id) ||
        new Set(loaded.map((c) => c.id)).size !== loaded.length
      )
        throw Error("Invalid children");
      latest.current.options.onLoaded(current, loaded);
      children.current.set(
        id,
        loaded.map((child) => child.id),
      );
      update(id, loaded.length ? "ready" : "empty");
    } catch {
      if (!controller.signal.aborted) update(id, "error");
    } finally {
      if (requests.current.get(id) === controller) requests.current.delete(id);
    }
  }
  return { request, states };
}
