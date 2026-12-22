import { useRef, useState, type PointerEvent } from "react";

import type { Entry } from "@h2-internal/core";
import { isElement } from "./dom";
type Point = { x: number; y: number };
function position(event: PointerEvent<HTMLElement>): Point {
  const area = event.currentTarget;
  const bounds = area.getBoundingClientRect();
  return {
    x: event.clientX - bounds.left + area.scrollLeft,
    y: event.clientY - bounds.top + area.scrollTop,
  };
}
function rectangle(start: Point, end: Point) {
  return {
    left: Math.min(start.x, end.x),
    top: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  };
}

export function useMarquee(
  selected: string[],
  onSelect: (ids: string[]) => void,
  files: readonly Entry[],
  folders: readonly Entry[],
) {
  const origin = useRef<{
    point: Point;
    initial: string[];
    additive: boolean;
  } | null>(null);
  const [box, setBox] = useState<ReturnType<typeof rectangle> | null>(null);
  function finish() {
    origin.current = null;
    setBox(null);
  }
  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (e.button !== 0 || e.pointerType !== "mouse" || !isElement(e.target))
      return;
    if (
      e.target.closest(
        "button, a, input, select, label, [data-entry], .clipboard, .columns, .panes, .heading, .selection",
      )
    )
      return;
    if (
      e.clientX >=
      e.currentTarget.getBoundingClientRect().left + e.currentTarget.clientWidth
    )
      return;
    origin.current = {
      point: position(e),
      initial: selected,
      additive: e.ctrlKey || e.metaKey,
    };
    e.currentTarget
      .closest<HTMLElement>(".h2fb")
      ?.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const start = origin.current;
    if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const area = e.currentTarget;
    const bounds = area.getBoundingClientRect();
    if (e.clientY > bounds.bottom - 16) area.scrollTop += 14;
    if (e.clientY < bounds.top + 16) area.scrollTop -= 14;
    const rect = rectangle(start.point, position(e));
    if (!box && rect.width + rect.height < 5) return;
    setBox(rect);
    const ids = new Set(start.additive ? start.initial : []);
    // A drag can span rows that have already scrolled out of the DOM.
    for (const windowed of area.querySelectorAll<HTMLElement>(".windowed")) {
      const cell = windowed.firstElementChild;
      if (!cell) continue;
      const isFolders = windowed.classList.contains("folders");
      const entries = isFolders ? folders : files;
      const style = getComputedStyle(windowed);
      const cols =
        isFolders || windowed.classList.contains("grid")
          ? style.gridTemplateColumns.split(" ").length
          : 1;
      const boundsOfList = windowed.getBoundingClientRect();
      const { height, width } = cell.getBoundingClientRect();
      const stride = height + (parseFloat(style.rowGap) || 0);
      const left = boundsOfList.left - bounds.left + area.scrollLeft;
      const top = boundsOfList.top - bounds.top + area.scrollTop;
      const startRow = Math.max(0, Math.floor((rect.top - top) / stride));
      const endRow = Math.floor((rect.top + rect.height - top) / stride);
      for (
        let i = startRow * cols;
        i < Math.min(entries.length, (endRow + 1) * cols);
        i++
      ) {
        const x =
          left +
          (style.direction === "rtl" ? cols - 1 - (i % cols) : i % cols) *
            (width + (parseFloat(style.columnGap) || 0));
        if (
          x <= rect.left + rect.width &&
          x + width >= rect.left &&
          top + Math.floor(i / cols) * stride + height >= rect.top
        )
          ids.add(entries[i].id);
      }
    }
    for (const node of area.querySelectorAll<HTMLElement>("[data-entry]")) {
      if (node.closest(".windowed")) continue;
      const item = node.getBoundingClientRect();
      const left = item.left - bounds.left + area.scrollLeft;
      const top = item.top - bounds.top + area.scrollTop;
      if (
        left <= rect.left + rect.width &&
        top <= rect.top + rect.height &&
        left + item.width >= rect.left &&
        top + item.height >= rect.top
      ) {
        const id = node.dataset.entry;
        if (id) ids.add(id);
      }
    }
    onSelect([...ids]);
  }
  function onPointerCancel() {
    if (origin.current) onSelect(origin.current.initial);
    finish();
  }
  function onPointerUp() {
    if (origin.current && !box && !origin.current.additive) onSelect([]);
    finish();
  }
  return {
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture: finish,
    },
    overlay: box && <div aria-hidden className="marquee" style={box} />,
  };
}
