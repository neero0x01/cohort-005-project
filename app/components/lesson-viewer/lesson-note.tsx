import { useState } from "react";
import { useFetcher } from "react-router";
import type { Route } from "../../routes/+types/courses.$slug.lessons.$lessonId";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { Lock, NotebookPen } from "lucide-react";
import { cn, formatRelativeTime } from "~/lib/utils";
import {
  describeNoteDraft,
  describeNoteStatus,
  type NoteDraft,
  type NoteStatus,
} from "~/modules/lesson-notes";

type SavedNote = Route.ComponentProps["loaderData"]["note"];

/** A section of the lesson's discussion card, not a card of its own. */
export function LessonNote({ note }: { note: SavedNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [body, setBody] = useState(note?.body ?? "");
  const draft = describeNoteDraft(body, note?.body ?? null);
  const isSaving = fetcher.state !== "idle";
  const status = describeNoteStatus(
    draft,
    note?.updatedAt ?? null,
    isSaving ? undefined : fetcher.data?.error
  );

  return (
    <section aria-label="Your notes">
      <NoteHeader />
      <fetcher.Form method="post" className="space-y-2">
        <input type="hidden" name="intent" value="save-note" />
        <Textarea
          name="body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Timestamps to rewatch, ideas to try, things to ask below…"
          aria-label="Your notes"
          className="min-h-32 resize-y"
        />
        <NoteFooter draft={draft} isSaving={isSaving} status={status} />
      </fetcher.Form>
    </section>
  );
}

function NoteHeader() {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <NotebookPen className="size-5 text-primary" />
      <h2 className="text-xl font-semibold">Your notes</h2>
      <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
        <Lock className="size-3.5" />
        Only you can see these
      </span>
    </div>
  );
}

function NoteFooter({
  draft,
  isSaving,
  status,
}: {
  draft: NoteDraft;
  isSaving: boolean;
  status: NoteStatus;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit" size="sm" disabled={isSaving || !draft.canSave}>
        {isSaving ? "Saving..." : "Save note"}
      </Button>
      <StatusLine status={status} />
      <span
        className={cn(
          "ml-auto text-xs",
          draft.overLimit ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {draft.length} / {draft.max}
      </span>
    </div>
  );
}

function StatusLine({ status }: { status: NoteStatus }) {
  if (status.kind === "error") {
    return <span className="text-xs text-destructive">{status.message}</span>;
  }
  if (status.kind === "unsaved") {
    return (
      <span className="text-xs text-muted-foreground">Unsaved changes</span>
    );
  }
  if (status.kind === "none") return null;
  return (
    <span suppressHydrationWarning className="text-xs text-muted-foreground">
      Saved · edited {formatRelativeTime(status.updatedAt)}
    </span>
  );
}
