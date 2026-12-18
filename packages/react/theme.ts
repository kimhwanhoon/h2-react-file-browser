export interface ThemeColors {
  primaryColor?: string;
  onPrimary?: string;
  selection?: string;
  background?: string;
  surface?: string;
  foreground?: string;
  muted?: string;
  border?: string;
  hover?: string;
}
export interface BrowserTheme extends ThemeColors {
  preset?: ThemePreset;
  dark?: ThemeColors;
  fontFamily?: string;
  borderRadius?: number;
  density?: "standard" | "compact" | "comfortable";
  iconStyle?: "light" | "outline" | "bold";
}
export function themeStyle(
  theme: BrowserTheme | undefined,
  scheme: "light" | "dark",
) {
  if (!theme) return {};
  const palette = scheme === "dark" ? { ...theme, ...theme.dark } : theme;
  return {
    "--theme-accent": palette.primaryColor,
    "--theme-on-accent": palette.onPrimary,
    "--theme-light": palette.selection,
    "--theme-bg": palette.background,
    "--theme-tint": palette.surface,
    "--theme-ink": palette.foreground,
    "--theme-muted": palette.muted,
    "--theme-line": palette.border,
    "--theme-hover": palette.hover,
    "--theme-font": theme.fontFamily,
    "--theme-radius":
      theme.borderRadius === undefined
        ? undefined
        : Math.max(0, theme.borderRadius) + "px",
  };
}

export type ThemePreset =
  "default" | "minimal" | "corporate" | "soft" | "monochrome";
export const themePresets: Record<ThemePreset, BrowserTheme> = {
  default: {},
  minimal: {
    primaryColor: "#155e59",
    selection: "#e0f6f1",
    onPrimary: "#ffffff",
    surface: "#f6faf9",
    borderRadius: 5,
    iconStyle: "light",
    dark: {
      primaryColor: "#86e7cf",
      selection: "#113d38",
      onPrimary: "#122e29",
      surface: "#142727",
    },
  },
  corporate: {
    primaryColor: "#194a91",
    selection: "#dcecff",
    onPrimary: "#ffffff",
    surface: "#eff4fb",
    borderRadius: 4,
    density: "compact",
    iconStyle: "outline",
    dark: {
      primaryColor: "#a2cbff",
      selection: "#18355d",
      onPrimary: "#11294b",
      surface: "#172638",
    },
  },
  soft: {
    primaryColor: "#6743ad",
    selection: "#f0e9ff",
    onPrimary: "#ffffff",
    surface: "#f7f4ff",
    borderRadius: 18,
    density: "comfortable",
    dark: {
      primaryColor: "#d0baff",
      selection: "#3d2c60",
      onPrimary: "#281c40",
      surface: "#241e32",
    },
  },
  monochrome: {
    primaryColor: "#212121",
    selection: "#eaeaea",
    onPrimary: "#ffffff",
    surface: "#f6f6f6",
    borderRadius: 8,
    iconStyle: "bold",
    dark: {
      primaryColor: "#f3f3f3",
      selection: "#383838",
      onPrimary: "#161616",
      surface: "#222222",
    },
  },
};
export function resolveTheme(value?: ThemePreset | BrowserTheme) {
  if (!value) return;
  if (typeof value === "string") return themePresets[value];
  const base = themePresets[value.preset ?? "default"];
  return { ...base, ...value, dark: { ...base.dark, ...value.dark } };
}
