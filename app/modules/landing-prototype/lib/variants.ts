import { z } from "zod";

/**
 * The `?variant=` values the landing-page neumorphism prototype answers to.
 * `null` is the baseline: no param, the design as it ships today.
 */
const variantSchema = z.enum(["raised", "pressed", "soft"]);

/** The search param the route and the switcher both read and write. */
export const LANDING_VARIANT_PARAM = "variant";

export type LandingVariant = z.infer<typeof variantSchema>;

/**
 * The order the prototype switcher cycles through, baseline first so
 * flipping forward from `?variant=soft` lands back on the real design.
 */
export const LANDING_VARIANT_OPTIONS: readonly (LandingVariant | null)[] = [
  null,
  ...variantSchema.options,
];

export const LANDING_VARIANT_NAMES: Record<LandingVariant, string> = {
  raised: "Extruded buttons",
  pressed: "Pressed-in surface",
  soft: "Full soft UI",
};

export function landingVariant(param: string | null): LandingVariant | null {
  const parsed = variantSchema.safeParse(param);
  return parsed.success ? parsed.data : null;
}

/**
 * The scope class the landing root carries while a variant is active. All
 * prototype styling in `app.css` hangs off `.lp-*` selectors, so the marker
 * classes in the markup are inert without it.
 */
export function landingVariantClass(variant: LandingVariant | null): string {
  return variant === null ? "" : `lp-${variant}`;
}

/** The option `direction` steps away from `current`, wrapping both ends. */
export function cycleOption(
  options: readonly (string | null)[],
  current: string | null,
  direction: 1 | -1
): string | null {
  const count = options.length;
  const index = options.indexOf(current);
  return options[(index + direction + count) % count] ?? null;
}
