import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type TouchEvent,
} from "react";

export interface GestureOptions {
  swipe?: boolean;
  longPress?: boolean;
  pinch?: boolean;
}

export function useLongPress(enabled: boolean) {
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const consumed = useRef<HTMLElement | null>(null);

  function cancel() {
    if (pointer.current) clearTimeout(pointer.current.timer);
    pointer.current = null;
  }

  useEffect(() => {
    if (!enabled) cancel();
    return cancel;
  }, [enabled]);

  function start(event: PointerEvent<HTMLElement>) {
    cancel();
    consumed.current = null;
    if (
      !enabled ||
      event.pointerType !== "touch" ||
      !event.isPrimary ||
      !(event.target instanceof Element) ||
      !event.target.closest(".card, .folder-card, .row-name, .branch-name")
    )
      return;
    const target = event.target.closest<HTMLElement>("[data-entry]");
    if (
      !target ||
      target.closest(".h2fb") !== event.currentTarget.closest(".h2fb")
    )
      return;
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

  function contextMenu(event: MouseEvent<HTMLElement>) {
    const hit =
      event.target instanceof Element
        ? event.target.closest("[data-entry]")
        : null;
    cancel();
    if (event.nativeEvent.isTrusted && hit && hit === consumed.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function click(event: MouseEvent<HTMLElement>) {
    const hit =
      event.target instanceof Element
        ? event.target.closest("[data-entry]")
        : null;
    if (hit && hit === consumed.current) {
      event.preventDefault();
      event.stopPropagation();
      consumed.current = null;
    }
  }

  return { start, move, cancel, contextMenu, click };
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
}: {
  id?: string;
  swipe: boolean;
  pinch: boolean;
  rtl: boolean;
  step: (delta: number) => void;
}) {
  const [zoom, setZoom] = useState<{ id?: string; value: number }>();
  const scale = pinch && zoom?.id === id ? (zoom?.value ?? 1) : 1;
  const one = useRef<{ x: number; y: number } | null>(null);
  const two = useRef<{ distance: number; scale: number } | null>(null);
  function magnify(value: number) {
    setZoom({ id, value: Math.max(1, Math.min(3, value)) });
  }
  useEffect(() => {
    setZoom(undefined);
  }, [id, pinch]);

  function onTouchStart(event: TouchEvent<HTMLElement>) {
    if (
      !(event.target instanceof Element) ||
      event.target.closest("button, a, video, audio, object, pre")
    )
      return;
    if (event.touches.length === 2) {
      one.current = null;
      const distance = separation(event.touches);
      if (pinch && event.target instanceof HTMLImageElement && distance > 0)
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

  return {
    scale,
    magnify,
    handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: reset },
  };
}
