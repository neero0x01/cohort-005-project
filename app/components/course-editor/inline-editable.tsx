import { useFetcher } from "react-router";
import { Pencil } from "lucide-react";
import { useActionToast, useInlineField } from "./hooks";

export function InlineEditableTitle({
  value,
}: {
  value: string;
  courseId: number;
}) {
  const fetcher = useFetcher();
  useActionToast(fetcher, "Title saved.");
  const field = useInlineField<HTMLInputElement>(value, (title) =>
    fetcher.submit({ intent: "update-title", title }, { method: "post" })
  );

  if (field.isEditing) {
    return (
      <input
        ref={field.inputRef}
        type="text"
        value={field.editValue}
        onChange={(event) => field.setEditValue(event.target.value)}
        onBlur={field.save}
        onKeyDown={field.handleKeyDown}
        className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-3xl font-bold outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={field.beginEditing}
      className="group flex w-full items-start gap-2 rounded-md px-3 py-1.5 text-left hover:bg-muted"
    >
      <h1 className="flex-1 text-3xl font-bold">{value}</h1>
      <Pencil className="mt-2 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

export function InlineEditableDescription({
  value,
}: {
  value: string;
  courseId: number;
}) {
  const fetcher = useFetcher();
  useActionToast(fetcher, "Description saved.");
  const field = useInlineField<HTMLTextAreaElement>(value, (description) =>
    fetcher.submit(
      { intent: "update-description", description },
      { method: "post" }
    )
  );

  if (field.isEditing) {
    return (
      <div>
        <textarea
          ref={field.inputRef}
          value={field.editValue}
          onChange={(event) => {
            field.setEditValue(event.target.value);
            event.target.style.height = "auto";
            event.target.style.height = event.target.scrollHeight + "px";
          }}
          onBlur={field.save}
          onKeyDown={(event) => field.handleKeyDown(event, true)}
          rows={3}
          className="w-full resize-none rounded-md border border-input bg-background px-3 py-1.5 text-sm text-muted-foreground outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
        />
        <p className="mt-1 text-xs text-muted-foreground">
          Press Ctrl+Enter to save, Escape to cancel
        </p>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={field.beginEditing}
      className="group flex w-full items-start gap-2 rounded-md px-3 py-1.5 text-left hover:bg-muted"
    >
      <p className="flex-1 text-sm text-muted-foreground">{value}</p>
      <Pencil className="mt-0.5 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

export function InlineEditableModuleTitle({
  value,
  moduleId,
}: {
  value: string;
  moduleId: number;
}) {
  const fetcher = useFetcher();
  const field = useInlineField<HTMLInputElement>(value, (title) =>
    fetcher.submit(
      { intent: "rename-module", moduleId: String(moduleId), title },
      { method: "post" }
    )
  );

  if (field.isEditing) {
    return (
      <input
        ref={field.inputRef}
        type="text"
        value={field.editValue}
        onChange={(event) => field.setEditValue(event.target.value)}
        onBlur={field.save}
        onKeyDown={field.handleKeyDown}
        className="w-full rounded-md border border-input bg-background px-2 py-1 text-base font-semibold outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={field.beginEditing}
      className="group flex items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-muted"
    >
      <h3 className="font-semibold">{value}</h3>
      <Pencil className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

export function InlineEditableLessonTitle({
  value,
  lessonId,
}: {
  value: string;
  lessonId: number;
}) {
  const fetcher = useFetcher();
  const field = useInlineField<HTMLInputElement>(value, (title) =>
    fetcher.submit(
      { intent: "rename-lesson", lessonId: String(lessonId), title },
      { method: "post" }
    )
  );

  if (field.isEditing) {
    return (
      <input
        ref={field.inputRef}
        type="text"
        value={field.editValue}
        onChange={(event) => field.setEditValue(event.target.value)}
        onBlur={field.save}
        onKeyDown={field.handleKeyDown}
        className="w-full rounded-md border border-input bg-background px-2 py-1 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={field.beginEditing}
      className="group flex items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-sm hover:bg-muted"
    >
      <span className="flex-1">{value}</span>
      <Pencil className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}
