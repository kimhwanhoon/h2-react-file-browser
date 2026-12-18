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
} from "lucide-react";
import { useDrive } from "./controller";
import { Icon } from "./shared";
export function Header({
  fullscreen,
  toggleFullscreen,
}: {
  fullscreen: boolean;
  toggleFullscreen?: () => void;
}) {
  const {
    t,

    language,
    available,
    canSwitchLocale,
    changeLanguage,
    mode,
    switchMode,
    show,
    query,
    setQuery,
    search,
    selected,
    get,
    undo,
    redo,
    canUndo,
    canEdit,
    canRedo,
    setSelected,
    setDrawer,
  } = useDrive();
  return (
    <header>
      <div className="brand">
        {mode === "library" && (
          <Icon
            icon={Menu}
            label={t("openMenu")}
            onClick={() => setDrawer(true)}
          />
        )}
        <span className="logo" role="img" aria-label="H2" />
        <span className="product-name">React File Browser</span>
      </div>
      <div className="search-group">
        <label className="search">
          <Search />
          <input
            aria-label={t("search")}
            placeholder={t("search")}
            ref={search}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected([]);
            }}
          />
          {query ? (
            <Icon
              icon={X}
              label={t("clearSearch")}
              onClick={() => {
                setQuery("");
                setSelected([]);
              }}
            />
          ) : (
            <kbd>/</kbd>
          )}
        </label>
        <div className="edit-history">
          <Icon
            icon={Command}
            label={t("commands")}
            onClick={() =>
              show({ type: "commands", item: get(selected.at(-1) ?? "") })
            }
          />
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
        </div>
      </div>
      <div className="tools">
        {canSwitchLocale && (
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
        <Icon
          icon={Settings2}
          label={t("appearance")}
          onClick={() => show({ type: "appearance" })}
        />
        {canEdit && mode !== "preview" && (
          <button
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
