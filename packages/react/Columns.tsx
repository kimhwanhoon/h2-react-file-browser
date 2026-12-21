import { FileName } from "./FileName";
import { StatusMessage } from "./StatusView";
import { useLayoutEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useDrive } from "./controller";
import { More, Select, Thumb } from "./shared";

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
    entryProps,
    activate,
    destination,
    pane,
    setPane,
  } = useDrive();
  const [highlight, setHighlight] = useState<string>();
  const active =
    selectable.find((x) => x.id === highlight) ??
    selectable.find((x) => x.id === selected.at(-1)) ??
    columns.at(-1)?.rows[0];
  const wrap = useRef<HTMLDivElement>(null);
  const follow = useRef(false);
  function enter(id: string) {
    if (id === place && !query) {
      focusLast();
      return;
    }
    follow.current = true;
    go(id, true);
  }
  function focusLast() {
    const last = wrap.current?.children[columns.length - 1];
    last?.querySelector<HTMLElement>(".branch-name, .pane-empty")?.focus();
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
        const up = () =>
          wrap.current?.children[index - 1]
            ?.querySelector<HTMLElement>('[aria-current="location"]')
            ?.focus();
        return (
          <section
            className="pane"
            key={parent}
            aria-label={name}
            style={{ width: (pane[index] ?? 262) + "px" }}
            onKeyDown={(e) => {
              if (
                e.altKey ||
                e.ctrlKey ||
                e.metaKey ||
                e.target === e.currentTarget ||
                !(e.target instanceof Element) ||
                e.target.closest(".splitter")
              )
                return;
              const buttons = Array.from(
                e.currentTarget.querySelectorAll<HTMLButtonElement>(
                  ".branch-name",
                ),
              );
              const row = buttons.findIndex((b) => b === e.target);
              if (e.key === (rtl ? "ArrowRight" : "ArrowLeft") && index > 0) {
                e.preventDefault();
                up();
              }
              if (row < 0) return;
              if (
                e.key === (rtl ? "ArrowLeft" : "ArrowRight") &&
                rows[row].folder &&
                !rows[row].deleted
              ) {
                e.preventDefault();
                enter(rows[row].id);
              }
              if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                buttons[row + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
              }
            }}
          >
            <h4 title={name}>{name}</h4>
            <div className="branch">
              {!rows.length && (
                <div tabIndex={-1} className="pane-empty">
                  <StatusMessage kind="empty" />
                </div>
              )}
              {rows.map((item) => (
                <div
                  key={item.id}
                  className={
                    "branch-row" + (selected.includes(item.id) ? " picked" : "")
                  }
                  onFocus={() => setHighlight(item.id)}
                  onPointerEnter={() => setHighlight(item.id)}
                  {...entryProps(item)}
                  {...(item.folder && !item.deleted
                    ? destination(item.id)
                    : {})}
                >
                  <Select item={item} />
                  <button
                    type="button"
                    className="branch-name"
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
                    {item.folder && <ChevronRight />}
                  </button>
                  <More item={item} />
                </div>
              ))}
            </div>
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
