import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Sort } from "@h2-internal/core";
import type { FileFilters } from "./filters";
import { useDrive } from "./controller";

export interface PageRequest {
  reason: "previous" | "next" | "reset";
  page: number;
  cursor?: string;
  folderId: string;
  query: string;
  filters: FileFilters;
  sort: Sort;
  columnSort?: { key: string; direction: 1 | -1 };
}
export interface Pagination {
  mode?: "pages" | "infinite";
  page: number;
  nextCursor?: string;
  hasMore: boolean;
  loading?: boolean;
  error?: string;
  onRequest: (request: PageRequest) => void;
}
export function PageControls({ options }: { options: Pagination }) {
  const { t, number, place, query, ordering, list, filterValue, scrolling } =
    useDrive();
  const { mode, page, nextCursor, hasMore, loading, error } = options;
  const infinite = mode === "infinite";
  const scope = {
    folderId: place,
    query,
    filters: filterValue,
    sort: ordering,
    columnSort: list?.sort,
  };
  const key = JSON.stringify(scope);
  const before = useRef({ key, page, mode });
  const sentinel = useRef<HTMLElement>(null);
  const pending = useRef(false);
  const [requested, setRequested] = useState(false);
  const [retry, setRetry] = useState<PageRequest>();
  function send(request: PageRequest) {
    if (pending.current) return;
    pending.current = true;
    setRequested(true);
    setRetry(request);
    options.onRequest(request);
  }
  function move(step: 1 | -1) {
    if (loading || (step === 1 && !hasMore) || (step === -1 && page <= 1))
      return;
    send({
      ...scope,
      page: page + step,
      reason: step === 1 ? "next" : "previous",
      cursor: step === 1 ? nextCursor : undefined,
    });
  }
  useLayoutEffect(() => {
    const reset = before.current.key !== key || before.current.mode !== mode;
    if (
      scrolling.current &&
      (reset || (!infinite && before.current.page !== page))
    )
      scrolling.current.scrollTop = 0;
    before.current = { key, page, mode };
    pending.current = false;
    setRequested(false);
    if (reset) {
      // Resetting page one may leave every paging prop unchanged.
      const start = { ...scope, page: 1, reason: "reset" } as const;
      setRetry(start);
      options.onRequest(start);
    }
  }, [key, mode, page, nextCursor, loading, error, hasMore]);
  useEffect(() => {
    if (
      !infinite ||
      loading ||
      error ||
      requested ||
      !hasMore ||
      !sentinel.current ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    let active = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (active && entries.some((e) => e.isIntersecting)) move(1);
      },
      { root: scrolling.current, rootMargin: "0px 0px 100px" },
    );
    observer.observe(sentinel.current);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [
    key,
    mode,
    page,
    nextCursor,
    hasMore,
    loading,
    error,
    requested,
    options.onRequest,
  ]);
  const busy = loading || requested;
  return (
    <nav
      className="page-controls"
      ref={sentinel}
      aria-label={t("paging")}
      aria-busy={!!busy}
    >
      {error && !loading ? (
        <>
          <span role="alert">{error}</span>
          <button
            type="button"
            className="outline"
            disabled={busy}
            onClick={() => send(retry ?? { ...scope, page, reason: "reset" })}
          >
            {t("retry")}
          </button>
        </>
      ) : (
        <>
          {!infinite && (
            <button
              type="button"
              className="outline"
              disabled={busy || page <= 1}
              onClick={() => move(-1)}
            >
              {t("prevPage")}
            </button>
          )}
          <span role="status">
            {busy
              ? t("loadingFiles")
              : infinite
                ? hasMore
                  ? ""
                  : t("endFiles")
                : t("pageNumber", { page: number(page) })}
          </span>
          {(!infinite || hasMore) && (
            <button
              type="button"
              className="outline"
              disabled={busy || !hasMore}
              onClick={() => move(1)}
            >
              {t(infinite ? "loadMore" : "nextPage")}
            </button>
          )}
        </>
      )}
    </nav>
  );
}
