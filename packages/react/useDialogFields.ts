import { useId, useRef, type KeyboardEvent } from "react";
import { isElement } from "./dom";

/** No form has this ID, so Enter in the control cannot submit the host's form. */
export const detached = "h2fb-detached";

export function useDialogFields(onApply: () => void) {
  // A unique, unused form ID detaches these inputs from any surrounding form.
  const formId = useId();
  const ref = useRef<HTMLDivElement>(null);

  function apply() {
    const group = ref.current;
    if (!group) return;
    for (const input of group.querySelectorAll("input")) {
      if (!input.reportValidity()) return;
    }
    onApply();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented ||
      event.key !== "Enter" ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229 ||
      !isElement(event.target) ||
      !event.target.matches("input:not([type=checkbox])")
    )
      return;
    event.preventDefault();
    apply();
  }

  return { formId, fields: { ref, onKeyDown }, apply };
}
