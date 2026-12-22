import { detached } from "./useDialogFields";
import { useId, useState, useRef, useLayoutEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  ArrowUpRight,
  CornerDownLeft,
} from "./icons";
import type { Entry } from "@h2-internal/core";
import { scrollsSideways, useDrive } from "./controller";
import { Preview } from "./Preview";
import { Icon, Thumb } from "./shared";
import { isElement } from "./dom";

export function QuickLook({ item }: { item: Entry }) {
  const {
    t,
    stamp,
    bytes,
    open,
    selectable: scope,
    folderCount,
    show,
    rtl,
    allowed,
    isDeletePending,
  } = useDrive();
  const selectable = scope.filter(
    (entry) => !isDeletePending(entry) && allowed(entry, "preview"),
  );
  function step(n: number) {
    const index = selectable.findIndex((entry) => entry.id === item.id);
    if (index < 0 || selectable.length < 2) return;
    show({
      type: "quick",
      item: selectable[(index + selectable.length + n) % selectable.length],
    });
  }
  const area = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={area}
      className="quick-body"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (
          e.nativeEvent.isComposing ||
          !isElement(e.target) ||
          e.target.closest(
            "input,textarea,select,video,audio,[contenteditable]",
          )
        )
          return;
        if (scrollsSideways(e.target)) return;
        if (e.key === "ArrowLeft") step(rtl ? 1 : -1);
        if (e.key === "ArrowRight") step(rtl ? -1 : 1);
        if (e.key === " " && e.target === area.current) {
          e.preventDefault();
          show(null);
        }
      }}
    >
      <div className="quick-frame">
        <Icon icon={ChevronLeft} label={t("prev")} onClick={() => step(-1)} />
        <div className="peek" key={item.id}>
          {item.folder ? <Thumb item={item} /> : <Preview item={item} />}
        </div>
        <Icon icon={ChevronRight} label={t("next")} onClick={() => step(1)} />
      </div>
      <div className="quick-foot">
        <small>
          {[
            item.folder ? folderCount(item) : bytes(item.size),
            stamp(item.date),
          ]
            .filter((part) => part !== undefined)
            .map((part) =>
              typeof part === "number" ? t("itemCount", { count: part }) : part,
            )
            .join(" · ")}
        </small>
        {!(item.folder && item.deleted) && (
          <button
            type="button"
            className="primary"
            onClick={() => {
              show(null);
              open(item);
            }}
          >
            {t(item.folder ? "openFolder" : "preview")}
            <ArrowUpRight />
          </button>
        )}
      </div>
    </div>
  );
}

export function Commands({ item }: { item?: Entry }) {
  const {
    t,
    language,
    show,
    mode,
    keys,
    switchMode,
    setLayout,
    go,
    places,
    undo,
    redo,
    canUndo,
    canEdit,
    canRedo,
    search,
    settingsTitle,
    controls,
    allowed,
    canBatch,
    selected,
    stage,
    place,
    pasteTarget,
    addHere,
    clipIds,
    paste,
    setWide,
  } = useDrive();
  const [value, setValue] = useState("");
  const [cursor, setCursor] = useState(0);
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const actions: { label: string; run: () => void; hint?: string }[] = [];
  function add(label: string, run: () => void, hint?: string) {
    actions.push({ label, run, hint });
  }
  if (item && mode !== "preview") {
    if (allowed(item, "preview"))
      add(
        t("quick") + " · " + item.name,
        () => show({ type: "quick", item }),
        keys.hint("quick"),
      );
    add(
      t("contextActions") + " · " + item.name,
      () => show({ type: "actions", item }),
      "⇧ F10",
    );
  }
  if (controls.search)
    add(
      t("search"),
      () => {
        setWide(false);
        requestAnimationFrame(() => search.current?.select());
      },
      keys.hint("search"),
    );
  if (canEdit && mode !== "preview") {
    if (place !== "trash") {
      if (addHere) add(t("newFolder"), () => show({ type: "create" }));
      if (selected.length) {
        if (canBatch(selected, "copy"))
          add(t("copyItem"), () => stage(selected, false));
        if (canBatch(selected, "move"))
          add(t("cut"), () => stage(selected, true));
        if (canBatch(selected, "move"))
          add(t("move"), () => show({ type: "move" }));
      }
      if (pasteTarget && clipIds.length) add(t("paste"), () => paste());
    }
    if (controls.organize)
      add(t(mode === "library" ? "organize" : "back"), () =>
        switchMode(mode === "library" ? "organize" : "library"),
      );
  }
  for (const view of ["grid", "list", "columns"] as const)
    add(t(view), () => {
      switchMode("library");
      setLayout(view);
    });
  for (const [key, name] of Object.entries(places))
    add(name, () => {
      go(key);
      switchMode("library");
    });
  if (canUndo) add(t("undoLast"), undo);
  if (canRedo) add(t("redoLast"), redo);
  if (controls.appearance)
    add(settingsTitle, () => show({ type: "appearance" }));
  add(t("shortcuts"), () => show({ type: "help" }), keys.hint("help"));
  const results = actions.filter((a) =>
    a.label
      .toLocaleLowerCase(language)
      .includes(value.trim().toLocaleLowerCase(language)),
  );
  const active = results[cursor];
  function execute(action: typeof active) {
    if (action) {
      show(null);
      action.run();
    }
  }
  useLayoutEffect(() => {
    list.current?.children[cursor]?.scrollIntoView({ block: "nearest" });
  }, [cursor, value]);
  return (
    <>
      <label className="command-input">
        <Search />
        <input
          autoComplete="off"
          form={detached}
          role="combobox"
          aria-controls={id}
          aria-expanded={true}
          aria-activedescendant={active ? id + cursor : undefined}
          aria-label={t("findCommand")}
          placeholder={t("findCommand")}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (
              e.nativeEvent.isComposing ||
              e.keyCode === 229 ||
              !results.length
            )
              return;
            if (e.key === "Enter") {
              e.preventDefault();
              execute(active);
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setCursor(
                (cursor + results.length + (e.key === "ArrowDown" ? 1 : -1)) %
                  results.length,
              );
            }
          }}
        />
      </label>
      <div
        className="command-list"
        role="listbox"
        aria-label={t("commands")}
        id={id}
        ref={list}
      >
        {results.map((a, i) => (
          <button
            type="button"
            key={a.label}
            id={id + i}
            tabIndex={-1}
            role="option"
            aria-selected={i === cursor}
            onClick={() => execute(a)}
          >
            <span>{a.label}</span>
            {a.hint ? <kbd>{a.hint}</kbd> : i === cursor && <CornerDownLeft />}
          </button>
        ))}
      </div>
      {!results.length && <p role="status">{t("noCommands")}</p>}
    </>
  );
}
