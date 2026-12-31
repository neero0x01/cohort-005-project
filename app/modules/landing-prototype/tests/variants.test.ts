import { describe, expect, it } from "vitest";
import {
  LANDING_VARIANT_NAMES,
  LANDING_VARIANT_OPTIONS,
  LANDING_VARIANT_PARAM,
  cycleOption,
  landingVariant,
  landingVariantClass,
} from "../index";

describe("LANDING_VARIANT_PARAM", () => {
  it("is the param the route reads and the switcher writes", () => {
    expect(LANDING_VARIANT_PARAM).toBe("variant");
  });
});

describe("landingVariant", () => {
  it.each(["raised", "pressed", "soft"] as const)(
    "resolves the %s variant",
    (param) => {
      expect(landingVariant(param)).toBe(param);
    }
  );

  it.each(["RAISED", "Soft", "raised ", " neon", ""])(
    "rejects %j as no variant",
    (param) => {
      expect(landingVariant(param)).toBeNull();
    }
  );

  it("treats a missing param as the baseline", () => {
    expect(landingVariant(null)).toBeNull();
  });
});

describe("landingVariantClass", () => {
  it("adds no scope class for the baseline", () => {
    expect(landingVariantClass(null)).toBe("");
  });

  it.each([
    ["raised", "lp-raised"],
    ["pressed", "lp-pressed"],
    ["soft", "lp-soft"],
  ] as const)("scopes %s under %s", (variant, scopeClass) => {
    expect(landingVariantClass(variant)).toBe(scopeClass);
  });
});

describe("cycleOption", () => {
  it("walks forward through every option and wraps to the baseline", () => {
    let current = cycleOption(LANDING_VARIANT_OPTIONS, null, 1);
    const seen = [current];
    while (current !== null) {
      current = cycleOption(LANDING_VARIANT_OPTIONS, current, 1);
      seen.push(current);
    }
    expect(seen).toEqual(["raised", "pressed", "soft", null]);
  });

  it("walks backward from the baseline to the last variant", () => {
    let current = cycleOption(LANDING_VARIANT_OPTIONS, null, -1);
    const seen = [current];
    while (current !== null) {
      current = cycleOption(LANDING_VARIANT_OPTIONS, current, -1);
      seen.push(current);
    }
    expect(seen).toEqual(["soft", "pressed", "raised", null]);
  });

  it("visits each option exactly once per lap", () => {
    expect(LANDING_VARIANT_OPTIONS.length).toBe(4);
    expect(new Set(LANDING_VARIANT_OPTIONS).size).toBe(4);
    expect(LANDING_VARIANT_OPTIONS[0]).toBeNull();
  });

  it("names every prototype variant", () => {
    for (const option of LANDING_VARIANT_OPTIONS) {
      if (option === null) continue;
      expect(LANDING_VARIANT_NAMES[option]).toBeTruthy();
    }
  });
});
