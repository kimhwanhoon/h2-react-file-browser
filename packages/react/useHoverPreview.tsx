import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
} from "react";
import { previewKind, tooLarge } from "@h2-internal/core";
import { useDrive } from "./controller";
import { FileName } from "./FileName";

export interface HoverPreviewOptions {
  delay?: number;
  keyboard?: boolean;
}

function entry(target: EventTarget | null) {
  return target instanceof Element
    ? target.closest<HTMLElement>("[data-entry]")
    : null;
}

export function useHoverPreview(options?: boolean | HoverPreviewOptions) {
  const {
    allowed,
    container,
    disabled,
    get,
    isDeletePending,
    layout,
    modal,
    place,
    query,
  } = useDrive();
  const active = !!options && !disabled && !modal;
  const config = typeof options === "object" ? options : undefined;
  const delay = Number.isFinite(config?.delay)
    ? Math.min(1500, Math.max(100, config!.delay!))
    : 420;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const target = useRef<HTMLElement | null>(null);
  const [preview, show] = useState<{
    id: string;
    top: number;
    left: number;
    width: number;
  }>();

  function clearTimer() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    target.current = null;
  }

  function dismiss() {
    clearTimer();
    show(undefined);
  }

  useEffect(() => {
    dismiss();
    return clearTimer;
  }, [active, layout, place, query]);

  function prepare(node: HTMLElement | null) {
    if (!active || node === target.current) return;
    dismiss();
    const id = node?.dataset.entry;
    if (!id || !node) return;
    const candidate = get(id);
    if (
      !candidate?.url ||
      isDeletePending(candidate) ||
      !allowed(candidate, "preview") ||
      previewKind(candidate) !== "image" ||
      tooLarge(candidate, "image")
    )
      return;
    target.current = node;
    timer.current = setTimeout(() => {
      const root = container.current;
      if (!node.isConnected || !root || node.closest(".h2fb") !== root) return;
      const item = node.getBoundingClientRect();
      const bounds = root.getBoundingClientRect();
      const width = Math.min(184, bounds.width - 16);
      if (
        width < 80 ||
        bounds.height < 172 ||
        item.bottom < bounds.top ||
        item.top > bounds.bottom
      )
        return;
      const height = 132;
      const below = item.bottom + height + 12 < bounds.bottom;
      show({
        id,
        width,
        top: Math.max(
          8,
          Math.min(
            bounds.height - height - 8,
            (below ? item.bottom + 8 : item.top - height - 8) - bounds.top,
          ),
        ),
        left: Math.max(
          8,
          Math.min(
            bounds.width - width - 8,
            (item.left + item.right - width) / 2 - bounds.left,
          ),
        ),
      });
    }, delay);
  }

  const handlers = !active
    ? {}
    : {
        onPointerOver(event: PointerEvent<HTMLElement>) {
          if (event.pointerType === "mouse" && event.buttons === 0)
            prepare(entry(event.target));
        },
        onPointerOut(event: PointerEvent<HTMLElement>) {
          if (
            entry(event.target) !== entry(event.relatedTarget) &&
            entry(event.target) === target.current
          )
            dismiss();
        },
        onPointerDownCapture: dismiss,
        onScrollCapture: dismiss,
        onDragStart: dismiss,
        onKeyDown: dismiss,
        onFocus(event: FocusEvent<HTMLElement>) {
          if (
            config?.keyboard !== false &&
            event.target instanceof Element &&
            event.target.matches(":focus-visible")
          )
            prepare(entry(event.target));
        },
        onBlur(event: FocusEvent<HTMLElement>) {
          if (entry(event.target) !== entry(event.relatedTarget)) dismiss();
        },
      };
  const item = preview && get(preview.id);
  return {
    handlers,
    content:
      active &&
      preview &&
      item?.url &&
      !isDeletePending(item) &&
      allowed(item, "preview") &&
      previewKind(item) === "image" &&
      !tooLarge(item, "image") ? (
        <div
          className="hover-preview"
          aria-hidden="true"
          style={{ top: preview.top, left: preview.left, width: preview.width }}
        >
          <img
            key={item.id + item.url}
            alt=""
            src={item.url}
            onError={dismiss}
          />
          <span>
            <FileName name={item.name} />
          </span>
        </div>
      ) : null,
  };
}
