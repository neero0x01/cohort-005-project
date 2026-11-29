import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraft = {
  length: number;
  max: number;
  overLimit: boolean;
  /** The draft differs from the saved Note. */
  unsaved: boolean;
  canSave: boolean;
};

// The save action trims the body before it checks or stores it, so every rule
// here judges the trimmed draft: trailing spaces are neither a change nor a
// character over the limit.
export function describeDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  const body = draft.trim();
  const overLimit = body.length > MAX_NOTE_LENGTH;
  const unsaved = body !== (savedBody ?? "");

  return {
    length: body.length,
    max: MAX_NOTE_LENGTH,
    overLimit,
    unsaved,
    canSave: unsaved && body.length > 0 && !overLimit,
  };
}
