/**
 * The design tokens behind `app/app.css`.
 *
 * `app.css` is what the browser reads; this map is what a test can read. The
 * module's tests assert the two agree, so a token has one documented value.
 *
 * The palette is built around two bold colours: a deep teal (`primary`)
 * and a coral used for small highlights and secondary surfaces. Everything
 * else is a teal-tinted neutral so the two bold colours carry the brand.
 */
export type ThemeMode = "light" | "dark";

export type ThemeTokens = Record<string, string>;

export const THEME_RADIUS = "0.75rem";

export const themeTokens: Record<ThemeMode, ThemeTokens> = {
  light: {
    background: "oklch(0.98 0.006 200)",
    foreground: "oklch(0.2 0.05 200)",
    card: "oklch(1 0 0)",
    "card-foreground": "oklch(0.2 0.05 200)",
    popover: "oklch(1 0 0)",
    "popover-foreground": "oklch(0.2 0.05 200)",
    primary: "oklch(0.6 0.14 190)",
    "primary-foreground": "oklch(0.98 0.01 200)",
    secondary: "oklch(0.93 0.05 40)",
    "secondary-foreground": "oklch(0.38 0.09 40)",
    muted: "oklch(0.955 0.015 200)",
    "muted-foreground": "oklch(0.48 0.045 200)",
    accent: "oklch(0.93 0.05 40)",
    "accent-foreground": "oklch(0.38 0.09 40)",
    spark: "oklch(0.72 0.17 40)",
    destructive: "oklch(0.577 0.245 27.325)",
    border: "oklch(0.9 0.025 200)",
    input: "oklch(0.9 0.025 200)",
    ring: "oklch(0.6 0.14 190)",
    "chart-1": "oklch(0.6 0.14 190)",
    "chart-2": "oklch(0.72 0.17 40)",
    "chart-3": "oklch(0.7 0.16 200)",
    "chart-4": "oklch(0.65 0.24 350)",
    "chart-5": "oklch(0.75 0.18 150)",
    sidebar: "oklch(0.22 0.05 200)",
    "sidebar-foreground": "oklch(0.95 0.015 200)",
    "sidebar-primary": "oklch(0.72 0.14 190)",
    "sidebar-primary-foreground": "oklch(0.18 0.04 200)",
    "sidebar-accent": "oklch(0.31 0.055 200)",
    "sidebar-accent-foreground": "oklch(0.97 0.01 200)",
    "sidebar-border": "oklch(1 0 0 / 10%)",
    "sidebar-ring": "oklch(0.72 0.14 190)",
  },
  dark: {
    background: "oklch(0.17 0.035 200)",
    foreground: "oklch(0.96 0.012 200)",
    card: "oklch(0.22 0.045 200)",
    "card-foreground": "oklch(0.96 0.012 200)",
    popover: "oklch(0.22 0.045 200)",
    "popover-foreground": "oklch(0.96 0.012 200)",
    primary: "oklch(0.78 0.14 190)",
    "primary-foreground": "oklch(0.17 0.035 200)",
    secondary: "oklch(0.32 0.06 40)",
    "secondary-foreground": "oklch(0.92 0.05 40)",
    muted: "oklch(0.26 0.045 200)",
    "muted-foreground": "oklch(0.7 0.04 200)",
    accent: "oklch(0.32 0.06 40)",
    "accent-foreground": "oklch(0.92 0.05 40)",
    spark: "oklch(0.78 0.16 45)",
    destructive: "oklch(0.704 0.191 22.216)",
    border: "oklch(1 0 0 / 12%)",
    input: "oklch(1 0 0 / 15%)",
    ring: "oklch(0.78 0.14 190)",
    "chart-1": "oklch(0.78 0.14 190)",
    "chart-2": "oklch(0.78 0.16 45)",
    "chart-3": "oklch(0.75 0.15 200)",
    "chart-4": "oklch(0.7 0.22 350)",
    "chart-5": "oklch(0.78 0.17 150)",
    sidebar: "oklch(0.13 0.03 200)",
    "sidebar-foreground": "oklch(0.96 0.012 200)",
    "sidebar-primary": "oklch(0.78 0.14 190)",
    "sidebar-primary-foreground": "oklch(0.13 0.03 200)",
    "sidebar-accent": "oklch(0.26 0.045 200)",
    "sidebar-accent-foreground": "oklch(0.96 0.012 200)",
    "sidebar-border": "oklch(1 0 0 / 10%)",
    "sidebar-ring": "oklch(0.78 0.14 190)",
  },
};
