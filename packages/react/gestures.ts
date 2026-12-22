import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type RefObject,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent,
  type TouchEvent,
} from "react";
import { eventTarget, isElement, isNode } from "./dom";

export interface GestureOptions {
  swipe?: boolean;
  longPress?: boolean;
  pinch?: boolean;
}

// A touch release can generate a click on the menu that opened under the finger.
function guardTouchRelease(panel: HTMLElement) {
  const doc = panel.ownerDocument;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  function clear() {
    clearTimeout(timeout);
    doc.removeEventListener("pointerdown", clear, true);
    doc.removeEventListener("pointerup", release, true);
    doc.removeEventListener("pointercancel", release, true);
    doc.removeEventListener("mousedown", suppress, true);
    doc.removeEventListener("click", suppress, true);
  }
  function release() {
    clearTimeout(timeout);
    timeout = setTimeout(clear, 950);
  }
  function suppress(event: MouseEvent) {
    if (
      event.detail === 0 ||
      !isNode(eventTarget(event)) ||
      !panel.contains(eventTarget(event) as Node)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "click") clear();
  }
  doc.addEventListener("pointerdown", clear, true);
  doc.addEventListener("pointerup", release, true);
  doc.addEventListener("pointercancel", release, true);
  doc.addEventListener("mousedown", suppress, true);
  doc.addEventListener("click", suppress, true);
  return clear;
}

export function useLongPress(enabled: boolean) {
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const consumed = useRef<HTMLElement | null>(null);
  const clearGuard = useRef<(() => void) | null>(null);

  function cancel() {
    if (pointer.current) clearTimeout(pointer.current.timer);
    pointer.current = null;
  }

  useEffect(() => {
    return () => {
      cancel();
      clearGuard.current?.();
    };
  }, [enabled]);

  function start(event: PointerEvent<HTMLElement>) {
    cancel();
    consumed.current = null;
    clearGuard.current?.();
    if (
      !enabled ||
      event.pointerType !== "touch" ||
      !event.isPrimary ||
      !isElement(event.target) ||
      !event.target.closest(".card, .folder-card, .row-name, .branch-name")
    )
      return;
    const target = event.target.closest<HTMLElement>("[data-entry]");
    const panel = event.currentTarget.closest<HTMLElement>(".h2fb");
    if (!target || !panel || target.closest(".h2fb") !== panel) return;
    const { pointerId, clientX, clientY } = event;
    const id = target.dataset.entry;
    pointer.current = {
      id: pointerId,
      x: clientX,
      y: clientY,
      timer: setTimeout(() => {
        pointer.current = null;
        if (!target.isConnected || id !== target.dataset.entry) return;
        consumed.current = target;
        const view = target.ownerDocument.defaultView;
        if (!view) return;
        clearGuard.current = guardTouchRelease(panel);
        target.dispatchEvent(
          new view.MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            clientX,
            clientY,
            button: 2,
          }),
        );
      }, 520),
    };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const current = pointer.current;
    if (
      current?.id === event.pointerId &&
      Math.hypot(event.clientX - current.x, event.clientY - current.y) > 10
    )
      cancel();
  }

  function contextMenu(event: ReactMouseEvent<HTMLElement>) {
    const hit = isElement(event.target)
      ? event.target.closest("[data-entry]")
      : null;
    cancel();
    if (event.nativeEvent.isTrusted && hit && hit === consumed.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  return { start, move, cancel, contextMenu };
}

function separation(touches: TouchEvent<HTMLElement>["touches"]) {
  return Math.hypot(
    touches[0].clientX - touches[1].clientX,
    touches[0].clientY - touches[1].clientY,
  );
}

export function usePreviewGestures({
  id,
  swipe,
  pinch,
  rtl,
  step,
  container,
}: {
  id?: string;
  swipe: boolean;
  pinch: boolean;
  rtl: boolean;
  step: (delta: number) => void;
  container: RefObject<HTMLElement | null>;
}) {
  const [zoom, setZoom] = useState<{
    id?: string;
    value: number;
    x: number;
    y: number;
  }>();
  const active = pinch && zoom?.id === id ? zoom : undefined;
  const scale = active?.value ?? 1;
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const one = useRef<{ x: number; y: number } | null>(null);
  const two = useRef<{ distance: number; scale: number } | null>(null);
  /** Keep the image over the stage, or centered when it is smaller. */
  function fit(value: number, x: number, y: number) {
    const area = stage.current;
    const img = area?.querySelector<HTMLElement>(":scope > img");
    if (!area || !img) return { id, value, x: 0, y: 0 };
    const limit = (pan: number, start: number, size: number, room: number) => {
      const near = start + (size - size * value) / 2;
      const far = near + size * value;
      return size * value <= room
        ? 0
        : Math.max(room - far, Math.min(-near, pan));
    };
    return {
      id,
      value,
      x: limit(x, img.offsetLeft, img.offsetWidth, area.clientWidth),
      y: limit(y, img.offsetTop, img.offsetHeight, area.clientHeight),
    };
  }
  function magnify(next: number) {
    const value = Math.max(1, Math.min(3, next));
    const grow = value / scale;
    setZoom(fit(value, (active?.x ?? 0) * grow, (active?.y ?? 0) * grow));
  }
  function pan(x: number, y: number) {
    setZoom((old) =>
      old && old.value > 1 ? fit(old.value, old.x + x, old.y + y) : old,
    );
  }
  const move = useRef(pan);
  useLayoutEffect(() => {
    move.current = pan;
  });
  const zoomed = scale > 1;
  useEffect(() => {
    const area = stage.current;
    const root = container.current;
    if (!zoomed || !area || !root) return;
    // React listens for wheel events passively, so the page would scroll too.
    function wheel(event: WheelEvent) {
      if (event.ctrlKey) return;
      event.preventDefault();
      const unit = event.deltaMode ? 16 : 1;
      move.current(-event.deltaX * unit, -event.deltaY * unit);
    }
    // The focus is usually on the panel. Its shortcuts skip a prevented key.
    function key(event: KeyboardEvent) {
      const x = { ArrowLeft: 1, ArrowRight: -1 }[event.key] ?? 0;
      const y = { ArrowUp: 1, ArrowDown: -1 }[event.key] ?? 0;
      if (
        (!x && !y) ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (isElement(event.target) &&
          event.target.closest("dialog,input,select,textarea,.strip"))
      )
        return;
      event.preventDefault();
      move.current(x * 60, y * 60);
    }
    area.addEventListener("wheel", wheel, { passive: false });
    root.addEventListener("keydown", key);
    return () => {
      area.removeEventListener("wheel", wheel);
      root.removeEventListener("keydown", key);
    };
  }, [zoomed, container]);
  useEffect(() => {
    setZoom(undefined);
  }, [id, pinch]);

  function onTouchStart(event: TouchEvent<HTMLElement>) {
    if (
      !isElement(event.target) ||
      event.target.closest("button, a, video, audio, object, pre")
    )
      return;
    if (event.touches.length === 2) {
      one.current = null;
      const distance = separation(event.touches);
      if (pinch && event.target.matches("img") && distance > 0)
        two.current = { distance, scale };
    } else if (swipe && scale === 1 && event.touches.length === 1) {
      const touch = event.touches[0];
      one.current = { x: touch.clientX, y: touch.clientY };
    }
  }

  function onTouchMove(event: TouchEvent<HTMLElement>) {
    if (event.touches.length !== 2) return;
    one.current = null;
    const gesture = two.current;
    if (gesture)
      magnify((gesture.scale * separation(event.touches)) / gesture.distance);
  }

  function reset() {
    one.current = null;
    two.current = null;
  }

  function onTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = one.current;
    reset();
    if (!start || event.touches.length || event.changedTouches.length !== 1)
      return;
    const touch = event.changedTouches[0];
    const x = start.x - touch.clientX;
    const y = start.y - touch.clientY;
    if (Math.abs(x) > 60 && Math.abs(x) > Math.abs(y) * 1.4)
      step(Math.sign(x) * (rtl ? -1 : 1));
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    dragged.current = false;
    if (
      !zoomed ||
      event.button !== 0 ||
      !event.isPrimary ||
      !isElement(event.target) ||
      !event.target.matches("img")
    )
      return;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
    event.target.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const from = drag.current;
    if (from?.id !== event.pointerId) return;
    const x = event.clientX - from.x;
    const y = event.clientY - from.y;
    if (!dragged.current && Math.hypot(x, y) < 4) return;
    dragged.current = true;
    drag.current = { ...from, x: event.clientX, y: event.clientY };
    // Two fingers zoom.
    if (!two.current) pan(x, y);
  }
  function endDrag() {
    drag.current = null;
  }

  return {
    scale,
    magnify,
    stage,
    style: {
      "--preview-zoom": scale,
      "--preview-x": (active?.x ?? 0) + "px",
      "--preview-y": (active?.y ?? 0) + "px",
    } as CSSProperties,
    handlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel: reset,
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onDragStart(event: DragEvent<HTMLElement>) {
        if (zoomed) event.preventDefault();
      },
      onClickCapture(event: ReactMouseEvent<HTMLElement>) {
        // The end of a drag is not a click on the image.
        if (dragged.current) event.stopPropagation();
        dragged.current = false;
      },
    },
  };
}
