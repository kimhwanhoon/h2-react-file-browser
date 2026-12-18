import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import type { Entry } from "@h2-internal/core";
import { useDrive } from "./controller";
import { fileWindow, keyboardIndex } from "./windowing";

export function FileWindow({
  grid = false,
  children,
}: {
  grid?: boolean;
  children: (file: Entry, index: number) => ReactNode;
}) {
  const { files, scrolling, thumbnail, rtl } = useDrive();
  const wrap = useRef<HTMLDivElement>(null);
  const virtual = files.length > 200;
  const [size, setSize] = useState({
    columns: 1,
    stride: grid ? 450 : 60,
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
  const pending = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const box = wrap.current;
    const area = box?.closest<HTMLElement>("main,.scroll");
    if (!virtual || !area || !box) return;
    function measure() {
      if (!area || !box || !box.firstElementChild) return;
      const style = getComputedStyle(box);
      const columns = grid ? style.gridTemplateColumns.split(" ").length : 1;
      const stride =
        box.firstElementChild.getBoundingClientRect().height +
        (parseFloat(style.rowGap) || 0);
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
  }, [scrolling, grid, virtual, thumbnail, files.length]);
  useLayoutEffect(() => {
    if (pending.current === undefined) return;
    const el = wrap.current?.querySelector<HTMLElement>(
      '[data-index="' + pending.current + '"] :is(.row-name,.card)',
    );
    if (el) {
      el.focus({ preventScroll: true });
      pending.current = undefined;
    }
  });
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    if (
      !virtual ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.nativeEvent.isComposing ||
      !(e.target instanceof Element) ||
      !e.target.matches(".row-name,.card")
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
      size.columns,
    );
    const area = scrolling.current;
    if (next === undefined || !area) return;
    e.preventDefault();
    const y = Math.floor(next / size.columns) * size.stride;
    const margin = grid ? 8 : 45;
    const offset =
      y < size.offset + margin
        ? y - margin
        : y + size.stride > size.offset + size.height - 80
          ? y + size.stride - size.height + 80
          : size.offset;
    pending.current = next;
    area.scrollTop += offset - size.offset;
    setSize({ ...size, offset });
  }
  return (
    <div
      ref={wrap}
      role="list"
      className={(grid ? "grid" : "file-rows") + (virtual ? " windowed" : "")}
      onKeyDown={navigate}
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
      {files.slice(start, end).map((file, i) => children(file, start + i))}
    </div>
  );
}
