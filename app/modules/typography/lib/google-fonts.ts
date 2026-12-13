export type FontLink = {
  rel: "preconnect" | "stylesheet";
  href: string;
  crossOrigin?: "anonymous";
};

export const SITE_FONT_FAMILY = "Archivo";
export const DISPLAY_FONT_FAMILY = "Bricolage Grotesque";

// Archivo is a variable font: one request covers every weight from 100 to 900
// in roman and italic, so Tailwind's font-* utilities all have a real face.
// Bricolage Grotesque is the display face for headings; it is variable too,
// with an optical-size axis, so large sizes draw tighter than small ones.
// Google Fonts serves both families in a single stylesheet request.
const SITE_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,100..900;1,100..900&family=Bricolage+Grotesque:opsz,wght@12..96,200..800&display=swap";

export function googleFontLinks(): FontLink[] {
  return [
    { rel: "preconnect", href: "https://fonts.googleapis.com" },
    {
      rel: "preconnect",
      href: "https://fonts.gstatic.com",
      crossOrigin: "anonymous",
    },
    { rel: "stylesheet", href: SITE_STYLESHEET },
  ];
}
