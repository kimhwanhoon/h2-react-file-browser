import { useLayoutEffect, useRef, type RefObject } from "react";
import { isElement } from "./dom";

/**
 * Keep one entry of a list in the Tab order, with its checkbox and menu. Arrow
 * keys reach the others. Returns the focus handler for the list.
 */
export function useRoving(list: RefObject<HTMLElement | null>) {
  const active = useRef<string>(undefined);
  function update() {
    const box = list.current;
    if (!box) return;
    const cells = [...box.querySelectorAll<HTMLElement>("[data-entry]")].filter(
      (cell) => cell.querySelector("button:enabled"),
    );
    const area = box.closest("main,.scroll,.branch");
    const stop =
      cells.find((cell) => cell.dataset.entry === active.current) ??
      // Rows above the visible ones can be mounted in a long list.
      cells.find(
        (cell) =>
          !area ||
          cell.getBoundingClientRect().bottom >
            area.getBoundingClientRect().top,
      ) ??
      cells[0];
    for (const cell of box.querySelectorAll<HTMLElement>("[data-entry]"))
      for (const control of cell.querySelectorAll<HTMLElement>(
        "button,input,a[href]",
      )) {
        const next = cell === stop ? 0 : -1;
        if (control.tabIndex !== next && !control.closest(".name-field"))
          control.tabIndex = next;
      }
  }
  useLayoutEffect(update);
  return (e: React.FocusEvent) => {
    const id = isElement(e.target)
      ? e.target.closest<HTMLElement>("[data-entry]")?.dataset.entry
      : undefined;
    if (id === undefined || id === active.current) return;
    active.current = id;
    update();
  };
}
