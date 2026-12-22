import { SavedSearchButton } from "./SavedSearches";
import {
  Columns2,
  Undo2,
  Redo2,
  Search,
  Settings2,
  Command,
  Check,
  X,
  Menu,
  Globe,
  Maximize,
  Minimize,
} from "./icons";
import { isValidElement } from "react";
import { useDrive, type Branding } from "./controller";
import { Icon } from "./shared";
function Brand({ branding }: { branding?: Branding }) {
  if (branding === false) return null;
  if (isValidElement(branding))
    return (
      <div className="custom-brand" data-h2fb-brand="">
        {branding}
      </div>
    );

  const { logo, name = "React File Browser" } = branding ?? {};
  return (
    <>
      {logo === undefined ? (
        <span className="logo" role="img" aria-label="H2" />
      ) : logo ? (
        <span className="brand-logo" data-h2fb-brand="">
          {typeof logo === "string" ? <img src={logo} alt="" /> : logo}
        </span>
      ) : null}
      {name && (
        <span className="product-name" title={name}>
          {name}
        </span>
      )}
    </>
  );
}

export function FolderMenu() {
  const { t, setDrawer, drawer, controls } = useDrive();
  if (!controls.sidebar) return null;
  return (
    <Icon
      className="icon folder-menu"
      icon={Menu}
      label={t("openMenu")}
      aria-expanded={drawer}
      onClick={() => setDrawer(!drawer)}
    />
  );
}

export function Header({
  branding,
  fullscreen,
  toggleFullscreen,
}: {
  branding?: Branding;
  fullscreen: boolean;
  toggleFullscreen?: () => void;
}) {
  const {
    t,
    settingsTitle,
    controls,
    language,
    available,
    canSwitchLocale,
    changeLanguage,
    mode,
    keys,
    switchMode,
    show,
    query,
    setQuery,
    typing,
    typeQuery,
    search,
    selected,
    get,
    undo,
    redo,
    canUndo,
    canEdit,
    canRedo,
    resetVisibleSelection,
  } = useDrive();
  return (
    <header data-no-search={!controls.search || undefined}>
      <div className="brand">
        {mode === "library" && <FolderMenu />}
        <Brand branding={branding} />
      </div>
      <div className="search-group">
        {controls.search && (
          <label className="search">
            <Search />
            <input
              aria-label={t("search")}
              placeholder={t("search")}
              ref={search}
              value={typing ?? query}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.nativeEvent.isComposing &&
                  e.keyCode !== 229
                ) {
                  e.preventDefault();
                  if (typing !== undefined) setQuery(typing);
                }
              }}
              onChange={(e) => {
                typeQuery(e.target.value);
                resetVisibleSelection();
              }}
            />
            {(typing ?? query) ? (
              <Icon
                icon={X}
                label={t("clearSearch")}
                onClick={() => {
                  setQuery("");
                  resetVisibleSelection();
                }}
              />
            ) : (
              keys.hint("search") && <kbd>{keys.hint("search")}</kbd>
            )}
          </label>
        )}
        {controls.search && <SavedSearchButton />}
        {(controls.commands || controls.history) && (
          <div className="edit-history">
            {controls.commands && (
              <Icon
                icon={Command}
                label={t("commands")}
                onClick={() =>
                  show({ type: "commands", item: get(selected.at(-1) ?? "") })
                }
              />
            )}
            {controls.history && (
              <>
                <Icon
                  label={t("undoLast")}
                  icon={Undo2}
                  disabled={!canUndo}
                  onClick={undo}
                />
                <Icon
                  label={t("redoLast")}
                  icon={Redo2}
                  disabled={!canRedo}
                  onClick={redo}
                />
              </>
            )}
          </div>
        )}
      </div>
      <div className="tools">
        {controls.language && canSwitchLocale && (
          <label className="language">
            <Globe />
            <select
              value={language}
              aria-label={t("language")}
              onChange={(event) => changeLanguage(event.target.value)}
            >
              {Object.entries(available).map(([code, messages]) => (
                <option key={code} value={code} lang={code}>
                  {messages.languageName}
                </option>
              ))}
            </select>
          </label>
        )}
        {controls.appearance && (
          <Icon
            icon={Settings2}
            label={settingsTitle}
            onClick={() => show({ type: "appearance" })}
          />
        )}
        {controls.organize && canEdit && mode !== "preview" && (
          <button
            type="button"
            className={mode === "organize" ? "primary" : "outline"}
            onClick={() =>
              switchMode(mode === "organize" ? "library" : "organize")
            }
          >
            {mode === "organize" ? <Check /> : <Columns2 />}
            {t(mode === "organize" ? "done" : "organize")}
          </button>
        )}
        {toggleFullscreen && (
          <Icon
            icon={fullscreen ? Minimize : Maximize}
            label={t(fullscreen ? "exitFullscreen" : "enterFullscreen")}
            onClick={toggleFullscreen}
          />
        )}
      </div>
    </header>
  );
}
