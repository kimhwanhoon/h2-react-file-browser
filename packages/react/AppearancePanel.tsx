import { detached } from "./useDialogFields";
import { useCallback, useSyncExternalStore } from "react";
import { Keyboard, Monitor, Moon, Sun, ArrowRight } from "./icons";
import { ThemeControls } from "./ThemeControls";
import type { ThemeEditorOptions } from "./themeEditor";
import { useDrive } from "./controller";
import { resolveAppearance, type Appearance } from "./appearance";

function useMedia(query: string) {
  const subscribe = useCallback(
    (sync: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", sync);
      return () => media.removeEventListener("change", sync);
    },
    [query],
  );
  // The server snapshot keeps hydration consistent; React then re-renders with the client value.
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
export function useAppearance(settings: Appearance) {
  return resolveAppearance(
    settings,
    useMedia("(prefers-color-scheme: dark)"),
    useMedia("(prefers-reduced-motion: reduce)"),
  );
}

export interface SettingsContext {
  appearance: Appearance;
  setAppearance: (value: Appearance) => void;
  view: "grid" | "list" | "columns";
  setView: (value: SettingsContext["view"]) => void;
  thumbnailSize: number;
  setThumbnailSize: (pixels: number) => void;
  locale: string;
  setLocale?: (code: string) => void;
  readOnly: boolean;
  resetPreferences?: () => boolean;
  close: () => void;
}
export interface SettingsSection {
  id: string;
  label: string;
  render: (context: SettingsContext) => React.ReactNode;
}
export type BuiltInSetting =
  | "themeEditor"
  | "theme"
  | "reduceMotion"
  | "view"
  | "thumbnailSize"
  | "language"
  | "shortcuts";
export interface SettingsOptions {
  themeEditor?: boolean | ThemeEditorOptions;
  items?: readonly (BuiltInSetting | SettingsSection)[];
  render?: (context: SettingsContext) => React.ReactNode;
}
const classic: BuiltInSetting[] = ["theme", "reduceMotion", "shortcuts"];
const defaults: BuiltInSetting[] = [
  "theme",
  "themeEditor",
  "reduceMotion",
  "view",
  "thumbnailSize",
  "language",
  "shortcuts",
];

export function AppearancePanel() {
  const {
    t,
    appearance,
    canChangeAppearance,
    changeAppearance,
    show,
    showDemoInfo,
    resetPreferences,
    editor,
    settings,
    layout,
    setLayout,
    thumbnail,
    setThumbnail,
    language,
    available,
    changeLanguage,
    canSwitchLocale,
    controls,
    readOnly,
    mode,
  } = useDrive();
  const context: SettingsContext = {
    appearance,
    setAppearance: changeAppearance,
    view: layout,
    setView: setLayout,
    thumbnailSize: thumbnail ?? 204,
    setThumbnailSize: (pixels) => {
      if (Number.isFinite(pixels))
        setThumbnail(Math.min(340, Math.max(112, Math.round(pixels / 4) * 4)));
    },
    locale: language,
    setLocale:
      controls.language && canSwitchLocale ? changeLanguage : undefined,
    readOnly,
    resetPreferences,
    close: () => show(null),
  };
  if (settings?.render) return <>{settings.render(context)}</>;
  const items = settings?.items ?? (settings ? defaults : classic);
  return (
    <div className="preferences">
      {items.map((item) => {
        if (typeof item !== "string")
          return (
            <section
              className="settings-section"
              aria-label={item.label}
              key={"section-" + item.id}
            >
              <h4>{item.label}</h4>
              {item.render(context)}
            </section>
          );
        switch (item) {
          case "themeEditor":
            return editor.enabled && <ThemeControls key={item} />;
          case "theme":
            return (
              <div
                key={item}
                role="group"
                aria-label={t("theme")}
                className="theme-options"
              >
                {(["system", "light", "dark"] as const).map((theme) => {
                  const Symbol = { system: Monitor, light: Sun, dark: Moon }[
                    theme
                  ];
                  return (
                    <button
                      type="button"
                      key={theme}
                      aria-pressed={appearance.theme === theme}
                      disabled={!canChangeAppearance}
                      onClick={() => changeAppearance({ ...appearance, theme })}
                    >
                      <Symbol />
                      {t(theme)}
                    </button>
                  );
                })}
              </div>
            );
          case "reduceMotion":
            return (
              <div key={item} className="motion-option">
                <label>
                  <input
                    type="checkbox"
                    form={detached}
                    checked={appearance.reduceMotion}
                    disabled={!canChangeAppearance}
                    onChange={(e) =>
                      changeAppearance({
                        ...appearance,
                        reduceMotion: e.target.checked,
                      })
                    }
                  />
                  {t("reduceMotion")}
                </label>
                <p>{t("motionHint")}</p>
              </div>
            );
          case "view":
            return (
              mode === "library" && (
                <label key={item} className="setting-row">
                  {t("fileView")}
                  <select
                    value={layout}
                    onChange={(e) =>
                      setLayout(e.target.value as SettingsContext["view"])
                    }
                  >
                    {(["grid", "list", "columns"] as const).map((view) => (
                      <option key={view} value={view}>
                        {t(view)}
                      </option>
                    ))}
                  </select>
                </label>
              )
            );
          case "thumbnailSize":
            return (
              mode === "library" &&
              layout === "grid" && (
                <label className="setting-row" key={item}>
                  {t("thumbnailSize")}
                  <input
                    type="range"
                    form={detached}
                    min={112}
                    max={340}
                    step={4}
                    value={context.thumbnailSize}
                    onChange={(e) =>
                      context.setThumbnailSize(e.target.valueAsNumber)
                    }
                  />
                </label>
              )
            );
          case "language":
            return (
              context.setLocale && (
                <label className="setting-row" key={item}>
                  {t("language")}
                  <select
                    value={language}
                    onChange={(e) => changeLanguage(e.target.value)}
                  >
                    {Object.entries(available).map(([code, messages]) => (
                      <option key={code} value={code} lang={code}>
                        {messages.languageName}
                      </option>
                    ))}
                  </select>
                </label>
              )
            );
          case "shortcuts":
            return (
              <button
                type="button"
                key={item}
                className="shortcut-link"
                onClick={() => show({ type: "help" })}
              >
                <Keyboard />
                {t(showDemoInfo ? "help" : "shortcuts")}
                <ArrowRight />
              </button>
            );
        }
      })}
      {resetPreferences && (
        <button
          type="button"
          className="shortcut-link"
          onClick={resetPreferences}
        >
          {t("resetPreferences")}
        </button>
      )}
    </div>
  );
}
