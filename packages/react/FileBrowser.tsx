import { SurfaceSlot } from "./slots";
import { BasketButton } from "./SelectionBasket";
import {
  useImperativeHandle,
  useEffect,
  useState,
  type CSSProperties,
} from "react";
import { themeStyle } from "./theme";
import { Upload, Check, X, Undo2, IconOverrides } from "./icons";
import { Context, useFileBrowser, type FileBrowserProps } from "./controller";
import { Icon } from "./shared";
import { Library } from "./Library";
import { Header } from "./Header";
import { Lightbox } from "./Lightbox";
import { Desk } from "./Desk";
import { useAppearance } from "./AppearancePanel";
import { StatusView } from "./StatusView";
import { ProgressPanel } from "./ProgressPanel";
import { DropBar } from "./DropBar";
import { Popup } from "./Popup";
import { useHydrated } from "./useHydrated";
import { activeElement, isElement, isNode } from "./dom";
import { MotionEffects, exits } from "./motionEffects";
export function FileBrowser(props: FileBrowserProps) {
  // The server cannot read saved preferences. Apply them after hydration.
  const preferences = useHydrated() ? props.preferences : undefined;
  return (
    <BrowserInstance
      key={JSON.stringify([props.datasetKey, preferences?.key])}
      {...props}
      preferences={preferences}
    />
  );
}
function BrowserInstance(props: FileBrowserProps) {
  const drive = useFileBrowser(props);
  useImperativeHandle(props.ref, () => drive.handle);
  const resolved = useAppearance(drive.appearance);
  const {
    t,
    language,
    status,
    canEdit,
    disabled,
    mode,
    selected,
    pendingDeleteCount,
    savingCount,
    wide,
    container,
    modal,
    toast,
    setToast,
    holdToast,
    undo,
    input,
    upload,
    dragging,
    setDragging,
  } = drive;
  const [fullscreen, setFullscreen] = useState(false);
  const [supported, setSupported] = useState(false);
  const enabled =
    !!props.allowFullscreen &&
    drive.controls.visible &&
    !disabled &&
    status === "ready";
  useEffect(() => {
    const root = container.current;
    if (!root || !enabled) return;
    const doc = root.ownerDocument;
    setSupported(!!doc.fullscreenEnabled && !!root.requestFullscreen);
    const sync = () => setFullscreen(doc.fullscreenElement === root);
    sync();
    doc.addEventListener("fullscreenchange", sync);
    return () => {
      doc.removeEventListener("fullscreenchange", sync);
      if (doc.fullscreenElement === root)
        void doc
          .exitFullscreen()
          .catch(() => drive.notify(t("fullscreenFailed")));
    };
  }, [container, enabled]);
  async function toggleFullscreen() {
    const root = container.current;
    if (!root || !enabled) return;
    try {
      if (root.ownerDocument.fullscreenElement === root)
        await root.ownerDocument.exitFullscreen();
      else await root.requestFullscreen();
    } catch {
      drive.notify(t("fullscreenFailed"));
    }
  }
  const { motionEffect: MotionEffect = MotionEffects } = props;
  const still = resolved.reduceMotion || !MotionEffect;
  const compact = props.compact && !(enabled && fullscreen);
  const theme = drive.editor.theme;
  const height = props.height ?? (props.compact ? 420 : undefined);
  return (
    <IconOverrides.Provider value={props.icons}>
      <Context.Provider value={drive}>
        <div
          tabIndex={-1}
          inert={disabled}
          aria-disabled={disabled || undefined}
          aria-busy={status === "loading" || undefined}
          data-view-preset={props.viewPreset}
          data-picker={drive.picker || undefined}
          data-tone={drive.editor.fill ? true : undefined}
          data-theme={resolved.theme}
          data-density={theme?.density}
          data-icons={theme?.iconStyle}
          data-radius={theme?.borderRadius !== undefined || undefined}
          data-motion={still ? "reduced" : "normal"}
          ref={container}
          data-compact={compact || undefined}
          style={
            {
              ...themeStyle(theme, resolved.theme),
              "--theme-fill": drive.editor.fill,
              "--h2fb-height":
                typeof height === "number" ? height + "px" : height,
            } as CSSProperties & Record<`--${string}`, string | undefined>
          }
          dir={drive.rtl ? "rtl" : "ltr"}
          lang={language}
          className={[
            "h2fb",
            "h2fb-" + mode,
            wide ? "wide" : "",
            props.className,
          ]
            .filter(Boolean)
            .join(" ")}
          onDragOver={(e) => {
            e.preventDefault();
            if (
              drive.canUpload &&
              drive.addHere &&
              e.dataTransfer.types.includes("Files")
            )
              setDragging(true);
          }}
          onDragLeave={(e) => {
            if (
              !isNode(e.relatedTarget) ||
              !e.currentTarget.contains(e.relatedTarget)
            )
              setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!drive.canUpload || !drive.addHere) return;
            drive.receiveDrop(e.dataTransfer);
          }}
          onKeyDown={drive.handleEscape}
          onPaste={(e) => {
            const pasted = e.clipboardData.files;
            if (
              !pasted.length ||
              !drive.canUpload ||
              !drive.addHere ||
              mode === "preview" ||
              modal ||
              (isElement(e.target) &&
                e.target.closest("input,textarea,[contenteditable]"))
            )
              return;
            e.preventDefault();
            upload(pasted);
          }}
        >
          {MotionEffect && status === "ready" && (
            <MotionEffect
              container={container}
              enabled={!still && !disabled}
              surface={mode}
              location={drive.place}
              parent={drive.folder?.parent}
              layout={drive.layout}
              activeId={drive.current?.id}
              rtl={drive.rtl}
            />
          )}
          {status !== "ready" ? (
            <StatusView status={status} />
          ) : (
            <>
              {drive.canUpload && (
                <input
                  hidden
                  ref={input}
                  multiple={props.uploadOptions?.allowMultiple !== false}
                  accept={props.uploadOptions?.accept?.join(",")}
                  type="file"
                  onChange={(e) => {
                    upload(e.target.files);
                    e.target.value = "";
                  }}
                />
              )}
              {drive.canUpload && props.uploadOptions?.allowFolders && (
                <input
                  hidden
                  ref={drive.folderInput}
                  type="file"
                  multiple
                  {...{ webkitdirectory: "" }}
                  onChange={(event) => {
                    upload(event.target.files);
                    event.target.value = "";
                  }}
                />
              )}
              <span
                className="selection-status"
                role="status"
                aria-atomic="true"
              >
                {selected.length
                  ? t("selected", { count: selected.length })
                  : ""}
                {selected.length > 0 && pendingDeleteCount > 0 ? " " : ""}
                {pendingDeleteCount > 0
                  ? t("deletingEntries", { count: pendingDeleteCount })
                  : ""}
              </span>
              <span className="selection-status" role="status">
                {savingCount > 0
                  ? t("savingEntries", { count: savingCount })
                  : ""}
              </span>
              <span className="selection-status" role="status">
                {/* Named after a search or a folder change, not on arrival. */}
                {drive.query
                  ? t("results") +
                    " · " +
                    t("itemCount", { count: drive.openRows.length })
                  : mode === "library"
                    ? drive.title
                    : ""}
              </span>
              {!wide && drive.controls.visible && (
                <SurfaceSlot name="header">
                  <Header
                    branding={compact ? false : props.branding}
                    fullscreen={fullscreen}
                    toggleFullscreen={
                      enabled && supported ? toggleFullscreen : undefined
                    }
                  />
                </SurfaceSlot>
              )}
              {!wide && !!props.fileProgress?.length && (
                <ProgressPanel
                  fileProgress={props.fileProgress}
                  onRetryFiles={canEdit ? props.onRetryFiles : undefined}
                  onCancelFiles={canEdit ? props.onCancelFiles : undefined}
                />
              )}
              {mode === "library" ? (
                <Library />
              ) : mode === "preview" ? (
                <Lightbox />
              ) : (
                <Desk />
              )}
              {props.transfers && canEdit && mode === "library" && (
                <DropBar config={props.transfers} />
              )}
              {drive.picker && mode === "library" && (
                <div className="picker-footer">
                  <BasketButton />
                  <strong>{t("selected", { count: selected.length })}</strong>
                  <button
                    type="button"
                    className="outline"
                    onClick={drive.cancel}
                  >
                    {t("cancelPick")}
                  </button>
                  <button
                    type="button"
                    className="primary"
                    disabled={!drive.confirming.length || !props.onConfirm}
                    onClick={drive.confirm}
                  >
                    {selected.length || !drive.confirming.length
                      ? t("confirmPick")
                      : t("confirmOpen", { name: drive.confirming[0].name })}
                  </button>
                </div>
              )}
              {!disabled && modal && !drive.naming && (
                <Popup key={modal.type} modal={modal} />
              )}
              {toast && (
                <div
                  ref={exits}
                  className="toast"
                  role="status"
                  onMouseEnter={() => holdToast(true)}
                  onFocus={() => holdToast(true)}
                  onMouseLeave={(e) =>
                    holdToast(
                      e.currentTarget.contains(activeElement(e.currentTarget)),
                    )
                  }
                  onBlur={(e) =>
                    holdToast(
                      e.currentTarget.matches(":hover") ||
                        e.currentTarget.contains(e.relatedTarget),
                    )
                  }
                >
                  <Check />
                  <span>{toast.message}</span>
                  {toast.undoable && (
                    <button type="button" onClick={undo}>
                      <Undo2 />
                      {t("undo")}
                    </button>
                  )}
                  <Icon
                    label={t("close")}
                    icon={X}
                    onClick={() => setToast(null)}
                  />
                </div>
              )}
              {dragging && (
                <div className="drop">
                  <span>
                    <Upload />
                    {t("drop")}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </Context.Provider>
    </IconOverrides.Provider>
  );
}
