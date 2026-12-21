import { useEffect } from "react";
import type { Entry } from "@h2-internal/core";
import { LoadingSkeleton } from "./StatusView";
import { useDrive } from "./controller";

export function FolderFeedback({ folder }: { folder: Entry }) {
  const { lazy, t, counts, skeleton } = useDrive();
  const state = lazy.states.get(folder.id);
  useEffect(() => {
    if (!state) void lazy.request(folder);
  }, [folder.id, state, lazy.request]);
  if (state === "ready" || (state === "empty" && counts.get(folder.id)))
    return null;
  const loading = state !== "error" && state !== "empty";
  return (
    <div className="folder-feedback" role="status">
      {state === "error" ? (
        <>
          {t("loadFailed")}
          <button
            type="button"
            className="outline"
            onClick={() => void lazy.request(folder, true)}
          >
            {t("retry")}
          </button>
        </>
      ) : (
        t(state === "empty" ? "empty" : "loadingFiles")
      )}
      {loading && skeleton && <LoadingSkeleton />}
    </div>
  );
}
