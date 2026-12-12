import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { siteFontFamily, siteFontLinks } from "../index";

describe("siteFontLinks", () => {
  it("loads Nunito from Google Fonts", () => {
    const stylesheets = siteFontLinks().filter((l) => l.rel === "stylesheet");
    expect(stylesheets).toHaveLength(1);
    const url = new URL(stylesheets[0].href);
    expect(url.origin).toBe("https://fonts.googleapis.com");
    expect(url.searchParams.get("family")).toMatch(/^Nunito:/);
    expect(url.searchParams.get("display")).toBe("swap");
  });

  it("no longer loads Inter", () => {
    for (const link of siteFontLinks()) {
      expect(link.href).not.toContain("Inter");
    }
  });

  it("covers the full weight range, roman and italic", () => {
    const stylesheet = siteFontLinks().find((l) => l.rel === "stylesheet");
    const family = new URL(stylesheet?.href ?? "").searchParams.get("family");
    expect(family).toBe("Nunito:ital,wght@0,200..1000;1,200..1000");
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
  it("is Nunito", () => {
    expect(siteFontFamily).toBe("Nunito");
  });

  it("leads the --font-sans stack in app.css", () => {
    const css = readFileSync(
      fileURLToPath(new URL("../../../app.css", import.meta.url)),
      "utf8"
    );
    const stack = css.match(/--font-sans:\s*([^;]+);/)?.[1] ?? "";
    const first = stack.split(",")[0].trim().replace(/^"|"$/g, "");
    expect(first).toBe(siteFontFamily);
  });
});
