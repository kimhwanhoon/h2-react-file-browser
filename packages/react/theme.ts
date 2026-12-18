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
