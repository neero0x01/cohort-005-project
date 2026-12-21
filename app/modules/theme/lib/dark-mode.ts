import { useCallback, useSyncExternalStore } from "react";

export const THEME_STORAGE_KEY = "cadence-theme";

export function isDarkMode(stored: string | null): boolean {
  return stored === "dark";
}

/** The `"dark" | "light"` spelling both localStorage and sonner's `theme` prop use. */
export function themeName(isDark: boolean): "dark" | "light" {
  return isDark ? "dark" : "light";
}

/**
 * The inline script `app/root.tsx` runs before hydration so a returning dark
 * mode reader never sees a light-mode flash. It must stay dependency-free:
 * it runs as a string in the `<head>`, not as bundled code.
 */
export function themeBootScript(): string {
  return `(function() {
  try {
    var theme = localStorage.getItem('${THEME_STORAGE_KEY}');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();`;
}

function readIsDark(): boolean {
  return document.documentElement.classList.contains("dark");
}

function subscribeIsDark(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

/**
 * The `<html>` class is the one place every reader can see the current mode,
 * so observing it keeps all callers in sync — a per-instance copy would go
 * stale for every reader except the one that toggled.
 */
export function useIsDark(): boolean {
  return useSyncExternalStore(subscribeIsDark, readIsDark, () => false);
}

export function useDarkMode(): {
  isDark: boolean;
  toggleDarkMode: () => void;
} {
  const isDark = useIsDark();

  const toggleDarkMode = useCallback(() => {
    const next = !readIsDark();
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeName(next));
    } catch {}
  }, []);

  return { isDark, toggleDarkMode };
}
