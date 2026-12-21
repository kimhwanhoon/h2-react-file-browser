import { FolderFeedback } from "./FolderFeedback";
import {
  useState,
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
} from "lucide-react";
import { useDrive } from "./controller";
import { Splitter } from "./Columns";
import { Icon, Dot } from "./shared";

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
function FolderTree({ parent }: { parent: string }) {
  const {
    lazyFolders,
    tree,
    place,
    go,
    t,
    destination,
    features,
    side,
    sideCollapsed,
  } = useDrive();
  const [expanded, setExpanded] = useState<string[]>([]);
  useEffect(() => {
    const ancestor = tree
      .path(place)
      .find((x) => x.parent === parent && x.id !== place);
    if (ancestor)
      setExpanded((ids) =>
        ids.includes(ancestor.id) ? ids : [...ids, ancestor.id],
      );
  }, [place, parent, tree]);
  return (
    <div className="folder-tree">
      {tree.children.get(parent)?.map((item) => {
        const open = expanded.includes(item.id);
        const lazy = lazyFolders?.canLoad(item);
        const branch = lazy || tree.children.has(item.id);
        return (
          <div key={item.id}>
            <div className="tree-line" {...destination(item.id)}>
              {branch && !sideCollapsed && (
                <Icon
                  icon={ChevronRight}
                  aria-expanded={open}
                  label={t(open ? "collapseFolder" : "expandFolder", {
                    name: item.name,
                  })}
                  onClick={() =>
                    setExpanded(
                      open
                        ? expanded.filter((id) => id !== item.id)
                        : [...expanded, item.id],
                    )
                  }
                />
              )}
              <button
                type="button"
                className={!side.activeId && place === item.id ? "active" : ""}
                aria-current={
                  !side.activeId && place === item.id ? "location" : undefined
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
            </div>
            {branch && !sideCollapsed && open && (
              <>
                {lazy && <FolderFeedback folder={item} />}
                <FolderTree parent={item.id} />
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
    labels,
    canEdit,
    show,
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
                  canEdit && (
                    <Icon
                      icon={Plus}
                      label={t("addRootFolder")}
                      onClick={() => show({ type: "create", parent: "root" })}
                    />
                  )
                }
              >
                <FolderTree parent="root" />
              </Group>
            )
          );
        if (section === "tags")
          return (
            side.tags !== false &&
            labels.length > 0 && (
              <Group key={section} label={t("tags")}>
                {labels.map((label, i) =>
                  link(
                    "tag" + i,
                    label,
                    features.colors ? <Dot tag={i} /> : <Tag />,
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
    if (!trigger) return;
    ref.current?.querySelector("button")?.focus({ preventScroll: true });
    const observer = new ResizeObserver(() => {
      if (!trigger.offsetWidth) setDrawer(false);
    });
    observer.observe(trigger);
    return () => {
      observer.disconnect();
      if (trigger.isConnected && trigger.offsetWidth)
        trigger.focus({ preventScroll: true });
    };
  }, [drawer, container, setDrawer]);
  return (
    <>
      {drawer && <div className="shade" onClick={() => setDrawer(false)} />}
      <aside
        ref={ref}
        id={sidebarId}
        className={drawer ? "shown" : ""}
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
