import { usePreviewGestures } from "./gestures";
import { previewKind } from "@h2-internal/core";
import { FileName } from "./FileName";
import { StatusMessage } from "./StatusView";
import { useState, useRef, useEffect } from "react";
import {
  Folder,
  Star,
  ChevronRight,
  ChevronLeft,
  X,
  Ellipsis,
  Download,
  ZoomIn,
  ZoomOut,
  FileText,
  ArrowLeft,
  PanelRight,
  Maximize2,
  Minimize2,
  Image as ImageIcon,
  ArchiveRestore,
} from "./icons";
import { useDrive } from "./controller";
import { Preview } from "./Preview";
import { DownloadLink } from "./DownloadLink";
import { palette } from "./browser";
import { Icon, Dot, Thumb } from "./shared";
import { exits } from "./motionEffects";
export function Lightbox() {
  const {
    rtl,
    gestures,
    t,
    bytes,
    stamp,
    features,
    places,
    tagLabel,
    number,
    previewOrigin,
    container,
    current: item,
    allowed,
    canBatch,
    previews: files,
    step,
    setFocus,
    wide,
    setWide,
    star,
    show,
    menuPoint,
    get,
    switchMode,
    go,
    notify,
    restore,
    canEdit,
  } = useDrive();
  const [info, setInfo] = useState(
    () => (container.current?.clientWidth ?? window.innerWidth) > 740,
  );
  const [swatches, setSwatches] = useState<{ id: string; colors: string[] }>();
  const colors = swatches && swatches.id === item?.id ? swatches.colors : [];
  const strip = useRef<HTMLDivElement>(null);
  const pinch = gestures.pinch && !!item && previewKind(item) === "image";
  const { scale, magnify, stage, style, handlers } = usePreviewGestures({
    container,
    id: item?.id,
    rtl,
    swipe: gestures.swipe,
    pinch,
    step,
  });
  useEffect(() => {
    strip.current
      ?.querySelector("[aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [item, wide]);
  if (!item)
    return (
      <div className="empty">
        <StatusMessage kind="empty" />
        <button
          type="button"
          className="outline"
          onClick={() => switchMode(previewOrigin)}
        >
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
    <div ref={exits} className={"lightbox " + (info ? "" : "no-info")}>
      <div className="viewer">
        <div className="viewer-bar">
          <Icon
            icon={ArrowLeft}
            label={t(previewOrigin === "organize" ? "backDesk" : "back")}
            onClick={() => switchMode(previewOrigin)}
          />
          <strong aria-live="polite" aria-atomic="true">
            <FileName name={item.name} />
          </strong>
          <span>
            {number(num)} / {number(files.length)}
          </span>
          <div className="spacer" />
          {pinch && (
            <Icon
              icon={scale > 1 ? ZoomOut : ZoomIn}
              label={t(scale > 1 ? "resetZoom" : "zoomImage")}
              onClick={() => magnify(scale > 1 ? 1 : 2)}
            />
          )}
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
          data-pinch={pinch || undefined}
          data-zoomed={scale > 1 || undefined}
          ref={stage}
          style={style}
          {...handlers}
        >
          <Icon icon={ChevronLeft} label={t("prev")} onClick={() => step(-1)} />
          <Preview
            key={item.id + String(features.colors)}
            item={item}
            expand={() => setWide(!wide)}
            onImage={
              !features.colors
                ? undefined
                : (img) => setSwatches({ id: item.id, colors: palette(img) })
            }
          />
          <Icon icon={ChevronRight} label={t("next")} onClick={() => step(1)} />
        </div>
        {!wide && (
          <div className="strip" ref={strip}>
            {files.slice(Math.max(0, num - 41), num + 40).map((x) => (
              <button
                type="button"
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
        <div ref={exits} className="info">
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
            <strong>
              <FileName name={item.name} />
            </strong>
            {canEdit && features.favorites && !item.deleted && (
              <Icon
                label={t("toggleFavorite")}
                icon={Star}
                aria-pressed={!!item.star}
                onClick={() => star([item.id])}
              />
            )}
          </div>
          <dl>
            <dt>{t("location")}</dt>
            <dd>
              <button
                type="button"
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
            {features.tags && (
              <>
                <dt>{t("tags")}</dt>
                <dd>
                  {!canEdit || item.deleted ? (
                    tagLabel(item.tag) || t("none")
                  ) : (
                    <button
                      type="button"
                      onClick={(e) =>
                        show({
                          type: "tag",
                          item,
                          point: menuPoint(e.currentTarget),
                        })
                      }
                    >
                      <Dot tag={item.tag} />
                      {tagLabel(item.tag) || t("addTag")}
                    </button>
                  )}
                </dd>
              </>
            )}
          </dl>
          {features.colors && colors.length > 0 && (
            <div className="palette">
              <h4>{t("colors")}</h4>
              <div>
                {colors.map((color) => (
                  <button
                    type="button"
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
            {(item.downloadUrl ?? item.url) && allowed(item, "download") && (
              <DownloadLink
                href={(item.downloadUrl ?? item.url)!}
                download={item.name}
                className="primary"
              >
                <Download />
                {t("download")}
              </DownloadLink>
            )}
            {!canEdit ? null : item.deleted ? (
              <button
                type="button"
                disabled={!canBatch([item.id], "delete")}
                className="outline"
                onClick={() => restore([item.id])}
              >
                <ArchiveRestore />
                {t("restore")}
              </button>
            ) : (
              <button
                type="button"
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
