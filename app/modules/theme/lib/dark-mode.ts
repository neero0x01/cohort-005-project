import { useSyncExternalStore } from "react";

export const THEME_STORAGE_KEY = "cadence-theme";

/**
 * What the person asked for. `"system"` follows the OS's
 * `prefers-color-scheme`; it is also what `null` (never chosen) means — the
 * OS gets first preference until the person picks a side.
 */
export type ThemePreference = "light" | "dark" | "system";

export function themePreference(stored: string | null): ThemePreference {
  return stored === "light" || stored === "dark" ? stored : "system";
}

/**
 * The mode a stored choice resolves to. A pinned light or dark wins over the
 * OS; system — or no choice at all — hands the decision to `systemDark`.
 */
export function isDarkMode(
  preference: string | null,
  systemDark: boolean
): boolean {
  return preference === "dark" || (preference !== "light" && systemDark);
}

/**
 * The inline script `app/root.tsx` runs before hydration so a returning dark
 * mode reader never sees a light-mode flash. It must stay dependency-free:
 * it runs as a string in the `<head>`, not as bundled code.
 *
 * The listeners keep a page with no mounted hook tracking the OS and other
 * tabs while the choice is system; they re-read storage so a pinned pick
 * still wins. The dark/light resolution mirrors `isDarkMode` — the script
 * can't import it, so keep them in step.
 */
export function themeBootScript(): string {
  return `(function() {
  try {
    var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    var apply = function() {
      var stored = localStorage.getItem('${THEME_STORAGE_KEY}');
      var dark = stored === 'dark' || (stored !== 'light' && mq !== null && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    if (mq !== null && mq.addEventListener) mq.addEventListener('change', apply);
    window.addEventListener('storage', function(e) {
      if (e.key === null || e.key === '${THEME_STORAGE_KEY}') apply();
    });
  } catch (e) {}
})();`;
}

function systemDarkQuery(): MediaQueryList | null {
  return typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
}

function applyPreference(preference: ThemePreference): void {
  document.documentElement.classList.toggle(
    "dark",
    isDarkMode(preference, systemDarkQuery()?.matches ?? false)
  );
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

function readPreference(): ThemePreference {
  try {
    return themePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

/**
 * Keeps the stored choice and the `<html>` class in agreement: subscribes a
 * reader, re-applies on OS and other-tab changes, and applies once up front
 * so a mount repairs a class the boot script never had the chance to set.
 */
function subscribePreference(onChange: () => void): () => void {
  const reapply = () => applyPreference(readPreference());
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      reapply();
      onChange();
    }
  };
  const query = systemDarkQuery();
  window.addEventListener("storage", onStorage);
  query?.addEventListener("change", reapply);
  reapply();
  return () => {
    window.removeEventListener("storage", onStorage);
    query?.removeEventListener("change", reapply);
  };
}

export function setThemePreference(preference: ThemePreference): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {}
  // A real `storage` event never fires in the tab that wrote; dispatching one
  // sends every mounted reader down the same path a second tab takes.
  window.dispatchEvent(new StorageEvent("storage", { key: THEME_STORAGE_KEY }));
}

export function useDarkMode(): {
  preference: ThemePreference;
  isDark: boolean;
  setThemePreference: (preference: ThemePreference) => void;
} {
  const isDark = useIsDark();
  const preference = useSyncExternalStore(
    subscribePreference,
    readPreference,
    (): ThemePreference => "system"
  );
  return { preference, isDark, setThemePreference };
}
