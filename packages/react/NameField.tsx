import { useId, useLayoutEffect, useRef, useState } from "react";
import { type Entry, reserveName, usedNames } from "@h2-internal/core";
import { useDrive } from "./controller";
import { useDialogFields } from "./useDialogFields";
import { FolderArt } from "./shared";
import { activeElement, isElement } from "./dom";

/** Edits a name where it is shown. Without an item it names a new folder. */
export function NameField({ item }: { item?: Entry }) {
  const { t, items, place, rename, show, notify, refocus, menuOpener } =
    useDrive();
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<Element | null>(null);
  const settled = useRef(false);
  const errorId = useId();
  const [error, setError] = useState("");
  const [initial] = useState(
    () =>
      item?.name ?? reserveName(t("newFolder"), usedNames(items, place), true),
  );
  const { fields, formId } = useDialogFields(() => save(true));
  useLayoutEffect(() => {
    const field = input.current;
    if (!field) return;
    if (activeElement(field) !== field)
      opener.current = menuOpener.current ?? activeElement(field);
    menuOpener.current = null;
    field.focus();
    const dot = item && !item.folder ? initial.lastIndexOf(".") : -1;
    field.setSelectionRange(0, dot > 0 ? dot : initial.length);
  }, []);
  function cancel() {
    settled.current = true;
    show(null);
  }
  function save(keyboard: boolean) {
    if (settled.current || !input.current) return;
    const failure = rename(item, input.current.value.trim(), keyboard);
    if (!failure) settled.current = true;
    else if (keyboard) setError(failure);
    else {
      cancel();
      // The typed name is dropped, so say why.
      if (input.current.value.trim()) notify(failure);
    }
  }
  return (
    <div
      className="name-field"
      {...fields}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          cancel();
          if (item) refocus.current = item.id;
          else if (isElement(opener.current))
            opener.current.focus({ preventScroll: true });
        } else fields.onKeyDown(e);
      }}
      onContextMenu={(e) => e.stopPropagation()}
    >
      <input
        ref={input}
        name="filename"
        form={formId}
        aria-label={t("name")}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        maxLength={Math.max(120, initial.length)}
        required
        dir="auto"
        defaultValue={initial}
        onBlur={(e) => {
          // The field keeps focus when only the window loses it.
          if (activeElement(e.currentTarget) !== e.currentTarget) save(false);
        }}
      />
      {error && (
        <p role="alert" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

export function NewFolder({ branch = false }: { branch?: boolean }) {
  const { nextColor } = useDrive();
  return (
    <div
      role={branch ? undefined : "listitem"}
      className={branch ? "branch-row" : "folder-card"}
    >
      <div className={branch ? "branch-name" : "naming"}>
        <FolderArt item={{ color: nextColor }} />
        <NameField />
      </div>
    </div>
  );
}
