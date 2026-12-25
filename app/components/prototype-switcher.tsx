import { useCallback, useEffect } from "react";
import { useSearchParams } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cycleOption } from "~/modules/landing-prototype";

type PrototypeSwitcherProps = {
  options: readonly (string | null)[];
  names: Record<string, string>;
  current: string | null;
  param?: string;
};

function useVariantHotkeys(
  options: readonly (string | null)[],
  current: string | null,
  select: (value: string | null) => void
) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, select, [contenteditable]")
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        select(cycleOption(options, current, -1));
      } else if (event.key === "ArrowRight") {
        select(cycleOption(options, current, 1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [options, current, select]);
}

function useParamSelect(param: string) {
  const [searchParams, setSearchParams] = useSearchParams();
  return useCallback(
    (value: string | null) => {
      const next = new URLSearchParams(searchParams);
      if (value === null) {
        next.delete(param);
      } else {
        next.set(param, value);
      }
      setSearchParams(next, { replace: true, preventScrollReset: true });
    },
    [searchParams, setSearchParams, param]
  );
}

/**
 * Throwaway variant switcher for the landing-page prototypes: a floating bar
 * that cycles `?variant=` so the prototypes can be compared in the browser.
 * Dev-only — mount it behind `import.meta.env.DEV`, like the rest of the dev
 * UI; nothing here is safe to mount in a production build.
 */
export function PrototypeSwitcher({
  options,
  names,
  current,
  param = "variant",
}: PrototypeSwitcherProps) {
  const select = useParamSelect(param);

  useVariantHotkeys(options, current, select);

  const label =
    current === null ? "original" : `${current} (${names[current] ?? current})`;

  return (
    <div
      role="toolbar"
      aria-label="Prototype variant"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-foreground px-2 py-1 text-background shadow-xl"
    >
      <button
        type="button"
        aria-label="Previous variant"
        onClick={() => select(cycleOption(options, current, -1))}
        className="rounded-full p-1 transition-colors hover:bg-background/20"
      >
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-36 text-center text-xs font-semibold">
        {label}
      </span>
      <button
        type="button"
        aria-label="Next variant"
        onClick={() => select(cycleOption(options, current, 1))}
        className="rounded-full p-1 transition-colors hover:bg-background/20"
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
