import type { ReactNode } from "react";

/** Border and padding shared by checkout controls. The label sits inside the box, above the text. */
export const floatingClass =
  "peer block h-15 w-full rounded-xl border border-[#d0cbc6] bg-white px-3.5 pt-6 pb-2 text-base text-ink " +
  "placeholder:text-transparent aria-[invalid=true]:border-danger";

/**
 * A field whose label rests in the middle of the box and moves up once it is focused or filled.
 * Text controls need `placeholder=" "` for that; `raised` keeps the label up for selects.
 */
export function FloatingField({
  id,
  label,
  error,
  hint,
  raised = false,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  raised?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <div className="relative">
        {children}
        <label
          htmlFor={id}
          className={`text-muted pointer-events-none absolute left-3.5 transition-all duration-150 ${
            raised
              ? "top-2 text-xs"
              : "top-2 text-xs peer-placeholder-shown:top-[1.125rem] peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-xs"
          }`}
        >
          {label}
        </label>
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-danger mt-1.5 text-sm font-semibold">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-muted mt-1.5 text-sm">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
