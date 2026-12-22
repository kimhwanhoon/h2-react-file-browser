import { useEffect, useLayoutEffect, useRef } from "react";
import { animate } from "motion/mini";
import { FileBrowser } from "./FileBrowser";
import type { FileBrowserProps } from "./controller";
import type { MotionEffectProps } from "./motionEffects";
import { isElement } from "./dom";

type Frame = { box: DOMRect; src: string };
const standardTransition = {
  duration: 0.22,
  ease: [0.2, 0.75, 0.25, 1] as [number, number, number, number],
};

function imageFrame(
  img: HTMLImageElement | null,
  root: HTMLElement,
  contain = false,
): Frame | undefined {
  if (!img?.complete || !img.naturalWidth) return;
  const box = img.getBoundingClientRect();
  const bounds = root.getBoundingClientRect();
  if (
    !box.width ||
    !box.height ||
    box.bottom <= bounds.top ||
    box.top >= bounds.bottom ||
    box.right <= bounds.left ||
    box.left >= bounds.right
  )
    return;
  if (!contain) return { box, src: img.currentSrc || img.src };
  const scale = Math.min(
    box.width / img.naturalWidth,
    box.height / img.naturalHeight,
  );
  const width = img.naturalWidth * scale,
    height = img.naturalHeight * scale;
  return {
    box: new DOMRect(
      box.x + (box.width - width) / 2,
      box.y + (box.height - height) / 2,
      width,
      height,
    ),
    src: img.currentSrc || img.src,
  };
}

function transitionImage(root: HTMLElement, from: Frame, to: Frame) {
  const box = root.getBoundingClientRect();
  const scaleX = box.width / root.offsetWidth || 1;
  const scaleY = box.height / root.offsetHeight || 1;
  const image = root.ownerDocument.createElement("img");
  image.src = from.src;
  image.alt = "";
  image.setAttribute("aria-hidden", "true");
  image.className = "motion-image";
  Object.assign(image.style, {
    left: (from.box.left - box.left) / scaleX + "px",
    top: (from.box.top - box.top) / scaleY + "px",
    width: from.box.width / scaleX + "px",
    height: from.box.height / scaleY + "px",
  });
  root.append(image);
  const player = animate(
    image,
    {
      transform: [
        "none",
        `translate(${(to.box.left - from.box.left) / scaleX}px, ${(to.box.top - from.box.top) / scaleY}px) scale(${to.box.width / from.box.width}, ${to.box.height / from.box.height})`,
      ],
      opacity: [1, 1, 0],
    },
    { ...standardTransition, duration: 0.28 },
  );
  void player.then(
    () => image.remove(),
    () => image.remove(),
  );
  return () => {
    player.cancel();
    image.remove();
  };
}

function MotionEffects(state: MotionEffectProps) {
  const {
    container,
    enabled,
    surface,
    location,
    parent,
    layout,
    activeId,
    rtl,
  } = state;
  const previous = useRef<MotionEffectProps>(state);
  const source = useRef<{ id: string; frame: Frame } | undefined>(undefined);
  const preview = useRef<Frame | undefined>(undefined);

  useEffect(() => {
    const root = container.current;
    if (!root || !enabled) return;
    function remember(event: Event) {
      if (!isElement(event.target) || !root) return;
      const item = event.target.closest<HTMLElement>("main [data-entry]");
      if (!item || item.closest(".h2fb") !== root || !item.dataset.entry)
        return;
      const frame = imageFrame(
        item.querySelector(".cover img, img.thumb"),
        root,
      );
      source.current = frame ? { id: item.dataset.entry, frame } : undefined;
    }
    const events = ["pointerdown", "focusin", "click", "keydown"] as const;
    for (const event of events) root.addEventListener(event, remember, true);
    return () => {
      for (const event of events)
        root.removeEventListener(event, remember, true);
      source.current = undefined;
    };
  }, [container, enabled]);

  useLayoutEffect(() => {
    const root = container.current;
    const before = previous.current;
    previous.current = {
      container,
      enabled,
      surface,
      location,
      parent,
      layout,
      activeId,
      rtl,
    };
    if (!root || !enabled || !before.enabled) {
      preview.current = undefined;
      return;
    }
    const view = root.querySelector<HTMLElement>(
      surface === "preview"
        ? ".stage"
        : surface === "library"
          ? ".library main"
          : ".desk",
    );
    let stop: (() => void) | undefined;
    const viewWindow = root.ownerDocument.defaultView;
    if (!view || !viewWindow) return;
    const rememberPreview = () => {
      preview.current = imageFrame(
        view.querySelector(":scope > img"),
        root,
        true,
      );
    };
    const previousPreview = preview.current;
    if (surface === "preview") rememberPreview();
    else preview.current = undefined;
    const frame = viewWindow.requestAnimationFrame(() => {
      const entering = before.surface !== "preview" && surface === "preview";
      const leaving = before.surface === "preview" && surface === "library";
      const changed =
        before.surface !== surface ||
        before.location !== location ||
        before.layout !== layout;
      if (!changed) return;
      const from =
        entering && source.current?.id === activeId
          ? source.current?.frame
          : previousPreview;
      const destination =
        leaving && before.activeId
          ? root.querySelector<HTMLElement>(
              `main [data-entry="${CSS.escape(before.activeId)}"]`,
            )
          : null;
      const to = entering
        ? imageFrame(view.querySelector(":scope > img"), root, true)
        : imageFrame(
            destination?.querySelector(".cover img, img.thumb") ?? null,
            root,
          );
      if ((entering || leaving) && from && to) {
        stop = transitionImage(root, from, to);
        return;
      }
      const horizontal =
        surface === "library" &&
        before.surface === surface &&
        before.location !== location;
      const backwards =
        location === before.parent ||
        (parent !== before.location && location === "root");
      const x = horizontal ? (backwards === rtl ? 10 : -10) : 0;
      const player = animate(
        view,
        horizontal
          ? {
              opacity: [0.7, 1],
              transform: [`translateX(${x}px)`, "translateX(0px)"],
            }
          : { opacity: [0.74, 1] },
        standardTransition,
      );
      stop = () => player.cancel();
    });
    if (surface === "preview") {
      view.addEventListener("load", rememberPreview, true);
      const observer = new ResizeObserver(rememberPreview);
      observer.observe(view);
      return () => {
        viewWindow.cancelAnimationFrame(frame);
        observer.disconnect();
        view.removeEventListener("load", rememberPreview, true);
        stop?.();
      };
    }
    return () => {
      viewWindow.cancelAnimationFrame(frame);
      stop?.();
    };
  }, [container, enabled, surface, location, parent, layout, activeId, rtl]);

  return null;
}

export function MotionFileBrowser({
  motion = true,
  ...props
}: Omit<FileBrowserProps, "motionEffect"> & { motion?: boolean }) {
  return (
    <FileBrowser {...props} motionEffect={motion ? MotionEffects : undefined} />
  );
}
