// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_STORAGE_KEY, useDarkMode, useIsDark } from "../index";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let mounted: boolean;

beforeEach(() => {
  document.documentElement.classList.remove("dark");
  localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  mounted = false;
});

afterEach(() => {
  if (mounted) act(() => root.unmount());
  container.remove();
});

function IsDarkProbe() {
  return <output>{useIsDark() ? "dark" : "light"}</output>;
}

function DarkModeProbe() {
  const { isDark, toggleDarkMode } = useDarkMode();
  return (
    <div>
      <output>{isDark ? "dark" : "light"}</output>
      <button type="button" onClick={toggleDarkMode}>
        toggle
      </button>
    </div>
  );
}

async function render(node: React.ReactNode) {
  mounted = true;
  await act(async () => root.render(node));
}

describe("useIsDark", () => {
  it("is light while the html element has no dark class", async () => {
    await render(<IsDarkProbe />);
    expect(container.textContent).toBe("light");
  });

  it("is dark when the html element carries the dark class", async () => {
    document.documentElement.classList.add("dark");
    await render(<IsDarkProbe />);
    expect(container.textContent).toBe("dark");
  });

  it("follows the class when another caller toggles it", async () => {
    await render(<IsDarkProbe />);
    await act(async () => document.documentElement.classList.add("dark"));
    expect(container.textContent).toBe("dark");
    await act(async () => document.documentElement.classList.remove("dark"));
    expect(container.textContent).toBe("light");
  });

  it("ships a light snapshot in the server html — the server never sees the stored choice", () => {
    function RawProbe() {
      return <output>{String(useIsDark())}</output>;
    }
    document.documentElement.classList.add("dark");
    expect(renderToString(<RawProbe />)).toContain("false");
  });

  it("stops observing the html class once unmounted", async () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect");
    await render(<IsDarkProbe />);
    act(() => root.unmount());
    mounted = false;
    expect(disconnect).toHaveBeenCalled();
    disconnect.mockRestore();
  });
});

describe("useDarkMode", () => {
  it("toggleDarkMode flips the html class and remembers the choice", async () => {
    await render(<DarkModeProbe />);
    const toggle = container.querySelector("button");
    if (!toggle) throw new Error("toggle button missing");

    await act(async () => toggle.click());
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(container.querySelector("output")?.textContent).toBe("dark");

    await act(async () => toggle.click());
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(container.querySelector("output")?.textContent).toBe("light");
  });

  it("every reader sees a toggle made through another hook instance", async () => {
    await render(
      <>
        <DarkModeProbe />
        <IsDarkProbe />
      </>
    );
    const toggle = container.querySelector("button");
    if (!toggle) throw new Error("toggle button missing");

    await act(async () => toggle.click());
    const readings = [...container.querySelectorAll("output")].map(
      (o) => o.textContent
    );
    expect(readings).toEqual(["dark", "dark"]);
  });
});
