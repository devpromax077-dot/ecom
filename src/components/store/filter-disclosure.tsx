import type { ReactNode } from "react";

/** The filter button in the listing toolbar. Its panel opens over the grid, without JavaScript. */
export function FilterDisclosure({
  activeCount,
  children,
}: {
  activeCount: number;
  children: ReactNode;
}) {
  return (
    <details className="group ml-auto">
      <summary className="border-line text-ink hover:border-primary flex h-11 cursor-pointer list-none items-center gap-2.5 rounded-md border bg-white px-4 font-medium transition-colors lg:h-8 lg:gap-2 lg:px-3 lg:text-sm [&::-webkit-details-marker]:hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="text-primary size-5 lg:size-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M3 6h7M14 6h3M3 14h3M10 14h7" />
          <circle cx="12" cy="6" r="2" />
          <circle cx="8" cy="14" r="2" />
        </svg>
        Filter
        {activeCount > 0 ? (
          <span className="bg-primary grid size-5.5 place-items-center rounded-full text-xs font-bold text-white">
            {activeCount}
            <span className="sr-only"> applied</span>
          </span>
        ) : null}
      </summary>
      <div className="rounded-card absolute inset-x-0 top-full mt-2 bg-white p-5 shadow-md sm:p-6 lg:left-auto lg:w-[40rem]">
        {children}
      </div>
    </details>
  );
}
