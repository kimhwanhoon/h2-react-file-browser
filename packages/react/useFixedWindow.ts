import { useLayoutEffect, useRef, useState } from "react";
import { fileWindow } from "./windowing";
import { activeElement, isElement } from "./dom";

/** On-screen pixels per layout pixel, while a dialog opens or a host scales. */
const scaleOf = (area: HTMLElement) =>
  area.getBoundingClientRect().height / area.offsetHeight || 1;
/** How far the list is scrolled under the top of its area. */
const offsetOf = (area: HTMLElement, list: HTMLElement) =>
  (area.getBoundingClientRect().top - list.getBoundingClientRect().top) /
    scaleOf(area) +
  area.clientTop;

export function useFixedWindow(
  count: number,
  stride: number,
  scroller: string,
) {
  const ref = useRef<HTMLDivElement>(null);
  const target = useRef<{ index: number; selector: string } | null>(null);
  const [viewport, setViewport] = useState({ offset: 0, height: 600 });
  const windowed = count > 200;
  const range = windowed
    ? fileWindow(count, 1, stride, viewport.offset, viewport.height)
    : { start: 0, end: count, top: 0, bottom: 0 };

  useLayoutEffect(() => {
    const list = ref.current;
    const area = list?.closest<HTMLElement>(scroller);
    if (target.current && target.current.index >= count) target.current = null;
    if (!windowed || !list || !area) return;
    function measure() {
      if (!area || !list || target.current) return;
      const height = area.clientHeight;
      const offset = offsetOf(area, list);
      setViewport((prev) =>
        prev.height === height && prev.offset === offset
          ? prev
          : { height, offset },
      );
    }
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    observer.observe(list);
    area.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      area.removeEventListener("scroll", measure);
    };
  }, [windowed, scroller, count, stride]);

  function element(index: number, selector: string) {
    return ref.current?.querySelector<HTMLElement>(
      '[data-window-index="' + index + '"] ' + selector,
    );
  }

  useLayoutEffect(() => {
    if (!target.current) return;
    const node = element(target.current.index, target.current.selector);
    if (!node) return;
    const area = ref.current?.closest<HTMLElement>(scroller);
    if (area) {
      const row = node
        .closest<HTMLElement>("[data-window-index]")!
        .getBoundingClientRect();
      const scale = scaleOf(area);
      const { top } = area.getBoundingClientRect();
      const below = (row.bottom - top) / scale - area.clientHeight;
      if (row.top < top) area.scrollTop += (row.top - top) / scale;
      else if (below > 0) area.scrollTop += below;
    }
    node.focus({ preventScroll: true });
    target.current = null;
  });

  function focus(index: number, selector: string) {
    if (index < 0 || index >= count) return;
    const list = ref.current;
    const area = list?.closest<HTMLElement>(scroller);
    if (!area || !list) return;
    if (!windowed) {
      element(index, selector)?.focus();
      return;
    }
    const height = area.clientHeight;
    const previous = offsetOf(area, list);
    const row = index * stride;
    const offset =
      row < previous
        ? row
        : row + stride > previous + height
          ? row + stride - height
          : previous;
    const mounted = element(index, selector);
    if (mounted && offset === previous) {
      mounted.focus({ preventScroll: true });
      return;
    }
    target.current = { index, selector };
    const active = activeElement(list);
    if (isElement(active) && list.contains(active)) active.blur();
    if (offset !== previous) area.scrollTop += offset - previous;
    setViewport({ offset, height });
  }

  return {
    ref,
    range,
    windowed,
    focus,
    style: { paddingTop: range.top, paddingBottom: range.bottom },
  };
}
