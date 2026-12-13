/**
 * The design tokens behind `app/app.css`.
 *
 * `app.css` is what the browser reads; this map is what a test can read. The
 * module's tests assert the two agree, so a token has one documented value.
 *
 * The palette is built around two bold colours: an electric violet (`primary`)
 * and an amber `spark` used for small highlights. Everything else is a
 * violet-tinted neutral so the two bold colours carry the brand.
 */
export type ThemeMode = "light" | "dark";

export type ThemeTokens = Record<string, string>;

export const THEME_RADIUS = "0.75rem";

export const themeTokens: Record<ThemeMode, ThemeTokens> = {
  light: {
    background: "oklch(0.98 0.006 300)",
    foreground: "oklch(0.2 0.05 290)",
    card: "oklch(1 0 0)",
    "card-foreground": "oklch(0.2 0.05 290)",
    popover: "oklch(1 0 0)",
    "popover-foreground": "oklch(0.2 0.05 290)",
    primary: "oklch(0.5 0.25 280)",
    "primary-foreground": "oklch(0.98 0.01 290)",
    secondary: "oklch(0.93 0.035 290)",
    "secondary-foreground": "oklch(0.32 0.07 285)",
    muted: "oklch(0.955 0.015 295)",
    "muted-foreground": "oklch(0.48 0.045 290)",
    accent: "oklch(0.93 0.035 290)",
    "accent-foreground": "oklch(0.32 0.07 285)",
    spark: "oklch(0.78 0.17 75)",
    destructive: "oklch(0.577 0.245 27.325)",
    border: "oklch(0.9 0.025 295)",
    input: "oklch(0.9 0.025 295)",
    ring: "oklch(0.5 0.25 280)",
    "chart-1": "oklch(0.5 0.25 280)",
    "chart-2": "oklch(0.78 0.17 75)",
    "chart-3": "oklch(0.7 0.16 200)",
    "chart-4": "oklch(0.65 0.24 350)",
    "chart-5": "oklch(0.75 0.18 150)",
    sidebar: "oklch(0.22 0.05 290)",
    "sidebar-foreground": "oklch(0.95 0.015 290)",
    "sidebar-primary": "oklch(0.68 0.2 280)",
    "sidebar-primary-foreground": "oklch(0.18 0.04 290)",
    "sidebar-accent": "oklch(0.31 0.055 290)",
    "sidebar-accent-foreground": "oklch(0.97 0.01 290)",
    "sidebar-border": "oklch(1 0 0 / 10%)",
    "sidebar-ring": "oklch(0.68 0.2 280)",
  },
  dark: {
    background: "oklch(0.17 0.035 290)",
    foreground: "oklch(0.96 0.012 290)",
    card: "oklch(0.22 0.045 290)",
    "card-foreground": "oklch(0.96 0.012 290)",
    popover: "oklch(0.22 0.045 290)",
    "popover-foreground": "oklch(0.96 0.012 290)",
    primary: "oklch(0.7 0.2 280)",
    "primary-foreground": "oklch(0.17 0.035 290)",
    secondary: "oklch(0.28 0.05 290)",
    "secondary-foreground": "oklch(0.96 0.012 290)",
    muted: "oklch(0.26 0.045 290)",
    "muted-foreground": "oklch(0.7 0.04 290)",
    accent: "oklch(0.3 0.055 290)",
    "accent-foreground": "oklch(0.96 0.012 290)",
    spark: "oklch(0.82 0.16 80)",
    destructive: "oklch(0.704 0.191 22.216)",
    border: "oklch(1 0 0 / 12%)",
    input: "oklch(1 0 0 / 15%)",
    ring: "oklch(0.7 0.2 280)",
    "chart-1": "oklch(0.7 0.2 280)",
    "chart-2": "oklch(0.8 0.17 75)",
    "chart-3": "oklch(0.75 0.15 200)",
    "chart-4": "oklch(0.7 0.22 350)",
    "chart-5": "oklch(0.78 0.17 150)",
    sidebar: "oklch(0.13 0.03 290)",
    "sidebar-foreground": "oklch(0.96 0.012 290)",
    "sidebar-primary": "oklch(0.7 0.2 280)",
    "sidebar-primary-foreground": "oklch(0.13 0.03 290)",
    "sidebar-accent": "oklch(0.26 0.045 290)",
    "sidebar-accent-foreground": "oklch(0.96 0.012 290)",
    "sidebar-border": "oklch(1 0 0 / 10%)",
    "sidebar-ring": "oklch(0.7 0.2 280)",
  },
};
