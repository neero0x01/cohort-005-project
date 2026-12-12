export type FontLink = {
  rel: "preconnect" | "stylesheet";
  href: string;
  crossOrigin?: "anonymous";
};

export const SITE_FONT_FAMILY = "Nunito";

// Nunito is a variable font: one request covers every weight from 200 to 1000,
// in roman and italic, so Tailwind's font-* utilities all have a real face.
const NUNITO_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Nunito:ital,wght@0,200..1000;1,200..1000&display=swap";

export function googleFontLinks(): FontLink[] {
  return [
    { rel: "preconnect", href: "https://fonts.googleapis.com" },
    {
      rel: "preconnect",
      href: "https://fonts.gstatic.com",
      crossOrigin: "anonymous",
    },
    { rel: "stylesheet", href: NUNITO_STYLESHEET },
  ];
}
