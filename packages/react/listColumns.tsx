import { useState, useRef, type ReactNode, type CSSProperties } from "react";
import type { Entry } from "@h2-internal/core";

export interface FileColumn {
  key: string;
  label?: string;
  width?: number;
  hidden?: boolean;
  pinned?: boolean;
  render?: (entry: Entry) => ReactNode;
  compare?: (a: Entry, b: Entry) => number;
}

const clamp = (width: number) => Math.max(80, Math.min(800, Math.round(width)));

export function useListColumns(
  columns: readonly FileColumn[] | undefined,
  rtl = false,
) {
  const [order, setOrder] = useState<string[]>([]);
  const [widths, setWidths] = useState<Map<string, number>>(new Map());
  const [sort, setSort] = useState<{ key: string; direction: 1 | -1 }>();
  const visible = columns?.filter((col) => !col.hidden) ?? [];
  if (columns && !visible.some((col) => col.key === "name"))
    visible.unshift({ key: "name" });
  const rank = (key: string) =>
    order.includes(key) ? order.indexOf(key) : order.length;
  visible.sort(
    (a, b) =>
      Number(!!b.pinned) - Number(!!a.pinned) || rank(a.key) - rank(b.key),
  );
  let offset = 0;
  const cells = visible.map((col) => {
    const width =
      widths.get(col.key) ??
      clamp(col.width ?? (col.key === "name" ? 260 : 156));
    const style: CSSProperties = col.pinned
      ? {
          position: "sticky",
          insetInlineStart: offset,
          zIndex: 1,
          background: "inherit",
        }
      : {};
    if (col.pinned) offset += width;
    return { ...col, width, style };
  });
  const sorted = cells.find((c) => c.key === sort?.key && c.compare);
  function move(key: string, to: number) {
    const from = cells.findIndex((c) => c.key === key);
    if (from < 0 || !cells[to] || !!cells[from].pinned !== !!cells[to].pinned)
      return;
    const next = cells.map((c) => c.key);
    next.splice(from, 1);
    next.splice(to, 0, key);
    setOrder(next);
  }
  function resize(key: string, width: number) {
    setWidths((prev) => new Map(prev).set(key, clamp(width)));
  }
  return {
    sign: rtl ? -1 : 1,
    cells,
    resize,
    move,
    sort: sorted ? sort : undefined,
    setSort,
    compare:
      sorted?.compare && sort
        ? (a: Entry, b: Entry) => sort.direction * sorted.compare!(a, b)
        : undefined,
    style: {
      gridTemplateColumns: [
        "42px",
        ...cells.map((c) => c.width + "px"),
        "42px",
      ].join(" "),
      minWidth: 84 + cells.reduce((sum, c) => sum + c.width, 0),
    },
  };
}

type Model = ReturnType<typeof useListColumns>;
export function ColumnHeading({
  model,
  index,
  label,
  resizeLabel,
}: {
  model: Model;
  index: number;
  label: string;
  resizeLabel: string;
}) {
  const col = model.cells[index];
  const start = useRef(0);
  const direction =
    model.sort?.key === col.key ? model.sort.direction : undefined;
  return (
    <div
      className="file-heading"
      style={col.style}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("application/x-h2fb-column"))
          e.preventDefault();
      }}
      onDrop={(e) => {
        const key = e.dataTransfer.getData("application/x-h2fb-column");
        if (key) {
          e.preventDefault();
          e.stopPropagation();
          model.move(key, index);
        }
      }}
    >
      <button
        type="button"
        draggable
        onDragStart={(e) =>
          e.dataTransfer.setData("application/x-h2fb-column", col.key)
        }
        aria-label={label}
        aria-pressed={col.compare ? !!direction : undefined}
        onKeyDown={(e) => {
          if (e.altKey && ["ArrowRight", "ArrowLeft"].includes(e.key)) {
            e.preventDefault();
            model.move(
              col.key,
              index + model.sign * (e.key === "ArrowLeft" ? -1 : 1),
            );
          }
        }}
        onClick={() => {
          if (col.compare)
            model.setSort({
              key: col.key,
              direction: direction === 1 ? -1 : 1,
            });
        }}
      >
        <span className="truncate">{label}</span>
        {direction === 1 ? "↑" : direction === -1 ? "↓" : ""}
      </button>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={resizeLabel}
        tabIndex={0}
        className="splitter"
        aria-valuemin={80}
        aria-valuemax={800}
        aria-valuenow={col.width}
        onPointerDown={(e) => {
          start.current = col.width - model.sign * e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            model.resize(col.key, start.current + model.sign * e.clientX);
        }}
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            model.resize(
              col.key,
              col.width + model.sign * (e.key === "ArrowLeft" ? -12 : 12),
            );
          }
        }}
      />
    </div>
  );
}
