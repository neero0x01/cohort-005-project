import { useSearchParams } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  cycleOption,
  LANDING_VARIANT_PARAM,
} from "~/modules/landing-prototype";

type PrototypeSwitcherProps = {
  options: readonly (string | null)[];
  names: Record<string, string>;
  current: string | null;
};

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
}: PrototypeSwitcherProps) {
  const [searchParams, setSearchParams] = useSearchParams();

  function select(value: string | null) {
    const next = new URLSearchParams(searchParams);
    if (value === null) {
      next.delete(LANDING_VARIANT_PARAM);
    } else {
      next.set(LANDING_VARIANT_PARAM, value);
    }
    setSearchParams(next, { replace: true, preventScrollReset: true });
  }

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
