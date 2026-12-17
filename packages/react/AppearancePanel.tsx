import { useEffect, useState } from "react";
import { Keyboard, Monitor, Moon, Sun, ArrowRight } from "lucide-react";
import { useDrive } from "./controller";
import { resolveAppearance, type Appearance } from "./appearance";

function useMedia(query: string) {
  const [matches, setMatches] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    const sync = () => setMatches(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [query]);
  return matches;
}
export function useAppearance(settings: Appearance) {
  return resolveAppearance(
    settings,
    useMedia("(prefers-color-scheme: dark)"),
    useMedia("(prefers-reduced-motion: reduce)"),
  );
}

export function AppearancePanel() {
  const { t, appearance, changeAppearance, show, showDemoInfo } = useDrive();
  return (
    <div className="preferences">
      <div role="group" aria-label={t("theme")} className="theme-options">
        {(["system", "light", "dark"] as const).map((theme) => {
          const Symbol = { system: Monitor, light: Sun, dark: Moon }[theme];
          return (
            <button
              key={theme}
              aria-pressed={appearance.theme === theme}
              onClick={() => changeAppearance({ ...appearance, theme })}
            >
              <Symbol />
              {t(theme)}
            </button>
          );
        })}
      </div>
      <label>
        <input
          type="checkbox"
          checked={appearance.reduceMotion}
          onChange={(e) =>
            changeAppearance({ ...appearance, reduceMotion: e.target.checked })
          }
        />
        {t("reduceMotion")}
      </label>
      <p>{t("motionHint")}</p>
      <button className="shortcut-link" onClick={() => show({ type: "help" })}>
        <Keyboard />
        {t(showDemoInfo ? "help" : "shortcuts")}
        <ArrowRight />
      </button>
    </div>
  );
}
