import { Upload, Check, X, Undo2 } from "lucide-react";
import { Context, useFileManager, type FileManagerProps } from "./controller";
import { Icon } from "./shared";
import { Library } from "./Library";
import { Header } from "./Header";
import { Lightbox } from "./Lightbox";
import { Desk } from "./Desk";
import { useAppearance } from "./AppearancePanel";
import { StatusView } from "./StatusView";
import { ProgressPanel } from "./ProgressPanel";
import { Popup } from "./Popup";
export function FileManager(props: FileManagerProps) {
  return <ManagerInstance key={props.datasetKey} {...props} />;
}
function ManagerInstance(props: FileManagerProps) {
  const drive = useFileManager(props);
  const resolved = useAppearance(drive.appearance);
  const {
    t,
    language,
    status,
    canEdit,
    disabled,
    mode,
    selected,
    wide,
    container,
    modal,
    toast,
    setToast,
    undo,
    input,
    upload,
    dragging,
    setDragging,
  } = drive;
  return (
    <Context.Provider value={drive}>
      <div
        tabIndex={-1}
        inert={disabled}
        aria-disabled={disabled || undefined}
        data-theme={resolved.theme}
        data-motion={resolved.reduceMotion ? "reduced" : "normal"}
        ref={container}
        lang={language}
        className={[
          "folio",
          "folio-" + mode,
          wide ? "wide" : "",
          props.className,
        ]
          .filter(Boolean)
          .join(" ")}
        onDragOver={(e) => {
          e.preventDefault();
          if (canEdit && e.dataTransfer.types.includes("Files"))
            setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.relatedTarget) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files);
        }}
      >
        {status !== "ready" ? (
          <StatusView status={status} />
        ) : (
          <>
            {canEdit && (
              <input
                hidden
                ref={input}
                multiple
                type="file"
                onChange={(e) => {
                  upload(e.target.files);
                  e.target.value = "";
                }}
              />
            )}
            <span className="selection-status" role="status" aria-atomic="true">
              {selected.length ? t("selected", { count: selected.length }) : ""}
            </span>
            {!wide && <Header />}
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
            {!disabled && modal && <Popup key={modal.type} modal={modal} />}
            {toast && (
              <div className="toast" role="status">
                <Check />
                {toast.message}
                {toast.undoable && (
                  <button onClick={undo}>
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
                <Upload />
                {t("drop")}
              </div>
            )}
          </>
        )}
      </div>
    </Context.Provider>
  );
}
