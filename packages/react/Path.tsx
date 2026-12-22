import { useLayoutEffect, useRef, useState } from "react";
import { trashPlace } from "@h2-internal/core";
import { ChevronRight } from "./icons";
import { useDrive } from "./controller";

/** The folders above the open one. The middle moves to a menu before it wraps. */
export function Path() {
  const {
    t,
    tree,
    folder,
    trashPath,
    query,
    title,
    go,
    show,
    destination,
    menuPoint,
  } = useDrive();
  const start = useRef<HTMLButtonElement>(null);
  const crumbs = query
    ? []
    : folder
      ? [{ id: "root", name: t("root") }, ...tree.path(folder.id).slice(0, -1)]
      : trashPath.length
        ? [
            { id: "trash", name: t("trash") },
            ...trashPath
              .slice(0, -1)
              .map((x) => ({ id: trashPlace(x.id), name: x.name })),
          ]
        : [];
  const [width, setWidth] = useState(0);
  // Every path and width starts complete and is cut as far as it needs to be.
  const key = JSON.stringify([width, title, crumbs.map((x) => x.name)]);
  const [cut, setCut] = useState({ key, level: 0 });
  const level = cut.key === key ? cut.level : 0;
  const hidden = level === 0 ? [] : level === 1 ? crumbs.slice(1, -1) : crumbs;
  const present = crumbs.length > 0;
  useLayoutEffect(() => {
    const row = start.current?.parentElement;
    if (!row) return;
    const observer = new ResizeObserver(() => setWidth(row.clientWidth));
    observer.observe(row);
    return () => observer.disconnect();
  }, [present]);
  useLayoutEffect(() => {
    const row = start.current?.parentElement;
    const heading = row?.querySelector("h1");
    if (!row || !heading || crumbs.length < 2 || level === 2) return;
    const wraps =
      heading.getBoundingClientRect().top >=
      row.firstElementChild!.getBoundingClientRect().bottom;
    if (wraps) setCut({ key, level: crumbs.length > 2 ? level + 1 : 2 });
  });
  const crumb = ({ id, name }: { id: string; name: string }, first = false) => (
    <button
      type="button"
      key={id}
      ref={first ? start : undefined}
      onClick={() => go(id)}
      {...(folder ? destination(id) : {})}
    >
      <bdi>{name}</bdi>
      <ChevronRight />
    </button>
  );
  if (!present) return null;
  return (
    <>
      {level < 2 && crumb(crumbs[0], true)}
      {hidden.length > 0 && (
        <button
          type="button"
          key="hidden"
          ref={level === 2 ? start : undefined}
          title={t("hiddenFolders")}
          aria-label={t("hiddenFolders")}
          aria-haspopup="dialog"
          onClick={(e) =>
            show({
              type: "path",
              places: hidden,
              point: menuPoint(e.currentTarget),
            })
          }
        >
          …
          <ChevronRight />
        </button>
      )}
      {(level === 0
        ? crumbs.slice(1)
        : level === 1
          ? crumbs.slice(-1)
          : []
      ).map((x) => crumb(x))}
    </>
  );
}
