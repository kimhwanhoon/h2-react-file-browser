import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import type { Entry } from "@h2-internal/core";
import { useDrive } from "./controller";
import { fileWindow, keyboardIndex } from "./windowing";
import { useRoving } from "./useRoving";
import { isElement } from "./dom";

export function FileWindow({
  grid = false,
  folders = false,
  lead,
  children,
}: {
  grid?: boolean;
  folders?: boolean;
  lead?: ReactNode;
  children: (file: Entry, index: number) => ReactNode;
}) {
  const {
    files: fileItems,
    dirs,
    scrolling,
    thumbnail,
    rtl,
    reveal,
  } = useDrive();
  const files = folders ? dirs : fileItems;
  const itemSelector = folders
    ? ".folder-card > button:first-child"
    : ":is(.row-name,.card)";
  const wrap = useRef<HTMLDivElement>(null);
  const virtual = files.length > 200;
  const [size, setSize] = useState({
    columns: 1,
    stride: folders ? 92 : grid ? 450 : 60,
    offset: 0,
    height: 800,
  });
  const { start, end, top, bottom } = virtual
    ? fileWindow(
        files.length,
        size.columns,
        size.stride,
        size.offset,
        size.height,
      )
    : { start: 0, end: files.length, top: 0, bottom: 0 };
  const onFocus = useRoving(wrap);
  const pending = useRef<number | undefined>(undefined);
  const primary = (index: number) =>
    [...(wrap.current?.querySelectorAll<HTMLElement>(itemSelector) ?? [])].find(
      (x) =>
        x.closest<HTMLElement>("[data-index]")?.dataset.index === String(index),
    );
  const columnsOf = (box: HTMLElement) =>
    grid || folders
      ? Math.max(1, getComputedStyle(box).gridTemplateColumns.split(" ").length)
      : 1;
  useLayoutEffect(() => {
    const box = wrap.current;
    const area = box?.closest<HTMLElement>("main,.scroll");
    if (!virtual || !area || !box) return;
    function measure() {
      if (
        !area ||
        !box ||
        !box.firstElementChild ||
        pending.current !== undefined
      )
        return;
      const columns = columnsOf(box);
      const stride =
        box.firstElementChild.getBoundingClientRect().height +
        (parseFloat(getComputedStyle(box).rowGap) || 0);
      if (!stride) return;
      const offset =
        area.getBoundingClientRect().top - box.getBoundingClientRect().top;
      const height = area.clientHeight;
      setSize((old) =>
        old.columns === columns &&
        old.stride === stride &&
        old.offset === offset &&
        old.height === height
          ? old
          : { columns, stride, offset, height },
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    observer.observe(box);
    area.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      area.removeEventListener("scroll", measure);
    };
  }, [scrolling, folders, grid, virtual, thumbnail, files.length]);
  useLayoutEffect(() => {
    if (pending.current === undefined) return;
    const el = primary(pending.current);
    if (el) {
      const area = scrolling.current;
      if (area) {
        const row = el
          .closest<HTMLElement>("[data-index]")!
          .getBoundingClientRect();
        const bounds = area.getBoundingClientRect();
        if (row.top < bounds.top) area.scrollTop += row.top - bounds.top;
        else if (row.bottom > bounds.top + area.clientHeight)
          area.scrollTop += row.bottom - bounds.top - area.clientHeight;
      }
      el.focus({ preventScroll: true });
      pending.current = undefined;
    }
  });
  useEffect(() => {
    const area = scrolling.current;
    const index = reveal.current
      ? files.findIndex((file) => file.id === reveal.current)
      : -1;
    if (index < 0 || !area) return;
    reveal.current = null;
    const row = wrap.current
      ?.querySelector(`[data-index="${index}"]`)
      ?.getBoundingClientRect();
    if (!row) {
      const top = Math.floor(index / size.columns) * size.stride;
      area.scrollTop += top - size.offset - size.height / 2;
      return;
    }
    // Leave room for the sticky header above and the notification below.
    const top = area.getBoundingClientRect().top + 48;
    const bottom = top + area.clientHeight - 128;
    if (row.top < top) area.scrollTop += row.top - top;
    else if (row.bottom > bottom)
      area.scrollTop += Math.min(row.bottom - bottom, row.top - top);
  });
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.nativeEvent.isComposing ||
      !isElement(e.target) ||
      !e.target.matches(itemSelector)
    )
      return;
    const index = Number(
      e.target.closest<HTMLElement>("[data-index]")?.dataset.index,
    );
    const next = keyboardIndex(
      rtl && e.key === "ArrowLeft"
        ? "ArrowRight"
        : rtl && e.key === "ArrowRight"
          ? "ArrowLeft"
          : e.key,
      index,
      files.length,
      virtual ? size.columns : columnsOf(e.currentTarget),
    );
    const area = scrolling.current;
    if (next === undefined || !area) return;
    e.preventDefault();
    if (!virtual) {
      primary(next)?.focus();
      return;
    }
    const y = Math.floor(next / size.columns) * size.stride;
    const margin = grid || folders ? 8 : 45;
    const offset =
      y < size.offset + margin
        ? y - margin
        : y + size.stride > size.offset + size.height - 80
          ? y + size.stride - size.height + 80
          : size.offset;
    pending.current = next;
    if (offset !== size.offset) {
      e.target.blur();
      area.scrollTop += offset - size.offset;
    }
    setSize({ ...size, offset });
  }
  return (
    <div
      ref={wrap}
      role="list"
      className={
        (folders ? "folders" : grid ? "grid" : "file-rows") +
        (virtual ? " windowed" : "")
      }
      onKeyDown={navigate}
      onFocus={onFocus}
      style={{
        paddingTop: top,
        paddingBottom: bottom,
        ...(grid && thumbnail
          ? {
              gridTemplateColumns:
                "repeat(auto-fill,minmax(min(100%, " + thumbnail + "px),1fr))",
            }
          : {}),
      }}
    >
      {lead}
      {files.slice(start, end).map((file, i) => children(file, start + i))}
    </div>
  );
}
