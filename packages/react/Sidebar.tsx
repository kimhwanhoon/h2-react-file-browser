import { useFixedWindow } from "./useFixedWindow";
import type { Entry } from "@h2-internal/core";
import { FolderFeedback } from "./FolderFeedback";
import {
  useState,
  useMemo,
  useId,
  useLayoutEffect,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import {
  Folder,
  Star,
  Clock3,
  Trash2,
  ChevronRight,
  HardDrive,
  Plus,
  Files,
  PanelLeftClose,
  PanelLeftOpen,
  Circle,
  Tag,
  X,
} from "./icons";
import { useDrive } from "./controller";
import { Splitter } from "./Columns";
import { Icon, Dot } from "./shared";
import { activeElement, isElement, isNode } from "./dom";
import { leave } from "./motionEffects";

export type SidebarLink = "allFiles" | "favorites" | "recent" | "trash";
export interface SidebarItem {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: ReactNode;
  onClick: (id: string) => void;
}
export interface SidebarSection {
  id: string;
  label: string;
  items: readonly SidebarItem[];
}
export interface SidebarOptions extends Partial<
  Record<SidebarLink | "folders" | "tags", boolean>
> {
  width?: number;
  resizable?: boolean;
  onWidthChange?: (width: number) => void;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  collapsibleSections?: boolean;
  order?: readonly SidebarLink[];
  sections?: readonly ("navigation" | "folders" | "tags" | SidebarSection)[];
  activeId?: string;
  onNavigate?: (id: string) => void;
  top?: ReactNode;
  bottom?: ReactNode;
  storage?: { used: number; total?: number };
}
const links = {
  allFiles: ["root", Files],
  recent: ["recent", Clock3],
  favorites: ["stars", Star],
  trash: ["trash", Trash2],
} as const;
type FolderRow = { item: Entry; depth: number; feedback?: boolean };

function FolderTree() {
  const {
    lazyFolders,
    lazy,
    tree,
    place,
    go,
    t,
    destination,
    features,
    side,
    sideCollapsed,
    isDeletePending,
  } = useDrive();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const ancestors = tree.path(place).filter((folder) => folder.id !== place);
    setExpanded((old) =>
      ancestors.every((folder) => old.has(folder.id))
        ? old
        : new Set([...old, ...ancestors.map((folder) => folder.id)]),
    );
  }, [place, tree]);
  const rows = useMemo(() => {
    const result: FolderRow[] = [];
    const stack: FolderRow[] = (tree.children.get("root") ?? [])
      .map((item) => ({ item, depth: 0 }))
      .reverse();
    while (stack.length) {
      const row = stack.pop()!;
      result.push(row);
      if (sideCollapsed || !expanded.has(row.item.id)) continue;
      const children = tree.children.get(row.item.id) ?? [];
      for (let i = children.length - 1; i >= 0; i--)
        stack.push({ item: children[i], depth: row.depth + 1 });
      const state = lazy.states.get(row.item.id);
      if (
        lazyFolders?.canLoad(row.item) &&
        state !== "ready" &&
        !(state === "empty" && children.length)
      )
        result.push({ item: row.item, depth: row.depth + 1, feedback: true });
    }
    return result;
  }, [tree, expanded, sideCollapsed, lazy.states, lazyFolders]);
  const window = useFixedWindow(rows.length, 44, ".side-scroll");
  // Holding something over a closed folder opens it.
  const hold = useRef<{ id: string; timer: ReturnType<typeof setTimeout> }>(
    undefined,
  );
  function holdOver(id?: string) {
    if (hold.current?.id === id) return;
    clearTimeout(hold.current?.timer);
    hold.current = id
      ? {
          id,
          timer: setTimeout(
            () => setExpanded((old) => new Set([...old, id])),
            700,
          ),
        }
      : undefined;
  }
  useEffect(() => () => clearTimeout(hold.current?.timer), []);
  return (
    <div
      ref={window.ref}
      className={"folder-tree" + (window.windowed ? " windowed-tree" : "")}
      style={window.style}
      onDragOverCapture={(event) => {
        const node = isElement(event.target)
          ? event.target.closest<HTMLElement>("[data-window-index]")
          : null;
        const row = rows[Number(node?.dataset.windowIndex ?? -1)];
        const closed =
          row &&
          !row.feedback &&
          !expanded.has(row.item.id) &&
          (lazyFolders?.canLoad(row.item) || tree.children.has(row.item.id));
        holdOver(closed ? row.item.id : undefined);
      }}
      onDragLeave={(event) => {
        if (
          !isNode(event.relatedTarget) ||
          !event.currentTarget.contains(event.relatedTarget)
        )
          holdOver();
      }}
      onDropCapture={() => holdOver()}
      onKeyDown={(event) => {
        if (
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          !isElement(event.target) ||
          !event.target.matches(".tree-name")
        )
          return;
        const row = Number(
          event.target.closest<HTMLElement>("[data-window-index]")?.dataset
            .windowIndex,
        );
        const direction =
          event.key === "ArrowDown" || event.key === "Home" ? 1 : -1;
        const start =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? rows.length - 1
              : event.key === "ArrowDown" || event.key === "ArrowUp"
                ? row + direction
                : undefined;
        if (start === undefined) return;
        event.preventDefault();
        let index = start;
        while (rows[index]?.feedback) index += direction;
        window.focus(index, ".tree-name");
      }}
    >
      {rows
        .slice(window.range.start, window.range.end)
        .map(({ item, depth, feedback }, index) => {
          const open = expanded.has(item.id);
          const pending = isDeletePending(item);
          const branch =
            lazyFolders?.canLoad(item) || tree.children.has(item.id);
          return (
            <div
              key={item.id + (feedback ? ":loading" : ":folder")}
              data-window-index={window.range.start + index}
              className={feedback ? "tree-load" : "tree-line"}
              data-delete-pending={pending || undefined}
              aria-busy={pending || undefined}
              style={{ paddingInlineStart: Math.min(depth, 12) * 14 }}
              {...(feedback ? {} : destination(item.id))}
            >
              {feedback ? (
                <FolderFeedback folder={item} />
              ) : (
                <>
                  {branch && !sideCollapsed && (
                    <Icon
                      icon={ChevronRight}
                      disabled={pending}
                      aria-expanded={open}
                      label={t(open ? "collapseFolder" : "expandFolder", {
                        name: item.name,
                      })}
                      onClick={() =>
                        setExpanded((old) => {
                          const next = new Set(old);
                          if (next.has(item.id)) next.delete(item.id);
                          else next.add(item.id);
                          return next;
                        })
                      }
                    />
                  )}
                  <button
                    type="button"
                    disabled={pending}
                    className={
                      "tree-name" +
                      (!side.activeId && place === item.id ? " active" : "")
                    }
                    aria-current={
                      !side.activeId && place === item.id
                        ? "location"
                        : undefined
                    }
                    aria-label={item.name}
                    title={tree.label(item.id)}
                    onClick={() => go(item.id)}
                  >
                    <Folder
                      className={
                        features.colors ? (item.color ?? "blue") : "neutral"
                      }
                      fill="currentColor"
                    />
                    <span className="side-label">
                      <bdi>{item.name}</bdi>
                    </span>
                  </button>
                </>
              )}
            </div>
          );
        })}
    </div>
  );
}

function Storage({ used, total }: NonNullable<SidebarOptions["storage"]>) {
  const { t, bytes } = useDrive();
  if (!Number.isFinite(used) || used < 0) return null;
  const capacity =
    total && total > 0 && Number.isFinite(total) ? total : undefined;
  const text = capacity
    ? t("storageUsage", { used: bytes(used), total: bytes(capacity) })
    : t("storageUsed", { used: bytes(used) });
  return (
    <div className="side-storage">
      <strong>
        <HardDrive />
        {t("storage")}
      </strong>
      {capacity && (
        <progress
          aria-label={t("storage")}
          aria-valuetext={text}
          value={Math.min(used, capacity)}
          max={capacity}
        />
      )}
      <small>{text}</small>
    </div>
  );
}

function Group({
  label,
  children,
  extra,
}: {
  label: string;
  children: ReactNode;
  extra?: ReactNode;
}) {
  const { side, sideCollapsed } = useDrive();
  const [open, setOpen] = useState(true);
  const toggle = side.collapsibleSections && !sideCollapsed;
  return (
    <section aria-label={label}>
      {!sideCollapsed && (
        <h4>
          {toggle ? (
            <button
              type="button"
              className="side-group"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              <span>{label}</span>
              <ChevronRight />
            </button>
          ) : (
            label
          )}
          {extra}
        </h4>
      )}
      <div hidden={toggle && !open}>{children}</div>
    </section>
  );
}

function Sections() {
  const {
    side,
    t,
    places,
    tags,
    destination,
    canCreate,
    show,
    menuPoint,
    go,
    place,
    features,
    setDrawer,
  } = useDrive();
  function link(
    id: string,
    label: string,
    icon: ReactNode,
    custom?: SidebarItem,
  ) {
    const active =
      side.activeId !== undefined
        ? custom?.id === side.activeId
        : !custom && id === place;
    return (
      <button
        type="button"
        key={id}
        {...(id === "root" && !custom ? destination("root") : {})}
        title={label}
        aria-label={label}
        aria-current={active ? "location" : undefined}
        className={active ? "active" : ""}
        onClick={() => {
          if (!custom) return go(id);
          setDrawer(false);
          custom.onClick(id);
        }}
      >
        {icon}
        <span className="side-label">{label}</span>
        {custom?.badge != null && (
          <small className="side-badge">{custom.badge}</small>
        )}
      </button>
    );
  }
  const sections = side.sections ?? ["navigation", "folders", "tags"];
  const order = side.order ?? ["allFiles", "recent", "favorites", "trash"];
  return (
    <>
      {sections.map((section) => {
        if (section === "navigation") {
          const buttons = order.map((key) => {
            const [id, Symbol] = links[key];
            return side[key] !== false && places[id]
              ? link(id, places[id], <Symbol />)
              : null;
          });
          if (!buttons.some(Boolean)) return null;
          return side.collapsibleSections ? (
            <Group key={section} label={t("navigation")}>
              <nav>{buttons}</nav>
            </Group>
          ) : (
            <nav key={section}>{buttons}</nav>
          );
        }
        if (section === "folders")
          return (
            side.folders !== false && (
              <Group
                key={section}
                label={t("myFolders")}
                extra={
                  canCreate && (
                    <Icon
                      icon={Plus}
                      label={t("addRootFolder")}
                      onClick={(e) =>
                        show({
                          type: "create",
                          parent: "root",
                          point: menuPoint(e.currentTarget),
                        })
                      }
                    />
                  )
                }
              >
                <FolderTree />
              </Group>
            )
          );
        if (section === "tags")
          return (
            side.tags !== false &&
            tags.length > 0 && (
              <Group key={section} label={t("tags")}>
                {tags.map((tag) =>
                  link(
                    "tag" + tag.id,
                    tag.label,
                    features.colors ? <Dot tag={tag.id} /> : <Tag />,
                  ),
                )}
              </Group>
            )
          );
        return (
          <Group key={"custom-" + section.id} label={section.label}>
            {section.items.map((item) =>
              link(item.id, item.label, item.icon ?? <Circle />, item),
            )}
          </Group>
        );
      })}
    </>
  );
}

/** The shade goes just before the drawer closes, so both can still be measured. */
const closing = (shade: HTMLDivElement | null) =>
  shade
    ? () => {
        leave(shade);
        leave(shade.nextElementSibling as HTMLElement, true);
      }
    : undefined;

export function Sidebar() {
  const {
    t,
    side,
    sideCollapsed: rail,
    setCollapsed,
    replacement,
    sidebar,
    setSidebar,
    drawer,
    setDrawer,
    container,
    showDemoInfo,
    show,
  } = useDrive();
  const ref = useRef<HTMLElement>(null);
  const sidebarId = useId();
  useLayoutEffect(() => {
    if (!drawer) return;
    const trigger =
      container.current?.querySelector<HTMLButtonElement>(".folder-menu");
    const drawerNode = ref.current;
    if (!trigger || !drawerNode) return;
    // Everything beside the drawer is covered. The shade stays clickable.
    const covered: Element[] = [];
    for (
      let node: Element = drawerNode;
      node !== container.current && node.parentElement;
      node = node.parentElement
    )
      for (const other of node.parentElement.children)
        if (
          other !== node &&
          !other.matches("[inert],.shade,.toast,dialog,style")
        ) {
          other.setAttribute("inert", "");
          covered.push(other);
        }
    drawerNode.querySelector("button")?.focus({ preventScroll: true });
    const observer = new ResizeObserver(() => {
      if (!trigger.offsetWidth) setDrawer(false);
    });
    observer.observe(trigger);
    return () => {
      observer.disconnect();
      for (const node of covered) node.removeAttribute("inert");
      if (trigger.isConnected && trigger.offsetWidth)
        trigger.focus({ preventScroll: true });
    };
  }, [drawer, container, setDrawer]);
  return (
    <>
      {drawer && (
        <div
          ref={closing}
          className="shade"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside
        ref={ref}
        id={sidebarId}
        className={drawer ? "shown" : ""}
        role={drawer ? "dialog" : undefined}
        aria-modal={drawer || undefined}
        aria-label={drawer ? t("navigation") : undefined}
        onKeyDown={(e) => {
          if (!drawer || e.key !== "Tab" || !ref.current) return;
          const stops = Array.from(
            ref.current.querySelectorAll<HTMLElement>(
              "a[href],button,input,select,textarea,[tabindex]",
            ),
          ).filter(
            (node) =>
              node.tabIndex >= 0 &&
              !node.matches(":disabled") &&
              node.getClientRects().length > 0,
          );
          // Safari skips buttons on Tab, so every step is made here.
          e.preventDefault();
          const at = stops.findIndex((node) => node === activeElement(node));
          const next = e.shiftKey ? Math.max(at, 0) - 1 : at + 1;
          stops.at(next % stops.length)?.focus();
        }}
        data-rail={rail || undefined}
        style={drawer ? undefined : { width: rail ? 68 : sidebar }}
      >
        {drawer && (
          <Icon icon={X} label={t("close")} onClick={() => setDrawer(false)} />
        )}
        {replacement ?? (
          <>
            {side.collapsible && !drawer && (
              <Icon
                className="icon side-toggle"
                icon={rail ? PanelLeftOpen : PanelLeftClose}
                label={t(rail ? "expandSidebar" : "collapseSidebar")}
                aria-expanded={!rail}
                onClick={() => setCollapsed(!rail)}
              />
            )}
            {!rail && side.top}
            <div className="side-scroll">
              <Sections />
            </div>
            {!rail && side.storage && <Storage {...side.storage} />}
            {!rail && side.bottom}
            {showDemoInfo && (
              <button
                type="button"
                className="local"
                title={t("demo")}
                aria-label={t("demo")}
                onClick={() => show({ type: "help" })}
              >
                <HardDrive />
                {!rail && (
                  <div>
                    {t("demo")}
                    <small>{t("reset")}</small>
                  </div>
                )}
              </button>
            )}
          </>
        )}
      </aside>
      {!rail && !drawer && side.resizable !== false && (
        <Splitter
          value={sidebar}
          change={(next) => {
            if (next === sidebar) return;
            setSidebar(next);
            side.onWidthChange?.(next);
          }}
          controls={sidebarId}
          label={t("resizeSidebar")}
          sidebar
        />
      )}
    </>
  );
}
