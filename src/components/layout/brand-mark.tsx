import { site } from "@/content/site";

/**
 * The brand as a wordmark: the first word large, the rest small beneath it, and a drop of serum
 * above. It is built from the site name, so renaming the shop renames the mark. Decorative to
 * screen readers; the link around it carries the name.
 */
export function BrandMark({ className = "" }: { className?: string }) {
  const [first, ...rest] = site.name.split(" ");
  return (
    <span
      aria-hidden="true"
      className={`font-display text-ink inline-flex flex-col items-end leading-none ${className}`}
    >
      <span className="relative font-semibold tracking-[0.06em] uppercase">
        {first}
        <svg
          viewBox="0 0 20 28"
          className="text-primary absolute -top-[0.38em] -right-[0.3em] h-[0.5em] w-auto rotate-[18deg]"
          fill="currentColor"
        >
          <path d="M10 0c1 6 9 11 9 18.5a9 9 0 0 1-18 0C1 11 9 6 10 0Z" />
        </svg>
      </span>{" "}
      {rest.length > 0 ? (
        <span className="text-primary mt-[0.3em] text-[0.42em] font-semibold tracking-[0.08em] italic">
          {rest.join(" ").toLowerCase()}
        </span>
      ) : null}
    </span>
  );
}
