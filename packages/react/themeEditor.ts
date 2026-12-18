import { useState } from "react";
import {
  resolveTheme,
  themePresets,
  type BrowserTheme,
  type ThemePreset,
} from "./theme";

export interface ThemeChoice {
  preset?: ThemePreset;
  primaryColor?: string;
}
export interface ThemeEditorOptions {
  value?: ThemeChoice;
  onChange?: (value: ThemeChoice) => void;
  preset?: false | "locked";
  primaryColor?: false | "locked";
}

export function validColor(value: unknown): value is string {
  return typeof value === "string" && /^#[a-fA-F0-9]{6}$/.test(value);
}
export function readChoice(value: unknown): ThemeChoice {
  const choice: ThemeChoice = {};
  if (value && typeof value === "object") {
    if (
      "preset" in value &&
      typeof value.preset === "string" &&
      Object.hasOwn(themePresets, value.preset)
    )
      choice.preset = value.preset as ThemePreset;
    if ("primaryColor" in value && validColor(value.primaryColor))
      choice.primaryColor = value.primaryColor;
  }
  return choice;
}
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const x = luminance(a) + 0.05,
    y = luminance(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}
function mix(hex: string, end: number, ratio: number) {
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(hex.slice(i, i + 2), 16) * (1 - ratio) + end * ratio,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
// Keep the requested fill. Text and focus rings need contrast against the panel too.
function tones(value: string, dark: boolean) {
  const selection = mix(value, dark ? 22 : 255, dark ? 0.87 : 0.9);
  let primaryColor = value;
  const bg = dark ? "#1c202b" : "#f7f8fb";
  for (
    let step = 1;
    step <= 20 &&
    Math.min(contrast(primaryColor, selection), contrast(primaryColor, bg)) <
      4.6;
    step++
  ) {
    primaryColor = mix(value, dark ? 255 : 0, step / 20);
  }
  return {
    selection,
    primaryColor,
    onPrimary: contrast(value, "#ffffff") >= 4.5 ? "#ffffff" : "#000000",
  };
}

export function useThemeEditor(
  base: ThemePreset | BrowserTheme | undefined,
  option: boolean | ThemeEditorOptions | undefined,
  saved?: ThemeChoice,
) {
  const config = typeof option === "object" ? option : undefined;
  const controlled = config?.value !== undefined;
  const [local, set] = useState<ThemeChoice>(saved ?? {});
  const choice = readChoice(controlled ? config?.value : local);
  const locked = controlled && !config?.onChange;
  const allowPreset = !locked && config?.preset === undefined;
  const allowColor = !locked && config?.primaryColor === undefined;
  if (!controlled) {
    if (!allowPreset) delete choice.preset;
    if (!allowColor) delete choice.primaryColor;
  }
  const preset =
    (option && choice.preset) ||
    (typeof base === "string" ? base : base?.preset) ||
    "default";
  const theme = resolveTheme(
    option && choice.preset
      ? { ...(typeof base === "object" ? base : {}), preset }
      : base,
  );
  const fill = option ? choice.primaryColor : undefined;
  const result = fill
    ? {
        ...theme,
        ...tones(fill, false),
        dark: { ...theme?.dark, ...tones(fill, true) },
      }
    : theme;
  function change(next: ThemeChoice) {
    if (!option || locked) return;
    const checked = readChoice(next);
    if (!allowPreset && choice.preset) checked.preset = choice.preset;
    if (!allowColor && choice.primaryColor)
      checked.primaryColor = choice.primaryColor;
    if (!controlled) set(checked);
    config?.onChange?.(checked);
  }
  return {
    enabled: !!option,
    theme: result,
    fill,
    preset,
    choice,
    change,
    reset: () => change({}),
    allowPreset,
    allowColor,
    showPreset: config?.preset !== false,
    showColor: config?.primaryColor !== false,
    persisted:
      option && !controlled && (choice.primaryColor || choice.preset)
        ? choice
        : undefined,
  };
}
