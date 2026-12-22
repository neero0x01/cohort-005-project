import { useState } from "react";
import { useFetcher } from "react-router";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { useActionToast, useInlineForm } from "./hooks";

function ConfirmBar({
  prompt,
  className,
  onConfirm,
  onCancel,
}: {
  prompt: string;
  className: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-destructive">{prompt}</span>
      <Button
        variant="destructive"
        size="sm"
        className={`${className} text-xs`}
        onClick={onConfirm}
      >
        Confirm
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className={`${className} text-xs`}
        onClick={onCancel}
      >
        Cancel
      </Button>
    </div>
  );
}

export function DeleteModuleButton({
  moduleId,
  moduleTitle,
}: {
  moduleId: number;
  moduleTitle: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const fetcher = useFetcher();
  useActionToast(fetcher, "Module deleted.");

  if (confirming) {
    return (
      <ConfirmBar
        prompt={`Delete "${moduleTitle}"?`}
        className="h-7"
        onConfirm={() => {
          fetcher.submit(
            { intent: "delete-module", moduleId: String(moduleId) },
            { method: "post" }
          );
          setConfirming(false);
        }}
        onCancel={() => setConfirming(false)}
      />
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
      onClick={() => setConfirming(true)}
    >
      <Trash2 className="size-4" />
    </Button>
  );
}

export function DeleteLessonButton({
  lessonId,
}: {
  lessonId: number;
  lessonTitle: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const fetcher = useFetcher();
  useActionToast(fetcher, "Lesson deleted.");

  if (confirming) {
    return (
      <ConfirmBar
        prompt="Delete?"
        className="h-6"
        onConfirm={() => {
          fetcher.submit(
            { intent: "delete-lesson", lessonId: String(lessonId) },
            { method: "post" }
          );
          setConfirming(false);
        }}
        onCancel={() => setConfirming(false)}
      />
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
      onClick={() => setConfirming(true)}
    >
      <Trash2 className="size-3.5" />
    </Button>
  );
}

export function AddModuleForm() {
  const form = useInlineForm(
    (title) => ({ intent: "add-module", title }),
    "Module added."
  );

  if (!form.isAdding) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={form.beginAdding}
        className="mt-4"
      >
        <Plus className="mr-1.5 size-4" />
        Add Module
      </Button>
    );
  }

  return (
    <div className="mt-4 flex items-center gap-2">
      <Input
        ref={form.inputRef}
        type="text"
        placeholder="Module title..."
        value={form.title}
        onChange={(event) => form.setTitle(event.target.value)}
        onKeyDown={form.handleKeyDown}
        className="max-w-xs"
      />
      <Button size="sm" onClick={form.submit} disabled={!form.title.trim()}>
        Add
      </Button>
      <Button variant="ghost" size="sm" onClick={form.cancel}>
        Cancel
      </Button>
    </div>
  );
}

export function AddLessonForm({ moduleId }: { moduleId: number }) {
  const form = useInlineForm(
    (title) => ({ intent: "add-lesson", moduleId: String(moduleId), title }),
    "Lesson added."
  );

  if (!form.isAdding) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={form.beginAdding}
        className="mt-2 text-muted-foreground"
      >
        <Plus className="mr-1 size-3.5" />
        Add Lesson
      </Button>
    );
  }

  return (
    <div className="mt-2 flex items-center gap-2">
      <Input
        ref={form.inputRef}
        type="text"
        placeholder="Lesson title..."
        value={form.title}
        onChange={(event) => form.setTitle(event.target.value)}
        onKeyDown={form.handleKeyDown}
        className="max-w-xs text-sm"
      />
      <Button
        size="sm"
        className="h-8"
        onClick={form.submit}
        disabled={!form.title.trim()}
      >
        Add
      </Button>
      <Button variant="ghost" size="sm" className="h-8" onClick={form.cancel}>
        Cancel
      </Button>
    </div>
  );
}
