import { useState, useRef, useEffect } from "react";
import {
  Folder,
  Star,
  ChevronRight,
  ChevronLeft,
  X,
  Ellipsis,
  Download,
  FileText,
  ArrowLeft,
  PanelRight,
  Maximize2,
  Minimize2,
  Image as ImageIcon,
  ArchiveRestore,
  Files,
} from "lucide-react";
import { useDrive } from "./controller";
import { palette } from "./browser";
import { Icon, Dot, Thumb } from "./shared";
export function Lightbox() {
  const {
    t,
    bytes,
    stamp,
    places,
    labels,
    number,
    previewOrigin,
    current: item,
    files,
    step,
    setFocus,
    wide,
    setWide,
    star,
    show,
    get,
    switchMode,
    go,
    notify,
    restore,
  } = useDrive();
  const [info, setInfo] = useState(
    () => !matchMedia("(max-width:740px)").matches,
  );
  const [colors, setColors] = useState<string[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const touch = useRef(0);
  useEffect(() => {
    strip.current
      ?.querySelector("[aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [item, wide]);
  if (!item)
    return (
      <div className="empty">
        <Files />
        {t("empty")}
        <button className="outline" onClick={() => switchMode(previewOrigin)}>
          {t(previewOrigin === "organize" ? "backDesk" : "back")}
        </button>
      </div>
    );
  const num = files.indexOf(item) + 1;
  function copy(color: string) {
    if (!navigator.clipboard) {
      notify(color);
      return;
    }
    navigator.clipboard
      .writeText(color)
      .then(() => notify(t("copied", { color })))
      .catch(() => notify(color));
  }
  return (
    <div className={"lightbox " + (info ? "" : "no-info")}>
      <div className="viewer">
        <div className="viewer-bar">
          <Icon
            icon={ArrowLeft}
            label={t(previewOrigin === "organize" ? "backDesk" : "back")}
            onClick={() => switchMode(previewOrigin)}
          />
          <strong>{item.name}</strong>
          <span>
            {number(num)} / {number(files.length)}
          </span>
          <div className="spacer" />
          <Icon
            icon={wide ? Minimize2 : Maximize2}
            label={wide ? t("shrink") : t("expand")}
            onClick={() => setWide(!wide)}
          />
          {!wide && (
            <Icon
              icon={PanelRight}
              label={t("details")}
              aria-pressed={info}
              onClick={() => setInfo(!info)}
            />
          )}
        </div>
        <div
          className="stage"
          onTouchStart={(e) => {
            touch.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            const delta = touch.current - e.changedTouches[0].clientX;
            if (Math.abs(delta) > 60) step(Math.sign(delta));
          }}
        >
          <Icon icon={ChevronLeft} label={t("prev")} onClick={() => step(-1)} />
          {item.image && failed !== item.id ? (
            <img
              key={item.id}
              alt={item.name}
              src={item.url}
              onClick={() => setWide(!wide)}
              onError={() => setFailed(item.id)}
              onLoad={(e) => {
                setColors(palette(e.currentTarget));
              }}
            />
          ) : (
            <div className="paper">
              <FileText />
              <h2>{item.name}</h2>
              <p>{item.body || t("unsupported")}</p>
              <a className="outline" href={item.url} download={item.name}>
                <Download />
                {t("download")}
              </a>
            </div>
          )}
          <Icon icon={ChevronRight} label={t("next")} onClick={() => step(1)} />
        </div>
        {!wide && (
          <div className="strip" ref={strip}>
            {files.map((x) => (
              <button
                key={x.id}
                aria-label={x.name}
                aria-pressed={item === x}
                onClick={() => {
                  setFocus(x.id);
                }}
              >
                <Thumb item={x} />
              </button>
            ))}
          </div>
        )}
      </div>
      {!wide && info && (
        <div className="info">
          <h3>
            {t("details")}
            <Icon
              label={t("closeInfo")}
              icon={X}
              onClick={() => setInfo(false)}
            />
          </h3>
          <div className="info-title">
            {item.image ? <ImageIcon /> : <FileText />}
            <strong>{item.name}</strong>
            {!item.deleted && (
              <Icon
                label={t("toggleFavorite")}
                icon={Star}
                style={item.star ? { color: "#ffc456", fill: "#ffc456" } : {}}
                onClick={() => star(item)}
              />
            )}
          </div>
          <dl>
            <dt>{t("location")}</dt>
            <dd>
              <button
                onClick={() => {
                  go(item.deleted ? "trash" : item.parent);
                  switchMode("library");
                }}
              >
                <Folder />
                {item.deleted
                  ? t("trash")
                  : get(item.parent)?.name || places.root}
              </button>
            </dd>
            <dt>{t("fileSize")}</dt>
            <dd>{bytes(item.size)}</dd>
            <dt>{t("modified")}</dt>
            <dd>{stamp(item.date)}</dd>
            <dt>{t("tags")}</dt>
            <dd>
              {item.deleted ? (
                labels[item.tag ?? -1] || t("none")
              ) : (
                <button onClick={() => show({ type: "tag", item })}>
                  <Dot tag={item.tag} />
                  {labels[item.tag ?? -1] || t("addTag")}
                </button>
              )}
            </dd>
          </dl>
          {item.image && failed !== item.id && colors.length > 0 && (
            <div className="palette">
              <h4>{t("colors")}</h4>
              <div>
                {colors.map((color) => (
                  <button
                    aria-label={t("copy", { color })}
                    title={t("copy", { color })}
                    key={color}
                    style={{ background: color }}
                    onClick={() => copy(color)}
                  />
                ))}
              </div>
            </div>
          )}
          <div className="actions">
            <a href={item.url} download={item.name} className="primary">
              <Download />
              {t("download")}
            </a>
            {item.deleted ? (
              <button className="outline" onClick={() => restore([item.id])}>
                <ArchiveRestore />
                {t("restore")}
              </button>
            ) : (
              <button
                className="outline"
                onClick={() => show({ type: "actions", item })}
              >
                <Ellipsis />
                {t("manage")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
