import type { ReactNode } from "react";

export const inputClass =
  "mt-1 block w-full min-h-11 rounded-control border border-line bg-white px-3 py-2 text-base text-ink " +
  "placeholder:text-muted aria-[invalid=true]:border-danger disabled:bg-surface disabled:text-muted";

export const textareaClass = `${inputClass} min-h-24`;

export const selectClass = inputClass;

/** Label, control, hint and error for one form field. The error is linked with aria-describedby. */
export function Field({
  id,
  label,
  error,
  hint,
  children,
  className = "",
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`grid gap-0.5 ${className}`}>
      <label htmlFor={id} className="text-ink text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-muted text-sm">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-danger text-sm font-semibold">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function describedBy(id: string, error?: string, hint?: string): string | undefined {
  const parts = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : undefined;
}
