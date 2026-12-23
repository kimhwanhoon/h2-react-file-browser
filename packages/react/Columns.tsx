import { useFixedWindow } from "./useFixedWindow";
import type { Entry } from "@h2-internal/core";
import { FileName } from "./FileName";
import { StatusMessage } from "./StatusView";
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from "react";
import { ChevronRight } from "./icons";
import { useDrive } from "./controller";
import { NameField, NewFolder } from "./NameField";
import { More, Select, Thumb, Where } from "./shared";
import { useRoving } from "./useRoving";
import { isElement } from "./dom";
import { exits } from "./motionEffects";

export function Splitter({
  label,
  value,
  change,
  sidebar = false,
  controls,
}: {
  label: string;
  value: number;
  change: (n: number) => void;
  sidebar?: boolean;
  controls?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const sign = useDrive().rtl ? -1 : 1;
  const start = useRef({ x: 0, width: 0 });
  const [limit, setLimit] = useState(380);
  const min = sidebar ? 176 : 212;
  useLayoutEffect(() => {
    const area = ref.current?.closest(sidebar ? ".library" : ".panes");
    if (!area) return;
    const observer = new ResizeObserver(([entry]) =>
      setLimit(
        Math.max(
          min,
          Math.min(
            380,
            Math.floor(entry.contentRect.width * (sidebar ? 0.38 : 1)) - 10,
          ),
        ),
      ),
    );
    observer.observe(area);
    return () => observer.disconnect();
  }, [sidebar, min]);
  function resize(n: number) {
    change(Math.max(min, Math.min(limit, Math.round(n))));
  }
  const actual = Math.min(limit, value);
  return (
    <div
      ref={ref}
      className={sidebar ? "splitter sidebar-grip" : "splitter"}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-controls={controls}
      aria-valuenow={actual}
      aria-valuemin={min}
      aria-valuemax={limit}
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        start.current = { x: e.clientX, width: actual };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          resize(start.current.width + sign * (e.clientX - start.current.x));
      }}
      onDoubleClick={() => resize(sidebar ? 222 : 262)}
      onKeyDown={(e) => {
        if (e.altKey) return;
        const target = {
          ArrowLeft: actual - sign * 12,
          ArrowRight: actual + sign * 12,
          Home: min,
          End: limit,
        }[e.key];
        if (target !== undefined) {
          e.preventDefault();
          resize(target);
        }
      }}
    />
  );
}

export function Columns() {
  const {
    rtl,
    columns,
    selectable,
    bytes,
    stamp,
    selected,
    t,
    go,
    place,
    query,
    title,
    get,
    pane,
    setPane,
    naming,
    destination,
  } = useDrive();
  const [highlight, setHighlight] = useState<string>();
  const active =
    selectable.find((x) => x.id === highlight) ??
    selectable.find((x) => x.id === selected.at(-1)) ??
    columns.at(-1)?.rows[0];
  const wrap = useRef<HTMLDivElement>(null);
  const follow = useRef(false);
  const branches = useRef(new Map<string, BranchHandle>());
  function enter(id: string) {
    if (id === place && !query) {
      focusLast();
      return;
    }
    follow.current = true;
    go(id, true);
  }
  function focusLast() {
    const last = columns.at(-1);
    if (last) branches.current.get(last.parent)?.focus();
  }
  useLayoutEffect(() => {
    const area = wrap.current;
    if (area) area.scrollLeft = (rtl ? -1 : 1) * area.scrollWidth;
    if (follow.current) {
      follow.current = false;
      focusLast();
    }
  }, [place, query, rtl]);
  return (
    <div className="panes" ref={wrap}>
      {columns.map(({ parent, rows }, index) => {
        const name = query
          ? title
          : (get(parent)?.name ?? (parent === "root" ? t("root") : title));
        const next = columns[index + 1]?.parent;
        const previous = columns[index - 1]?.parent;
        return (
          <section
            ref={exits}
            className="pane"
            key={parent}
            aria-label={name}
            style={{ width: (pane[index] ?? 262) + "px" }}
            {...(!query && (parent === "root" || get(parent))
              ? destination(parent)
              : {})}
          >
            <h4 title={name}>{name}</h4>
            <ColumnBranch
              rows={rows}
              next={next}
              enter={enter}
              up={
                previous
                  ? () => branches.current.get(previous)?.focus(parent)
                  : undefined
              }
              onHighlight={setHighlight}
              creating={naming?.type === "create" && parent === place}
              ref={(branch) => {
                if (branch) branches.current.set(parent, branch);
                else branches.current.delete(parent);
              }}
            />
            <Splitter
              value={pane[index] ?? 262}
              change={(n) =>
                setPane((prev) => {
                  const next = [...prev];
                  next[index] = n;
                  return next;
                })
              }
              label={t("resizePane")}
            />
          </section>
        );
      })}
      <div className="inspect-space">
        {active && (
          <div className="inspect-card">
            <Thumb key={active.id} item={active} />
            <strong>
              <FileName name={active.name} />
            </strong>
            <small>
              {!active.folder && bytes(active.size) + " · "}
              {stamp(active.date)}
            </small>
          </div>
        )}
      </div>
    </div>
  );
}

interface BranchHandle {
  focus: (id?: string) => void;
}

function ColumnBranch({
  rows,
  next,
  enter,
  up,
  onHighlight,
  creating,
  ref,
}: {
  rows: readonly Entry[];
  next?: string;
  enter: (id: string) => void;
  up?: () => void;
  onHighlight: (id: string) => void;
  creating: boolean;
  ref: Ref<BranchHandle>;
}) {
  const {
    rtl,
    selected,
    entryProps,
    activate,
    destination,
    isDeletePending,
    naming,
  } = useDrive();
  const window = useFixedWindow(rows.length, 44, ".branch");
  const { start, end } = window.range;
  const onFocus = useRoving(window.ref);
  const empty = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    focus(id) {
      if (!rows.length) empty.current?.focus();
      else
        window.focus(
          id ? rows.findIndex((item) => item.id === id) : 0,
          ".branch-name",
        );
    },
  }));
  return (
    <div className="branch">
      {creating && <NewFolder branch />}
      {!rows.length && !creating && (
        <div
          ref={empty}
          tabIndex={-1}
          className="pane-empty"
          onKeyDown={(event) => {
            if (up && event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
              event.preventDefault();
              up();
            }
          }}
        >
          <StatusMessage kind="empty" />
        </div>
      )}
      <div
        ref={window.ref}
        className={window.windowed ? "windowed-branch" : undefined}
        style={window.style}
        onFocus={onFocus}
        onKeyDown={(e) => {
          if (
            e.altKey ||
            e.ctrlKey ||
            e.metaKey ||
            !isElement(e.target) ||
            !e.target.matches(".branch-name")
          )
            return;
          const index = Number(
            e.target.closest<HTMLElement>("[data-window-index]")?.dataset
              .windowIndex,
          );
          const item = rows[index];
          if (!item) return;
          if (e.key === (rtl ? "ArrowRight" : "ArrowLeft") && up) {
            e.preventDefault();
            up();
          } else if (
            e.key === (rtl ? "ArrowLeft" : "ArrowRight") &&
            item.folder &&
            !item.deleted
          ) {
            e.preventDefault();
            enter(item.id);
          } else if (["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            const next =
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? rows.length - 1
                  : index + (e.key === "ArrowUp" ? -1 : 1);
            window.focus(next, ".branch-name");
          }
        }}
      >
        {rows.slice(start, end).map((item, index) => (
          <div
            key={item.id}
            data-window-index={start + index}
            className={
              "branch-row" + (selected.includes(item.id) ? " picked" : "")
            }
            onFocus={() => onHighlight(item.id)}
            onPointerEnter={() => onHighlight(item.id)}
            {...entryProps(item)}
            {...(item.folder && !item.deleted ? destination(item.id) : {})}
          >
            <Select item={item} />
            {naming?.item?.id === item.id ? (
              <div className="branch-name">
                <Thumb item={item} />
                <NameField item={item} />
              </div>
            ) : (
              <button
                type="button"
                className="branch-name"
                disabled={isDeletePending(item)}
                aria-current={item.id === next ? "location" : undefined}
                title={item.name}
                onClick={(e) => {
                  if (
                    item.folder &&
                    !item.deleted &&
                    !e.metaKey &&
                    !e.ctrlKey &&
                    !e.shiftKey
                  )
                    enter(item.id);
                  else activate(item, e);
                }}
              >
                <Thumb item={item} />
                <span>
                  <FileName name={item.name} />
                </span>
                <Where item={item} />
                {item.folder && <ChevronRight />}
              </button>
            )}
            <More item={item} />
          </div>
        ))}
      </div>
    </div>
  );
}
