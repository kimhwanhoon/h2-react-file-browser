import { SurfaceSlot } from "./slots";
import type { ReactNode } from "react";
import {
  CircleAlert,
  Files,
  LoaderCircle,
  RotateCw,
  Search,
  Trash2,
} from "./icons";
import { useDrive } from "./controller";

export type ManagerStatus = "ready" | "loading" | "error";
export type StatusKind = "empty" | "loading" | "error";
export interface StatusContext {
  language: string;
  query: string;
  place: string;
}
export type StatusContent = Partial<
  Record<StatusKind, ReactNode | ((context: StatusContext) => ReactNode)>
>;

export function StatusMessage({ kind }: { kind: StatusKind }) {
  const { t, language, place, query, statusContent } = useDrive();
  const content = statusContent?.[kind];
  const custom =
    typeof content === "function"
      ? content({ language, place, query })
      : content;
  const fallback =
    kind === "empty"
      ? query
        ? "noResults"
        : place === "trash"
          ? "trashEmpty"
          : "empty"
      : kind === "loading"
        ? "loadingFiles"
        : "loadError";
  const Symbol = {
    empty: query ? Search : place === "trash" ? Trash2 : Files,
    loading: LoaderCircle,
    error: CircleAlert,
  }[kind];
  return (
    <div
      className="status-message"
      role={kind === "error" ? "alert" : "status"}
      aria-atomic="true"
    >
      <SurfaceSlot name="status" statusKind={kind}>
        {custom ?? (
          <>
            <Symbol aria-hidden />
            {t(fallback)}
          </>
        )}
      </SurfaceSlot>
    </div>
  );
}

export function LoadingSkeleton() {
  const { layout } = useDrive();
  return (
    <div className="loading-skeleton" data-layout={layout} aria-hidden="true">
      {Array.from({ length: layout === "list" ? 7 : 6 }, (_, index) => (
        <div key={index}>
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

export function StatusView({ status }: { status: "error" | "loading" }) {
  const { onRetry, t, skeleton } = useDrive();
  return (
    <div
      className="empty status-view"
      data-skeleton={(status === "loading" && skeleton) || undefined}
    >
      <StatusMessage kind={status} />
      {status === "loading" && skeleton && <LoadingSkeleton />}
      {status === "error" && onRetry && (
        <button type="button" className="primary" onClick={() => onRetry()}>
          <RotateCw />
          {t("retry")}
        </button>
      )}
    </div>
  );
}
