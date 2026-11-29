import { useState } from "react";
import { useFetcher } from "react-router";
import type { Route } from "../../routes/+types/courses.$slug.lessons.$lessonId";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { Lock, NotebookPen } from "lucide-react";
import { cn, formatRelativeTime } from "~/lib/utils";
import { describeNoteDraft, type NoteDraft } from "~/modules/lesson-notes";

type SavedNote = Route.ComponentProps["loaderData"]["note"];

/** Shares its look with the Questions & Discussion card further down. */
export function LessonNote({ note }: { note: SavedNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [body, setBody] = useState(note?.body ?? "");
  const draft = describeNoteDraft(body, note?.body ?? null);
  const isSaving = fetcher.state !== "idle";

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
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
          <NoteFooter
            draft={draft}
            isSaving={isSaving}
            error={isSaving ? undefined : fetcher.data?.error}
            updatedAt={note?.updatedAt ?? null}
          />
        </fetcher.Form>
      </CardContent>
    </Card>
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
  error,
  updatedAt,
}: {
  draft: NoteDraft;
  isSaving: boolean;
  error: string | undefined;
  updatedAt: string | null;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit" size="sm" disabled={isSaving || !draft.canSave}>
        {isSaving ? "Saving..." : "Save note"}
      </Button>
      <NoteStatus draft={draft} error={error} updatedAt={updatedAt} />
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

function NoteStatus({
  draft,
  error,
  updatedAt,
}: {
  draft: NoteDraft;
  error: string | undefined;
  updatedAt: string | null;
}) {
  if (error) return <span className="text-xs text-destructive">{error}</span>;
  if (draft.unsaved) {
    return (
      <span className="text-xs text-muted-foreground">Unsaved changes</span>
    );
  }
  if (!updatedAt) return null;
  return (
    <span suppressHydrationWarning className="text-xs text-muted-foreground">
      Saved · edited {formatRelativeTime(updatedAt)}
    </span>
  );
}
