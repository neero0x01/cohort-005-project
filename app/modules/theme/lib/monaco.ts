import type { editor } from "monaco-editor";
import { themeTokens, type ThemeMode } from "./palette";

export const MONACO_DARK_THEME = "cadence-dark";
export const MONACO_LIGHT_THEME = "cadence-light";

/**
 * The theme name the Monaco editor should wear right now. The app theme is
 * the person's pick; Monaco just follows it.
 */
export function monacoThemeName(isDark: boolean): string {
  return isDark ? MONACO_DARK_THEME : MONACO_LIGHT_THEME;
}

const OKLCH_PATTERN =
  /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)%)?\s*\)$/;

function linearToSrgb(channel: number): number {
  const value =
    channel <= 0.0031308
      ? 12.92 * channel
      : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, value)) * 255);
}

function byte(channel: number): string {
  return linearToSrgb(channel).toString(16).padStart(2, "0");
}

/**
 * `themeTokens` speaks oklch; Monaco's `defineTheme` only parses hex. Anything
 * that is not an `oklch(...)` string passes through untouched.
 */
export function oklchToHex(token: string): string {
  const match = OKLCH_PATTERN.exec(token.trim());
  if (!match) return token;
  const [, lightness, chroma, hue, alpha] = match;
  const a = Number(chroma) * Math.cos((Number(hue) * Math.PI) / 180);
  const b = Number(chroma) * Math.sin((Number(hue) * Math.PI) / 180);
  const l = Number(lightness);

  const lPrime = l + 0.3963377774 * a + 0.2158037573 * b;
  const mPrime = l - 0.1055613458 * a - 0.0638541728 * b;
  const sPrime = l - 0.0894841775 * a - 1.291485548 * b;
  const l3 = lPrime ** 3;
  const m3 = mPrime ** 3;
  const s3 = sPrime ** 3;

  const r = 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const g = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const blue = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

  const alphaByte =
    alpha === undefined
      ? ""
      : Math.round(Math.min(1, Math.max(0, Number(alpha) / 100)) * 255)
          .toString(16)
          .padStart(2, "0");

  return `#${byte(r)}${byte(g)}${byte(blue)}${alphaByte}`;
}

function token(mode: ThemeMode, name: string): string {
  return oklchToHex(themeTokens[mode][name]);
}

function editorColors(mode: ThemeMode): Record<string, string> {
  return {
    "editor.background": token(mode, "card"),
    "editor.foreground": token(mode, "card-foreground"),
    "editorLineNumber.foreground": token(mode, "muted-foreground"),
    "editorLineNumber.activeForeground": token(mode, "card-foreground"),
    "editor.selectionBackground": token(mode, "muted"),
    "editor.lineHighlightBackground": token(mode, "background"),
    "editorCursor.foreground": token(mode, "card-foreground"),
    "editorWidget.background": token(mode, "popover"),
    "editorWidget.border": token(mode, "border"),
    "input.background": token(mode, "card"),
    "input.border": token(mode, "input"),
    focusBorder: token(mode, "ring"),
  };
}

/**
 * The slice of the `monaco` namespace the editor hands to `beforeMount` —
 * narrow so a test can stub it without standing up the real Monaco.
 */
export type MonacoThemeHost = {
  editor: {
    defineTheme(name: string, theme: editor.IStandaloneThemeData): void;
  };
};

/**
 * Registers `cadence-dark` and `cadence-light`, both coloured from
 * `themeTokens` so the editor chrome matches the surrounding page instead of
 * sitting beside it. Call before the editor mounts; switching after mount is
 * `monaco.editor.setTheme` driven by the `theme` prop.
 */
export function defineMonacoThemes(monaco: MonacoThemeHost): void {
  monaco.editor.defineTheme(MONACO_DARK_THEME, {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: editorColors("dark"),
  });
  monaco.editor.defineTheme(MONACO_LIGHT_THEME, {
    base: "vs",
    inherit: true,
    rules: [],
    colors: editorColors("light"),
  });
}
