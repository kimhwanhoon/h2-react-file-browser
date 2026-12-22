import { FolderPlus, X, ArrowRight, ArchiveRestore, Files } from "./icons";
import { useMarquee } from "./marquee";
import { useDrive } from "./controller";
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
  const locations = [
    {
      id: "root",
      name: t("root"),
      color: "blue",
      folder: true,
      parent: "",
      date: 0,
    },
    ...folders,
  ];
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
              locations
                .filter((x) => query || x.id !== place)
                .map((x) => <FolderCard key={x.id} item={x} desk />)
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
