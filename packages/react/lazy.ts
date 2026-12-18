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
) {
  const [states, setStates] = useState(new Map<string, State>());
  const requests = useRef(new Map<string, AbortController>());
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
    const invalid = [...states.keys()].filter(
      (id) =>
        !folders.has(id) || !options || !options.canLoad(folders.get(id)!),
    );
    if (invalid.length)
      setStates((prev) => {
        const next = new Map(prev);
        invalid.forEach((id) => next.delete(id));
        return next;
      });
  });
  useLayoutEffect(
    () => () => {
      for (const request of requests.current.values()) request.abort();
      requests.current.clear();
    },
    [],
  );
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
      const children = await options.load(folder, controller.signal);
      const current = latest.current.folders.get(id);
      if (
        controller.signal.aborted ||
        !current ||
        !latest.current.options?.canLoad(current)
      )
        return;
      if (
        children.some((child) => child.parent !== id || child.id === id) ||
        new Set(children.map((c) => c.id)).size !== children.length
      )
        throw Error("Invalid children");
      latest.current.options.onLoaded(current, children);
      update(id, children.length ? "ready" : "empty");
    } catch {
      if (!controller.signal.aborted) update(id, "error");
    } finally {
      if (requests.current.get(id) === controller) requests.current.delete(id);
    }
  }
  return { request, states };
}
