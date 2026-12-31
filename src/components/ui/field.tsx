"use client";
import { useId, type ReactNode } from "react";

type Control = { id: string; name?: string; "aria-invalid"?: true; "aria-describedby"?: string };

/**
 * Label, hint and error, wired to the control for screen readers. Use `path` instead of
 * `name` for values kept in React state, such as "tasks.0.title". It matches the error key.
 */
export function Field({ label, name, path, hint, error, optional, className, children }: {
  label: string; name?: string; path?: string; hint?: string; error?: string; optional?: boolean; className?: string;
  children: (control: Control) => ReactNode;
}) {
  const auto = useId();
  const id = path ?? auto;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </label>
      {children({ id, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}
