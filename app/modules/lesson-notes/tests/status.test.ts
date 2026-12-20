import { describe, it, expect } from "vitest";
import { describeNoteDraft, describeNoteStatus } from "../index";

describe("describeNoteStatus", () => {
  it("says nothing before the first save", () => {
    const draft = describeNoteDraft("", null);
    expect(describeNoteStatus(draft, null, undefined)).toEqual({
      kind: "none",
    });
  });

  it("reports unsaved changes", () => {
    const draft = describeNoteDraft("Rewatch at 4:20", null);
    expect(describeNoteStatus(draft, null, undefined)).toEqual({
      kind: "unsaved",
    });
  });

  it("reports when the saved Note was last edited once the draft is clean", () => {
    const draft = describeNoteDraft("Rewatch at 4:20", "Rewatch at 4:20");
    expect(
      describeNoteStatus(draft, "2026-01-01T10:00:00Z", undefined)
    ).toEqual({ kind: "saved", updatedAt: "2026-01-01T10:00:00Z" });
  });

  it("prefers unsaved changes over the saved timestamp", () => {
    const draft = describeNoteDraft("Rewatch at 4:30", "Rewatch at 4:20");
    expect(
      describeNoteStatus(draft, "2026-01-01T10:00:00Z", undefined)
    ).toEqual({ kind: "unsaved" });
  });

  it("shows a failed save even over a clean draft", () => {
    const draft = describeNoteDraft("Rewatch at 4:20", "Rewatch at 4:20");
    expect(
      describeNoteStatus(
        draft,
        "2026-01-01T10:00:00Z",
        "Your note could not be saved."
      )
    ).toEqual({ kind: "error", message: "Your note could not be saved." });
  });

  it("shows a failed save over unsaved changes", () => {
    const draft = describeNoteDraft("Rewatch at 4:30", "Rewatch at 4:20");
    expect(describeNoteStatus(draft, null, "Save failed")).toEqual({
      kind: "error",
      message: "Save failed",
    });
  });
});
