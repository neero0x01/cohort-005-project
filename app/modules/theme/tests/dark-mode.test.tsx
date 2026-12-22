// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  setThemePreference,
  THEME_STORAGE_KEY,
  themeBootScript,
  useDarkMode,
  useIsDark,
} from "../dark-mode";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let mounted: boolean;
let restoreMatchMedia: (() => void) | null = null;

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
  restoreMatchMedia?.();
  restoreMatchMedia = null;
  vi.unstubAllGlobals();
});

/** A `window.matchMedia` stand-in the test can flip at will. */
function stubSystemTheme(initialDark: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: initialDark,
    media: "(prefers-color-scheme: dark)",
    addEventListener(type: string, listener: () => void) {
      if (type === "change") listeners.add(listener);
    },
    removeEventListener(type: string, listener: () => void) {
      if (type === "change") listeners.delete(listener);
    },
  };
  const original = window.matchMedia;
  window.matchMedia = (media: string) =>
    (media === "(prefers-color-scheme: dark)"
      ? query
      : { ...query, matches: false, media }) as MediaQueryList;
  restoreMatchMedia = () => {
    window.matchMedia = original;
  };
  return {
    listenerCount: () => listeners.size,
    setSystemDark(dark: boolean) {
      query.matches = dark;
      for (const listener of [...listeners]) listener();
    },
  };
}

function stubNoMatchMedia() {
  const original = window.matchMedia;
  window.matchMedia = undefined as unknown as typeof window.matchMedia;
  restoreMatchMedia = () => {
    window.matchMedia = original;
  };
}

function IsDarkProbe() {
  return <output>{useIsDark() ? "dark" : "light"}</output>;
}

function DarkModeProbe() {
  const { preference, isDark, setThemePreference } = useDarkMode();
  return (
    <div>
      <output>{`${preference}:${isDark ? "dark" : "light"}`}</output>
      <button type="button" onClick={() => setThemePreference("dark")}>
        go dark
      </button>
    </div>
  );
}

async function render(node: React.ReactNode) {
  mounted = true;
  await act(async () => root.render(node));
}

function storageEvent(key: string | null) {
  const event = new Event("storage");
  Object.assign(event, { key });
  window.dispatchEvent(event);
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
  it("reports system when nothing has been chosen", async () => {
    stubSystemTheme(false);
    await render(<DarkModeProbe />);
    expect(container.textContent).toContain("system:light");
  });

  it("follows a dark OS out of the box — system gets first preference", async () => {
    stubSystemTheme(true);
    await render(<DarkModeProbe />);
    expect(container.textContent).toContain("system:dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("setThemePreference pins a pick and remembers it", async () => {
    stubSystemTheme(true);
    await render(<DarkModeProbe />);

    await act(async () => setThemePreference("light"));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(container.textContent).toContain("light:light");

    await act(async () => setThemePreference("dark"));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(container.textContent).toContain("dark:dark");
  });

  it("a system choice tracks the OS while a reader is mounted", async () => {
    const system = stubSystemTheme(false);
    await render(<DarkModeProbe />);

    await act(async () => system.setSystemDark(true));
    expect(container.textContent).toContain("system:dark");

    await act(async () => system.setSystemDark(false));
    expect(container.textContent).toContain("system:light");
  });

  it("a pinned pick ignores the OS flipping underneath it", async () => {
    const system = stubSystemTheme(false);
    await render(<DarkModeProbe />);
    await act(async () => setThemePreference("dark"));

    await act(async () => system.setSystemDark(true));
    await act(async () => system.setSystemDark(false));
    expect(container.textContent).toContain("dark:dark");
  });

  it("a choice made through one hook instance reaches the others", async () => {
    await render(
      <>
        <DarkModeProbe />
        <IsDarkProbe />
      </>
    );
    const button = container.querySelector("button");
    if (!button) throw new Error("pick button missing");

    await act(async () => button.click());
    const readings = [...container.querySelectorAll("output")].map(
      (output) => output.textContent
    );
    expect(readings).toEqual(["dark:dark", "dark"]);
  });

  it("a theme change in another tab applies here too", async () => {
    await render(<DarkModeProbe />);
    await act(async () => {
      localStorage.setItem(THEME_STORAGE_KEY, "dark");
      storageEvent(THEME_STORAGE_KEY);
    });
    expect(container.textContent).toContain("dark:dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("updates the label for a pick that keeps the resolved mode", async () => {
    stubSystemTheme(false);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    await render(<DarkModeProbe />);

    await act(async () => setThemePreference("system"));
    expect(container.textContent).toContain("system:light");
  });

  it("a storage change that keeps the resolved mode still updates the label", async () => {
    stubSystemTheme(false);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    await render(<DarkModeProbe />);
    await act(async () => {
      localStorage.setItem(THEME_STORAGE_KEY, "system");
      storageEvent(THEME_STORAGE_KEY);
    });
    expect(container.textContent).toContain("system:light");
  });

  it("another tab clearing storage reverts to system", async () => {
    stubSystemTheme(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    await render(<DarkModeProbe />);
    await act(async () => {
      localStorage.clear();
      storageEvent(null);
    });
    expect(container.textContent).toContain("system:dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("ignores storage events for other keys", async () => {
    stubSystemTheme(true);
    await render(<DarkModeProbe />);
    await act(async () => {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("cadence-unrelated", "dark");
      storageEvent("cadence-unrelated");
    });
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("ships a system snapshot in the server html — the server never sees the stored choice", () => {
    function RawProbe() {
      return <output>{useDarkMode().preference}</output>;
    }
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(renderToString(<RawProbe />)).toContain("system");
  });

  it("stops listening for OS changes once unmounted", async () => {
    const system = stubSystemTheme(false);
    await render(<DarkModeProbe />);
    act(() => root.unmount());
    mounted = false;
    expect(system.listenerCount()).toBe(0);
  });

  it("drops its storage listener once unmounted", async () => {
    const removeEventListener = vi.spyOn(window, "removeEventListener");
    await render(<DarkModeProbe />);
    act(() => root.unmount());
    mounted = false;
    expect(removeEventListener).toHaveBeenCalledWith(
      "storage",
      expect.any(Function)
    );
    removeEventListener.mockRestore();
  });

  it("resolves system to light where matchMedia is missing", async () => {
    stubNoMatchMedia();
    await render(<DarkModeProbe />);
    expect(container.textContent).toContain("system:light");
  });

  it("reads system when storage itself throws", async () => {
    vi.stubGlobal("localStorage", {
      getItem() {
        throw new Error("denied");
      },
      setItem() {
        throw new Error("denied");
      },
    });
    stubSystemTheme(false);
    await render(<DarkModeProbe />);
    expect(container.textContent).toContain("system:light");
  });
});

describe("themeBootScript", () => {
  function boot() {
    new Function(themeBootScript())();
  }

  it("a dark OS with no stored choice boots dark", () => {
    const system = stubSystemTheme(true);
    boot();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(system.listenerCount()).toBe(1);
  });

  it("a light OS with no stored choice boots light", () => {
    stubSystemTheme(false);
    boot();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("keeps following the OS while the choice stays on system", () => {
    const system = stubSystemTheme(false);
    boot();
    system.setSystemDark(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    system.setSystemDark(false);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("a stored pick wins over the OS, at boot and after", () => {
    const system = stubSystemTheme(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    boot();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    system.setSystemDark(false);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("stored dark stays dark on a light OS", () => {
    stubSystemTheme(false);
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    boot();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
