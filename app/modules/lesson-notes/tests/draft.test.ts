import { describe, it, expect } from "vitest";
import { MAX_NOTE_LENGTH } from "~/lib/notes";
import { describeNoteDraft } from "../index";

describe("describeNoteDraft", () => {
  it("cannot save an empty draft when there is no Note yet", () => {
    expect(describeNoteDraft("", null)).toEqual({
      length: 0,
      max: MAX_NOTE_LENGTH,
      overLimit: false,
      unsaved: false,
      canSave: false,
    });
  });

  it("can save a new draft", () => {
    const draft = describeNoteDraft("Rewatch at 4:20", null);
    expect(draft.unsaved).toBe(true);
    expect(draft.canSave).toBe(true);
    expect(draft.length).toBe(15);
  });

  it("has nothing to save when the draft matches the saved Note", () => {
    const draft = describeNoteDraft("Rewatch at 4:20", "Rewatch at 4:20");
    expect(draft.unsaved).toBe(false);
    expect(draft.canSave).toBe(false);
  });

  it("ignores surrounding whitespace, as the save does", () => {
    const draft = describeNoteDraft("  Rewatch at 4:20 \n", "Rewatch at 4:20");
    expect(draft.unsaved).toBe(false);
    expect(draft.length).toBe(15);
  });

  it("can save an edit to the saved Note", () => {
    const draft = describeNoteDraft("Rewatch at 4:30", "Rewatch at 4:20");
    expect(draft.unsaved).toBe(true);
    expect(draft.canSave).toBe(true);
  });

  it("cannot save a whitespace-only draft over a saved Note", () => {
    const draft = describeNoteDraft("   ", "Rewatch at 4:20");
    expect(draft.unsaved).toBe(true);
    expect(draft.canSave).toBe(false);
  });

  it("allows a draft of exactly the maximum length", () => {
    const draft = describeNoteDraft("a".repeat(MAX_NOTE_LENGTH), null);
    expect(draft.overLimit).toBe(false);
    expect(draft.canSave).toBe(true);
  });

  it("refuses a draft one character over the maximum", () => {
    const draft = describeNoteDraft("a".repeat(MAX_NOTE_LENGTH + 1), null);
    expect(draft.overLimit).toBe(true);
    expect(draft.canSave).toBe(false);
    expect(draft.length).toBe(MAX_NOTE_LENGTH + 1);
  });
});
