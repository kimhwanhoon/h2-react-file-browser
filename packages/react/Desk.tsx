import { FolderPlus, X, ArrowRight, ArchiveRestore, Files } from "./icons";
import type { Entry } from "@h2-internal/core";
import { useMarquee } from "./marquee";
import { useDrive } from "./controller";
import { keyboardIndex } from "./windowing";
import { useFixedWindow } from "./useFixedWindow";
import { isElement } from "./dom";
import { FolderFeedback } from "./FolderFeedback";
import { Icon, Thumb, Controls, FolderCard, Rows, Empty } from "./shared";
export function Desk() {
  const {
    t,
    number,
    places,
    tags,
    scrolling,
    dirs,
    files,
    selected,
    setSelected,
    folders,
    tree,
    place,
    title,
    trashed,
    go,
    show,
    query,
    restore,
    canBatch,
    waitingFolder,
    menuPoint,
    folderCount,
    addHere,
  } = useDrive();
  const marquee = useMarquee(selected, setSelected, files, dirs);
  const selectedIds = new Set(selected);
  const locations: Entry[] = [
    {
      id: "root",
      name: t("root"),
      color: "blue",
      folder: true,
      parent: "",
      date: 0,
    },
    ...folders,
  ].filter((x) => query || x.id !== place);
  return (
    <main className="desk">
      <div className="heading">
        <div>
          <h1>{t("deskTitle")}</h1>
          <p>{trashed ? t("restoreHint") : t("moveHint")}</p>
        </div>
        {addHere && (
          <button
            type="button"
            className="outline"
            onClick={(e) =>
              show({ type: "create", point: menuPoint(e.currentTarget) })
            }
          >
            <FolderPlus />
            {t("newFolder")}
          </button>
        )}
      </div>
      <div className="board">
        <section>
          <div className="board-top">
            <select
              aria-label={t("source")}
              value={place}
              onChange={(e) => go(e.target.value)}
            >
              {Object.entries(places).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
              {folders.map((x) => (
                <option key={x.id} value={x.id}>
                  {tree.label(x.id)}
                </option>
              ))}
              {trashed && !places[place] && (
                <option value={place}>{title}</option>
              )}
              {tags.map((tag) => (
                <option key={tag.id} value={"tag" + tag.id}>
                  {tag.label}
                </option>
              ))}
            </select>
            <small>
              {(!waitingFolder || folderCount(waitingFolder) !== undefined) &&
                number(files.length)}
            </small>
            <Controls />
          </div>
          <div className="scroll" ref={scrolling} {...marquee.handlers}>
            {marquee.overlay}
            {waitingFolder && <FolderFeedback folder={waitingFolder} />}
            {files.length ? <Rows /> : !waitingFolder && <Empty />}
          </div>
        </section>
        <div className="bridge">
          <ArrowRight />
        </div>
        <section className="targets">
          <div className="board-top">
            <h3>{trashed ? t("restore") : t("destination")}</h3>
          </div>
          <div className="scroll">
            <div className="summary">
              <div className="stack">
                {[...dirs, ...files]
                  .filter((x) => selectedIds.has(x.id))
                  .slice(0, 3)
                  .map((x) => (
                    <Thumb key={x.id} item={x} />
                  ))}
                {!selected.length && <Files />}
              </div>
              <strong>{t("selected", { count: selected.length })}</strong>
              {!!selected.length && (
                <Icon
                  icon={X}
                  label={t("clearSelection")}
                  onClick={() => setSelected([])}
                />
              )}
            </div>
            {trashed ? (
              <button
                type="button"
                className="primary"
                disabled={!selected.length || !canBatch(selected, "delete")}
                onClick={() => restore(selected)}
              >
                <ArchiveRestore />
                {t("restoreTo")}
              </button>
            ) : (
              <Targets locations={locations} />
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
/** Folder cards to move a selection to. A long list mounts what is in view. */
function Targets({ locations }: { locations: readonly Entry[] }) {
  const window = useFixedWindow(locations.length, 86, ".scroll");
  if (!window.windowed)
    return locations.map((x) => <FolderCard key={x.id} item={x} desk />);
  const { start, end } = window.range;
  return (
    <div
      ref={window.ref}
      className="windowed-targets"
      style={window.style}
      onKeyDown={(e) => {
        const row = isElement(e.target)
          ? e.target.closest<HTMLElement>("[data-window-index]")
          : null;
        const next = keyboardIndex(
          e.key,
          Number(row?.dataset.windowIndex),
          locations.length,
          1,
        );
        if (!row || next === undefined || e.altKey || e.ctrlKey || e.metaKey)
          return;
        e.preventDefault();
        window.focus(next, "button");
      }}
    >
      {locations.slice(start, end).map((x, i) => (
        <div key={x.id} data-window-index={start + i}>
          <FolderCard item={x} desk />
        </div>
      ))}
    </div>
  );
}
