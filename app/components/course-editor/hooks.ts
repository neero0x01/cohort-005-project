import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";

type ActionResult = { success?: boolean; error?: string };

export type Fetcher = ReturnType<typeof useFetcher<ActionResult>>;

/** Toasts once the fetcher's POST settles: the success message or the error. */
export function useActionToast(fetcher: Fetcher, successMessage: string) {
  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return;
    if (fetcher.data.success) toast.success(successMessage);
    if (fetcher.data.error) toast.error(fetcher.data.error);
  }, [fetcher.state, fetcher.data, successMessage]);
}

/**
 * Click-to-edit state for a single text field: focuses and selects the input
 * when editing opens, keeps the draft in sync with the saved value, and
 * submits only a non-empty change.
 */
export function useInlineField<
  T extends HTMLInputElement | HTMLTextAreaElement,
>(value: string, submit: (trimmed: string) => void) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);
  const inputRef = useRef<T | null>(null);

  useEffect(() => {
    if (!isEditing || !inputRef.current) return;
    inputRef.current.focus();
    inputRef.current.select();
    // Textareas grow to their content instead of scrolling.
    if (inputRef.current instanceof HTMLTextAreaElement) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.height = inputRef.current.scrollHeight + "px";
    }
  }, [isEditing]);

  // Update local state when server responds with new data
  useEffect(() => {
    setEditValue(value);
  }, [value]);

  function cancel() {
    setEditValue(value);
    setIsEditing(false);
  }

  function save() {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== value) submit(trimmed);
    setIsEditing(false);
  }

  function handleKeyDown(event: React.KeyboardEvent, requireModifier = false) {
    if (
      event.key === "Enter" &&
      (!requireModifier || event.metaKey || event.ctrlKey)
    ) {
      event.preventDefault();
      save();
    } else if (event.key === "Escape") {
      cancel();
    }
  }

  return {
    isEditing,
    editValue,
    setEditValue,
    inputRef,
    beginEditing: () => setIsEditing(true),
    cancel,
    save,
    handleKeyDown,
  };
}

/**
 * State for a small "add a row" form: opens, focuses the input, submits a
 * non-empty title, and resets itself once the POST succeeds.
 */
export function useInlineForm(
  buildPayload: (title: string) => Record<string, string>,
  successMessage: string
) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const fetcher = useFetcher();

  useEffect(() => {
    if (isAdding) inputRef.current?.focus();
  }, [isAdding]);

  // Reset form after successful submission
  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return;
    if (fetcher.data.success) {
      setTitle("");
      setIsAdding(false);
      toast.success(successMessage);
    }
    if (fetcher.data.error) toast.error(fetcher.data.error);
  }, [fetcher.state, fetcher.data, successMessage]);

  function submit() {
    const trimmed = title.trim();
    if (trimmed) fetcher.submit(buildPayload(trimmed), { method: "post" });
  }

  function cancel() {
    setTitle("");
    setIsAdding(false);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape") cancel();
  }

  return {
    isAdding,
    title,
    setTitle,
    inputRef,
    submit,
    cancel,
    handleKeyDown,
    beginAdding: () => setIsAdding(true),
  };
}
