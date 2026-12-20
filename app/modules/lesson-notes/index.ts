import { describeDraft, type NoteDraft } from "./lib/draft";
import {
  describeNoteStatus as describeStatus,
  type NoteStatus,
} from "./lib/status";

export type { NoteDraft, NoteStatus };

/**
 * What the Note editor should show for what the Student has typed, given the
 * Note already saved for this lesson (or null if there is none).
 */
export function describeNoteDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  return describeDraft(draft, savedBody);
}

/**
 * What the editor's status line should say for a draft, given when the saved
 * Note was last updated (null if there is none) and an error from the last
 * save attempt, if it failed.
 */
export function describeNoteStatus(
  draft: NoteDraft,
  savedUpdatedAt: string | null,
  saveError: string | undefined
): NoteStatus {
  return describeStatus(draft, savedUpdatedAt, saveError);
}
