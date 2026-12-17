import { useRef, useState, type PointerEvent } from "react";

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
    if (
      e.button !== 0 ||
      e.pointerType !== "mouse" ||
      !(e.target instanceof Element)
    )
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
      .closest<HTMLElement>(".folio")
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
    for (const node of area.querySelectorAll<HTMLElement>("[data-entry]")) {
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
