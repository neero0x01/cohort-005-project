import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { displayFontFamily, siteFontFamily, siteFontLinks } from "../index";

function appCss(): string {
  return readFileSync(
    fileURLToPath(new URL("../../../app.css", import.meta.url)),
    "utf8"
  );
}

function themeVar(name: string): string {
  return appCss().match(new RegExp(`${name}:\\s*([^;]+);`))?.[1] ?? "";
}

describe("siteFontLinks", () => {
  it("loads Archivo and Bricolage Grotesque from Google Fonts", () => {
    const stylesheets = siteFontLinks().filter((l) => l.rel === "stylesheet");
    expect(stylesheets).toHaveLength(1);
    const url = new URL(stylesheets[0].href);
    expect(url.origin).toBe("https://fonts.googleapis.com");
    const families = url.searchParams.getAll("family");
    expect(families).toContain("Archivo:ital,wght@0,100..900;1,100..900");
    expect(families).toContain("Bricolage Grotesque:opsz,wght@12..96,200..800");
    expect(url.searchParams.get("display")).toBe("swap");
  });

  it("no longer loads Nunito", () => {
    for (const link of siteFontLinks()) {
      expect(link.href).not.toContain("Nunito");
    }
  });

  it("body font covers the full weight range, roman and italic", () => {
    const stylesheet = siteFontLinks().find((l) => l.rel === "stylesheet");
    const families = new URL(stylesheet?.href ?? "").searchParams.getAll(
      "family"
    );
    expect(families).toContain("Archivo:ital,wght@0,100..900;1,100..900");
  });

  it("display font is variable so headings render at display sizes", () => {
    const stylesheet = siteFontLinks().find((l) => l.rel === "stylesheet");
    const families = new URL(stylesheet?.href ?? "").searchParams.getAll(
      "family"
    );
    const display = families.find((f) => f.startsWith("Bricolage Grotesque:"));
    expect(display).toContain("opsz");
    expect(display).toContain("200..800");
  });

  it("preconnects to both Google Fonts origins, font files cross-origin", () => {
    const preconnects = siteFontLinks().filter((l) => l.rel === "preconnect");
    expect(preconnects).toEqual([
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
    ]);
  });
});

describe("siteFontFamily", () => {
  it("is Archivo", () => {
    expect(siteFontFamily).toBe("Archivo");
  });

  it("leads the --font-sans stack in app.css", () => {
    const stack = themeVar("--font-sans");
    const first = stack.split(",")[0].trim().replace(/^"|"$/g, "");
    expect(first).toBe(siteFontFamily);
  });
});

describe("displayFontFamily", () => {
  it("is Bricolage Grotesque", () => {
    expect(displayFontFamily).toBe("Bricolage Grotesque");
  });

  it("leads the --font-display stack in app.css", () => {
    const stack = themeVar("--font-display");
    const first = stack.split(",")[0].trim().replace(/^"|"$/g, "");
    expect(first).toBe(displayFontFamily);
  });
});
