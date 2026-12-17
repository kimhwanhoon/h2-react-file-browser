export interface Appearance {
  theme: "system" | "light" | "dark";
  reduceMotion: boolean;
}
export function resolveAppearance(
  settings: Appearance,
  dark: boolean,
  reduce: boolean,
) {
  return {
    theme:
      settings.theme === "system" ? (dark ? "dark" : "light") : settings.theme,
    reduceMotion: settings.reduceMotion || reduce,
  };
}
