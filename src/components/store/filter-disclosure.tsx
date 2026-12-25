"use client";

import { useState, type ReactNode } from "react";

/**
 * Filters sit beside the grid on desktop and fold away on phones. The panel is always in the
 * markup, so the form still works if this script has not loaded.
 */
export function FilterDisclosure({
  activeCount,
  children,
}: {
  activeCount: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="mb-6 lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="listing-filters"
          onClick={() => setOpen((value) => !value)}
          className="border-line text-ink rounded-control flex h-12 w-full items-center justify-between border bg-white px-4 font-semibold"
        >
          <span>Filter and sort</span>
          <span className="text-muted text-sm">
            {activeCount > 0 ? `${activeCount} applied` : "None applied"}
          </span>
        </button>
      </div>
      <aside id="listing-filters" className={`${open ? "block" : "hidden"} lg:block lg:self-start`}>
        {children}
      </aside>
    </>
  );
}
