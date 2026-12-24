import { describe, expect, it, vi } from "vitest";
import type { editor } from "monaco-editor";
import {
  defineMonacoThemes,
  MONACO_DARK_THEME,
  MONACO_LIGHT_THEME,
  monacoThemeName,
  oklchToHex,
} from "../monaco";
import { themeTokens } from "../index";

describe("monacoThemeName", () => {
  it("follows the app mode", () => {
    expect(monacoThemeName(true)).toBe(MONACO_DARK_THEME);
    expect(monacoThemeName(false)).toBe(MONACO_LIGHT_THEME);
  });
});

describe("oklchToHex", () => {
  it("converts black and white exactly", () => {
    expect(oklchToHex("oklch(0 0 0)")).toBe("#000000");
    expect(oklchToHex("oklch(1 0 0)")).toBe("#ffffff");
  });

  it("converts a chromatic token", () => {
    expect(oklchToHex("oklch(0.6 0.14 190)")).toBe("#009993");
    expect(oklchToHex("oklch(0.78 0.14 190)")).toBe("#00d3cb");
    expect(oklchToHex("oklch(0.5 0.2 30)")).toBe("#ba0d01");
  });

  it("appends the alpha as a hex byte", () => {
    expect(oklchToHex("oklch(1 0 0 / 12%)")).toBe("#ffffff1f");
    // A single-digit alpha still renders as two characters.
    expect(oklchToHex("oklch(1 0 0 / 3%)")).toBe("#ffffff08");
  });

  it("ignores surrounding and trailing whitespace", () => {
    expect(oklchToHex("  oklch(0 0 0 )  ")).toBe("#000000");
  });

  it("leaves a non-oklch value alone", () => {
    expect(oklchToHex("#a1b2c3")).toBe("#a1b2c3");
    expect(oklchToHex("oklch(0 0 0x)")).toBe("oklch(0 0 0x)");
  });
});

describe("defineMonacoThemes", () => {
  function definedThemes() {
    const themes = new Map<string, editor.IStandaloneThemeData>();
    defineMonacoThemes({
      editor: {
        defineTheme: vi.fn((name, theme) => {
          themes.set(name, theme);
        }),
      },
    });
    return themes;
  }

  it("registers both cadence themes on the right bases", () => {
    const themes = definedThemes();
    expect(themes.get(MONACO_DARK_THEME)).toMatchObject({
      base: "vs-dark",
      inherit: true,
      rules: [],
    });
    expect(themes.get(MONACO_LIGHT_THEME)).toMatchObject({
      base: "vs",
      inherit: true,
      rules: [],
    });
  });

  it("colours the editor background from the palette's card token", () => {
    const themes = definedThemes();
    expect(themes.get(MONACO_DARK_THEME)?.colors?.["editor.background"]).toBe(
      oklchToHex(themeTokens.dark.card)
    );
    expect(themes.get(MONACO_LIGHT_THEME)?.colors?.["editor.background"]).toBe(
      oklchToHex(themeTokens.light.card)
    );
    expect(oklchToHex(themeTokens.dark.card)).not.toBe(
      oklchToHex(themeTokens.light.card)
    );
  });
});
