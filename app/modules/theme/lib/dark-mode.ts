import { useCallback, useEffect, useState } from "react";

export const THEME_STORAGE_KEY = "cadence-theme";

export function isDarkMode(stored: string | null): boolean {
  return stored === "dark";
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

/** Dark-mode state synced with the `<html>` class and localStorage. */
export function useDarkMode(): {
  isDark: boolean;
  toggleDarkMode: () => void;
} {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleDarkMode = useCallback(() => {
    setIsDark((previous) => {
      const next = !previous;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
      } catch {}
      return next;
    });
  }, []);

  return { isDark, toggleDarkMode };
}
