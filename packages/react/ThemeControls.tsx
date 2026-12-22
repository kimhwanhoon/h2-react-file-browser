import { detached } from "./useDialogFields";
import { useId, useState } from "react";
import { Files, RotateCcw, Upload } from "./icons";
import { useDrive } from "./controller";
import { validColor } from "./themeEditor";
import type { ThemePreset } from "./theme";

const labels = {
  default: "presetDefault",
  minimal: "presetMinimal",
  corporate: "presetCorporate",
  soft: "presetSoft",
  monochrome: "presetMonochrome",
} as const;
export function ThemeControls() {
  const { editor, t } = useDrive();
  const {
    theme,
    fill,
    preset,
    choice,
    change,
    showColor,
    showPreset,
    allowColor,
    allowPreset,
  } = editor;
  const [draft, setDraft] = useState<string>();
  const error = useId();
  const primary = fill ?? theme?.primaryColor ?? "#254fd5";
  function update(value: string) {
    if (!validColor(value)) {
      setDraft(value);
      return;
    }
    setDraft(undefined);
    change({ ...choice, primaryColor: value });
  }
  if (!showColor && !showPreset) return null;
  return (
    <section className="theme-editor" aria-label={t("themeStyles")}>
      <div className="theme-editor-heading">
        <strong>{t("themeStyles")}</strong>
        {(allowColor || allowPreset) && (
          <button
            type="button"
            onClick={() => {
              setDraft(undefined);
              editor.reset();
            }}
          >
            <RotateCcw />
            {t("resetTheme")}
          </button>
        )}
      </div>
      {showPreset && (
        <label className="setting-row">
          {t("presetLabel")}
          <select
            value={preset}
            disabled={!allowPreset}
            onChange={(e) => {
              setDraft(undefined);
              change({ ...choice, preset: e.target.value as ThemePreset });
            }}
          >
            {(Object.keys(labels) as ThemePreset[]).map((key) => (
              <option key={key} value={key}>
                {t(labels[key])}
              </option>
            ))}
          </select>
        </label>
      )}
      {showColor && (
        <>
          <div className="tone-row">
            <span>{t("primaryColor")}</span>
            <div className="tone-input" dir="ltr">
              <input
                aria-label={t("primaryColor")}
                disabled={!allowColor}
                type="color"
                form={detached}
                value={validColor(primary) ? primary : "#254fd5"}
                onChange={(e) => update(e.target.value)}
              />
              <input
                aria-label={t("hexColor")}
                disabled={!allowColor}
                type="text"
                form={detached}
                spellCheck={false}
                autoComplete="off"
                placeholder="#254fd5"
                value={draft ?? primary}
                aria-invalid={draft !== undefined}
                aria-describedby={draft === undefined ? undefined : error}
                onChange={(e) => update(e.target.value)}
                onKeyDown={(e) => {
                  if (draft !== undefined && e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    setDraft(undefined);
                  }
                }}
              />
            </div>
          </div>
          {draft !== undefined && (
            <span role="alert" id={error}>
              {t("hexError")}
            </span>
          )}
        </>
      )}
      <div className="tone-previews">
        {(["light", "dark"] as const).map((scheme) => {
          const dark = scheme === "dark";
          const palette = dark ? { ...theme, ...theme?.dark } : theme;
          const accent =
            palette?.primaryColor ?? (dark ? "#a5bdff" : "#254fd5");
          const surface = palette?.surface ?? (dark ? "#1c202b" : "#f7f8fb");
          const ink = palette?.foreground ?? (dark ? "#f2f5fc" : "#1a1d26");
          return (
            <div
              key={scheme}
              className="tone-preview"
              style={{ background: surface, color: ink }}
            >
              <strong>{t(scheme)}</strong>
              <span
                style={{
                  color: accent,
                  background:
                    palette?.selection ?? (dark ? "#25365b" : "#e9efff"),
                  borderRadius: theme?.borderRadius ?? 7,
                }}
              >
                <Files />
                {t("root")}
              </span>
              <span
                style={{
                  color: palette?.onPrimary ?? (dark ? "#111933" : "white"),
                  background: fill ?? accent,
                  borderRadius: theme?.borderRadius ?? 7,
                }}
              >
                <Upload />
                {t("upload")}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
