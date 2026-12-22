import { useState } from "react";
import { useFetcher } from "react-router";
import { Save } from "lucide-react";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { MonacoMarkdownEditor } from "~/components/monaco-markdown-editor";
import { useActionToast } from "./hooks";

export function SalesCopyTab({ salesCopy: saved }: { salesCopy: string }) {
  const fetcher = useFetcher();
  useActionToast(fetcher, "Sales copy saved.");
  const [salesCopy, setSalesCopy] = useState<string>(saved);
  const hasChanges = salesCopy !== saved;
  const isEmpty = salesCopy.trim().length === 0;
  const isSaving = fetcher.state !== "idle";

  function handleSave() {
    fetcher.submit(
      { intent: "update-sales-copy", salesCopy },
      { method: "post" }
    );
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold">Sales Copy</h2>
        <p className="text-sm text-muted-foreground">
          Write the course sales copy in Markdown. This is shown on the public
          course page. Press Ctrl+S to format and save.
        </p>
      </CardHeader>
      <CardContent>
        <MonacoMarkdownEditor
          value={salesCopy}
          onChange={setSalesCopy}
          onSave={handleSave}
        />
        <SaveActions
          saving={isSaving}
          hasChanges={hasChanges}
          isEmpty={isEmpty}
          onSave={handleSave}
        />
      </CardContent>
    </Card>
  );
}

function SaveActions({
  saving,
  hasChanges,
  isEmpty,
  onSave,
}: {
  saving: boolean;
  hasChanges: boolean;
  isEmpty: boolean;
  onSave: () => void;
}) {
  return (
    <div className="mt-4 flex items-center gap-4">
      <Button onClick={onSave} disabled={!hasChanges || isEmpty || saving}>
        <Save className="mr-1.5 size-4" />
        {saving ? "Saving..." : "Save Sales Copy"}
      </Button>
      {isEmpty ? (
        <span className="text-sm text-destructive">
          Sales copy cannot be empty.
        </span>
      ) : (
        hasChanges && (
          <span className="text-sm text-muted-foreground">
            You have unsaved changes.
          </span>
        )
      )}
    </div>
  );
}
