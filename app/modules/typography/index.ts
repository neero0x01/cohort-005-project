import {
  googleFontLinks,
  SITE_FONT_FAMILY,
  type FontLink,
} from "./lib/google-fonts";

export type { FontLink };

/** The family every page renders in; `--font-sans` in `app/app.css` leads with it. */
export const siteFontFamily = SITE_FONT_FAMILY;

/** The `<link>` descriptors that load the site font from Google Fonts. */
export function siteFontLinks(): FontLink[] {
  return googleFontLinks();
}
