import type { NoteDraft } from "./draft";

export type NoteStatus =
  | { kind: "error"; message: string }
  | { kind: "unsaved" }
  | { kind: "saved"; updatedAt: string }
  | { kind: "none" };

/**
 * What the editor's status line says. A failed save outranks the draft's own
 * state — "Unsaved changes" would claim the save never happened; then the
 * draft's unsaved flag; then when the saved Note was last touched. Before the
 * first save there is nothing to say.
 */
export function describeNoteStatus(
  draft: NoteDraft,
  savedUpdatedAt: string | null,
  saveError: string | undefined
): NoteStatus {
  if (saveError) return { kind: "error", message: saveError };
  if (draft.unsaved) return { kind: "unsaved" };
  if (savedUpdatedAt) return { kind: "saved", updatedAt: savedUpdatedAt };
  return { kind: "none" };
}
