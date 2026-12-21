import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  isDarkMode,
  THEME_RADIUS,
  THEME_STORAGE_KEY,
  themeBootScript,
  themeName,
  themeTokens,
} from "../index";

function appCss(): string {
  return readFileSync(
    fileURLToPath(new URL("../../../app.css", import.meta.url)),
    "utf8"
  );
}

/** The declarations inside `:root { … }` or `.dark { … }`, as name → value. */
function cssBlock(selector: ":root" | ".dark"): Map<string, string> {
  const escaped = selector.replace(".", "\\.");
  const body = appCss().match(new RegExp(`${escaped}\\s*\\{([^}]+)\\}`))?.[1];
  const tokens = new Map<string, string>();
  for (const decl of body?.match(/--[\w-]+:\s*[^;]+;/g) ?? []) {
    const [name, ...rest] = decl.split(":");
    tokens.set(name.trim(), rest.join(":").replace(/;\s*$/, "").trim());
  }
  return tokens;
}

describe("themeTokens", () => {
  it("every light token appears in :root with the same value", () => {
    const root = cssBlock(":root");
    for (const [name, value] of Object.entries(themeTokens.light)) {
      expect(root.get(`--${name}`), `--${name}`).toBe(value);
    }
  });

  it("every dark token appears in .dark with the same value", () => {
    const dark = cssBlock(".dark");
    for (const [name, value] of Object.entries(themeTokens.dark)) {
      expect(dark.get(`--${name}`), `--${name}`).toBe(value);
    }
  });

  it("light and dark define the same set of tokens", () => {
    expect(Object.keys(themeTokens.dark).sort()).toEqual(
      Object.keys(themeTokens.light).sort()
    );
  });

  it("app.css --radius matches THEME_RADIUS", () => {
    expect(cssBlock(":root").get("--radius")).toBe(THEME_RADIUS);
  });
});

describe("bold palette", () => {
  // An oklch chroma at or above this reads as a colour, not a grey.
  const BOLD_CHROMA = 0.14;

  function chroma(value: string): number {
    const [, c] = value.match(/oklch\([\d.]+%?\s+([\d.]+)/) ?? [];
    return Number(c ?? 0);
  }

  const boldTokens = [
    "primary",
    "spark",
    "chart-1",
    "chart-2",
    "chart-3",
    "chart-4",
    "chart-5",
  ];

  it.each(boldTokens)("light --%s is a saturated colour", (name) => {
    expect(chroma(themeTokens.light[name])).toBeGreaterThanOrEqual(BOLD_CHROMA);
  });

  it.each(boldTokens)("dark --%s is a saturated colour", (name) => {
    expect(chroma(themeTokens.dark[name])).toBeGreaterThanOrEqual(BOLD_CHROMA);
  });

  it("the sidebar is dark ink even in light mode", () => {
    const [, lightness] =
      themeTokens.light.sidebar.match(/oklch\(([\d.]+)/) ?? [];
    expect(Number(lightness)).toBeLessThan(0.4);
  });
});

describe("teal and coral palette", () => {
  function hue(value: string): number {
    const [, h] = value.match(/oklch\([\d.]+%?\s+[\d.]+\s+([\d.]+)/) ?? [];
    return Number(h ?? 0);
  }

  // Teal sits around oklch hue 190; coral around hue 40.
  const tealTokens = ["primary", "ring", "chart-1", "sidebar-primary"];
  const coralTokens = ["secondary", "accent", "spark", "chart-2"];

  it.each(tealTokens)("light --%s is teal", (name) => {
    expect(hue(themeTokens.light[name])).toBeGreaterThanOrEqual(170);
    expect(hue(themeTokens.light[name])).toBeLessThanOrEqual(205);
  });

  it.each(tealTokens)("dark --%s is teal", (name) => {
    expect(hue(themeTokens.dark[name])).toBeGreaterThanOrEqual(170);
    expect(hue(themeTokens.dark[name])).toBeLessThanOrEqual(205);
  });

  it.each(coralTokens)("light --%s is coral", (name) => {
    expect(hue(themeTokens.light[name])).toBeGreaterThanOrEqual(25);
    expect(hue(themeTokens.light[name])).toBeLessThanOrEqual(55);
  });

  it.each(coralTokens)("dark --%s is coral", (name) => {
    expect(hue(themeTokens.dark[name])).toBeGreaterThanOrEqual(25);
    expect(hue(themeTokens.dark[name])).toBeLessThanOrEqual(55);
  });
});

describe("THEME_STORAGE_KEY", () => {
  it("is the key readers already have stored", () => {
    expect(THEME_STORAGE_KEY).toBe("cadence-theme");
  });
});

describe("isDarkMode", () => {
  it("is dark only when the stored value is 'dark'", () => {
    expect(isDarkMode("dark")).toBe(true);
    expect(isDarkMode("light")).toBe(false);
    expect(isDarkMode(null)).toBe(false);
  });
});

describe("themeName", () => {
  it("spells the mode the way localStorage and sonner expect", () => {
    expect(themeName(true)).toBe("dark");
    expect(themeName(false)).toBe("light");
  });
});

describe("themeBootScript", () => {
  it("reads the theme storage key and adds the dark class", () => {
    const script = themeBootScript();
    expect(script).toContain(THEME_STORAGE_KEY);
    expect(script).toContain("localStorage.getItem");
    expect(script).toContain("classList.add('dark')");
  });

  it("fails silently when storage is unavailable", () => {
    expect(themeBootScript()).toContain("catch");
  });
});
