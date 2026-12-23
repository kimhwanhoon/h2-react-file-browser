import {
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from "react";
import type { Layout } from "./controller";
import { isElement } from "./dom";

export interface MotionEffectProps {
  container: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  surface: "library" | "preview" | "organize";
  location: string;
  parent?: string;
  layout: Layout;
  activeId?: string;
  rtl: boolean;
}

type Frame = { box: DOMRect; src: string; radius: string };
const ease = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const cover = ".cover img, img.thumb";

/** Where a picture is on screen, or nothing when there is none to move. */
function imageFrame(
  img: HTMLImageElement | null | undefined,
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
  const src = img.currentSrc || img.src;
  if (!contain) return { box, src, radius: "12px" };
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
    src,
    radius: "0px",
  };
}

/** Flies a copy between two pictures. The real one takes over at the end. */
function flyImage(
  root: HTMLElement,
  from: Frame,
  to: Frame,
  target: HTMLElement,
) {
  const bounds = root.getBoundingClientRect();
  // A host can scale the panel. Measure on screen, place in its units.
  const scaleX = bounds.width / root.offsetWidth || 1;
  const scaleY = bounds.height / root.offsetHeight || 1;
  const place = ({ box, radius }: Frame) => ({
    borderRadius: radius,
    left: (box.left - bounds.left) / scaleX - root.clientLeft + "px",
    top: (box.top - bounds.top) / scaleY - root.clientTop + "px",
    width: box.width / scaleX + "px",
    height: box.height / scaleY + "px",
  });
  const image = root.ownerDocument.createElement("img");
  image.src = from.src;
  image.alt = "";
  image.setAttribute("aria-hidden", "true");
  image.className = "motion-image";
  Object.assign(image.style, place(to));
  root.append(image);
  // Changing the box, not the scale, lets object-fit uncrop the thumbnail.
  const flight = image.animate([place(from), place(to)], {
    duration: 320,
    easing: ease,
  });
  const fade = image.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 80,
    delay: 240,
    fill: "forwards",
  });
  const reveal = target.animate(
    [{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }],
    320,
  );
  flight.onfinish = () => image.remove();
  return () => {
    for (const animation of [flight, fade, reveal]) animation.cancel();
    image.remove();
  };
}

/**
 * React removes a closed surface at once. This puts it back for a moment, out of
 * the layout and out of reach, while style.css plays its entrance in reverse.
 * Call it before the removal. With `copy`, the node stays and a copy leaves.
 */
export function leave(node: HTMLElement, copy = false) {
  const parent = node.parentElement;
  // Test environments such as jsdom have no Web Animations.
  if (!parent?.getAnimations || !parent.closest('.h2fb[data-motion="normal"]'))
    return;
  const box = node.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const style = getComputedStyle(node);
  // A size a fraction too small would wrap the last button of a bar.
  const width = Math.ceil(parseFloat(style.width)) + "px";
  const height = Math.ceil(parseFloat(style.height)) + "px";
  const scaleX = box.width / node.offsetWidth || 1;
  const scaleY = box.height / node.offsetHeight || 1;
  const modal = node.matches(":modal");
  // The parent can move meanwhile, such as when a list scrolls back to its top.
  const origin = () =>
    modal ? { left: 0, top: 0 } : parent.getBoundingClientRect();
  const start = origin();
  const open = node.hasAttribute("open");
  const ghost = copy ? (node.cloneNode(true) as HTMLElement) : node;
  const inner = ghost.getElementsByTagName("*");
  const scrolled = [node, ...node.querySelectorAll("*")].flatMap((from, i) =>
    from.scrollTop || from.scrollLeft
      ? [{ to: i ? inner[i - 1] : ghost, x: from.scrollLeft, y: from.scrollTop }]
      : [],
  );
  queueMicrotask(() => {
    // Strict Mode runs cleanups without a removal. A removed parent takes all along.
    if (copy ? node.matches(".shown") : node.parentNode) return;
    if (!parent.isConnected) return;
    ghost.inert = true;
    ghost.setAttribute("aria-hidden", "true");
    ghost.dataset.leaving = "";
    ghost.removeAttribute("id");
    for (const entry of ghost.querySelectorAll("[data-entry]"))
      entry.removeAttribute("data-entry");
    // A frame would load again.
    for (const frame of ghost.querySelectorAll("iframe, object, embed"))
      frame.remove();
    Object.assign(ghost.style, {
      position: modal ? "fixed" : "absolute",
      inset: "0 auto auto 0",
      margin: "0",
      maxWidth: "none",
      maxHeight: "none",
      width,
      height,
    });
    parent.append(ghost);
    if (modal && ghost.showPopover) {
      // Back above the page, with its backdrop.
      ghost.popover = "manual";
      ghost.showPopover();
    }
    if (open) ghost.setAttribute("open", "");
    const at = ghost.getBoundingClientRect();
    const now = origin();
    const x = box.left - start.left - (at.left - now.left);
    const y = box.top - start.top - (at.top - now.top);
    ghost.style.left = x / scaleX + "px";
    ghost.style.top = y / scaleY + "px";
    for (const { to, x, y } of scrolled) {
      to.scrollLeft = x;
      to.scrollTop = y;
    }
    const remove = () => ghost.remove();
    Promise.all(ghost.getAnimations().map((a) => a.finished)).then(
      remove,
      remove,
    );
  });
}

/** A ref for surfaces that animate when they close. */
export const exits = (node: HTMLElement | null) =>
  node ? () => leave(node) : undefined;

/** Ends entrance animations, so positions are final and files do not arrive twice. */
function settle(view: HTMLElement) {
  for (const animation of view.getAnimations({ subtree: true }))
    if (
      (animation as CSSAnimation).animationName === "h2fb-rise" ||
      (animation as CSSAnimation).animationName === "h2fb-preview"
    )
      animation.finish();
}

export function MotionEffects(state: MotionEffectProps) {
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
  const source = useRef<
    { id: string; box: DOMRect; frame?: Frame } | undefined
  >(undefined);
  const preview = useRef<Frame | undefined>(undefined);

  useEffect(() => {
    const root = container.current;
    if (!root || !enabled) return;
    function remember(event: Event) {
      if (!isElement(event.target) || !root) return;
      const item = event.target.closest<HTMLElement>("main [data-entry]");
      if (!item || item.closest(".h2fb") !== root || !item.dataset.entry)
        return;
      source.current = {
        id: item.dataset.entry,
        box: item.getBoundingClientRect(),
        frame: imageFrame(item.querySelector<HTMLImageElement>(cover), root),
      };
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
    previous.current = state;
    // Test environments such as jsdom have no Web Animations.
    if (!root?.animate || !enabled || !before.enabled) {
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
    const viewWindow = root.ownerDocument.defaultView;
    if (!view || !viewWindow) return;
    const rememberPreview = () => {
      preview.current = imageFrame(
        view.querySelector<HTMLImageElement>(":scope > img"),
        root,
        true,
      );
    };
    const previousPreview = preview.current;
    if (surface === "preview") rememberPreview();
    else preview.current = undefined;

    const stops: (() => void)[] = [];
    function play(node: Element, frames: Keyframe[], duration = 240) {
      const animation = node.animate(frames, { duration, easing: ease });
      stops.push(() => animation.cancel());
    }
    function enterPreview() {
      const from =
        source.current?.id === activeId ? source.current : undefined;
      const content = view!.querySelector<HTMLElement>(
        ":scope > :not(.icon, .image-loading)",
      );
      if (!content) return;
      const to = imageFrame(content as HTMLImageElement, root!, true);
      if (from?.frame && to) {
        stops.push(flyImage(root!, from.frame, to, content));
        return;
      }
      // Without a picture, the content grows out of the entry.
      const box = content.getBoundingClientRect();
      const transformOrigin = from
        ? `${from.box.x + from.box.width / 2 - box.x}px ${from.box.y + from.box.height / 2 - box.y}px`
        : "center";
      play(content, [
        { opacity: 0, transform: "scale(0.9)", transformOrigin },
        { opacity: 1, transform: "none", transformOrigin },
      ]);
    }
    function leavePreview() {
      const entry = before.activeId
        ? root!.querySelector<HTMLElement>(
            `main [data-entry="${CSS.escape(before.activeId)}"]`,
          )
        : null;
      const target = entry?.querySelector<HTMLImageElement>(cover);
      const to = imageFrame(target, root!);
      const content = root!.querySelector<HTMLElement>(
        ".lightbox[data-leaving] .stage > :not(.icon, .image-loading)",
      );
      if (previousPreview && to && target) {
        if (content) content.style.visibility = "hidden";
        stops.push(flyImage(root!, previousPreview, to, target));
      } else if (content && entry) {
        // Without a picture, the content shrinks back into the entry.
        const box = content.getBoundingClientRect();
        const card = entry.getBoundingClientRect();
        const transformOrigin = `${card.x + card.width / 2 - box.x}px ${card.y + card.height / 2 - box.y}px`;
        play(content, [
          { transform: "none", transformOrigin },
          { transform: "scale(0.9)", transformOrigin },
        ]);
      }
    }
    const frame = viewWindow.requestAnimationFrame(() => {
      if (before.surface !== surface) {
        settle(view);
        if (surface === "preview") enterPreview();
        else if (before.surface === "preview" && surface === "library")
          leavePreview();
        else play(view, [{ opacity: 0.3 }, { opacity: 1 }]);
        return;
      }
      if (surface !== "library") return;
      if (before.location === location && before.layout === layout) return;
      const backwards =
        location === before.parent ||
        (parent !== before.location && location === "root");
      const x = before.location === location ? 0 : backwards === rtl ? 14 : -14;
      // The pane and its heading stay in place. Only what it lists moves.
      for (const part of view.children)
        if (!part.matches(".heading, [data-leaving]"))
          play(part, [
            { opacity: 0.4, transform: `translateX(${x}px)` },
            { opacity: 1, transform: "none" },
          ]);
    });
    let observer: ResizeObserver | undefined;
    if (surface === "preview") {
      view.addEventListener("load", rememberPreview, true);
      observer = new ResizeObserver(rememberPreview);
      observer.observe(view);
    }
    return () => {
      viewWindow.cancelAnimationFrame(frame);
      observer?.disconnect();
      view.removeEventListener("load", rememberPreview, true);
      for (const stop of stops) stop();
    };
  }, [container, enabled, surface, location, parent, layout, activeId, rtl]);

  return null;
}
