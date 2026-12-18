import { useLayoutEffect, useRef } from "react";
import { newEntryId } from "./browser";

interface PreviewStep {
  key: string;
  file: string;
  active: boolean;
  closing: boolean;
}

// One same-URL entry for the whole preview session. Keep file IDs in memory.
export function usePreviewHistory(
  enabled: boolean,
  file: string | undefined,
  close: () => void,
  reopen: (id: string) => boolean,
) {
  const step = useRef<PreviewStep | null>(null);
  useLayoutEffect(() => {
    if (!enabled) return;
    function push(id: string) {
      const key = newEntryId();
      try {
        history.pushState({ ...history.state, h2fbPreview: key }, "");
      } catch {
        // Sandboxed documents may only support the in-panel controls.
        return;
      }
      return { key, file: id, active: true, closing: false };
    }
    const previous = step.current;
    const current =
      file !== undefined && !previous?.active ? push(file) : previous;
    if (!current) return;
    step.current = current;
    if (file !== undefined) current.file = file;
    if (
      file === undefined &&
      current.active &&
      !current.closing &&
      history.state?.h2fbPreview === current.key
    ) {
      // Escape or the toolbar already closed the view. Consume only our step.
      current.closing = true;
      history.back();
    }

    const navigate = (event: PopStateEvent) => {
      if (event.state?.h2fbPreview === current.key) {
        if (!current.active) current.active = reopen(current.file);
        return;
      }
      if (!current.active) return;
      current.active = false;
      if (!current.closing) close();
      // A file can be reopened before the asynchronous back traversal finishes.
      else if (file !== undefined) {
        const next = push(file);
        if (next) Object.assign(current, next);
      }
      current.closing = false;
    };
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  });
}
