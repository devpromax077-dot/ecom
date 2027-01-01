"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const VIEWS = [
  {
    value: "list",
    label: "One per row",
    path: "M1 2h18v2.8H1zM1 6.4h18v2.8H1zM1 10.8h18v2.8H1zM1 15.2h18V18H1z",
    hideOnPhone: false,
  },
  {
    value: "grid",
    label: "Standard grid",
    path: "M1 1.5h8.2v7.7H1zM10.8 1.5H19v7.7h-8.2zM1 10.8h8.2v7.7H1zM10.8 10.8H19v7.7h-8.2z",
    hideOnPhone: false,
  },
  {
    value: "dense",
    label: "Small grid",
    path: "M0 2h4.2v7.2H0zM5.3 2h4.1v7.2H5.3zM10.6 2h4.1v7.2h-4.1zM15.8 2H20v7.2h-4.2zM0 10.8h4.2V18H0zM5.3 10.8h4.1V18H5.3zM10.6 10.8h4.1V18h-4.1zM15.8 10.8H20V18h-4.2z",
    hideOnPhone: true,
  },
] as const;
type View = (typeof VIEWS)[number]["value"];

const STORAGE_KEY = "samiora-listing-view";
const CHANGE_EVENT = "samiora-listing-view-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Used only when the browser blocks storage, so the buttons still work on the open page. */
let fallback: View = "grid";

function readView(): View {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return VIEWS.find((view) => view.value === stored)?.value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveView(view: View) {
  fallback = view;
  try {
    window.localStorage.setItem(STORAGE_KEY, view);
  } catch {
    // The choice lasts until the page closes.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * The product grid with its toolbar. The chosen view is remembered on this device; the grid and
 * cards read it from `data-view`, so they stay server components.
 */
export function ListingFrame({
  count,
  sort,
  filters,
  children,
}: {
  count: ReactNode;
  sort: ReactNode;
  filters: ReactNode;
  children: ReactNode;
}) {
  const view = useSyncExternalStore<View>(subscribe, readView, () => "grid");
  return (
    <div className="min-w-0" data-view={view}>
      <div className="relative z-20 flex flex-wrap items-center gap-x-3 gap-y-3 sm:gap-x-5">
        {count}
        <div role="group" aria-label="View" className="flex items-center lg:gap-1">
          {VIEWS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={view === option.value}
              aria-label={option.label}
              title={option.label}
              onClick={() => saveView(option.value)}
              className={`size-11 cursor-pointer place-items-center rounded-md transition-colors lg:size-8 ${
                option.hideOnPhone ? "hidden lg:grid" : "grid"
              } ${view === option.value ? "text-primary bg-white shadow-sm" : "text-muted hover:text-primary"}`}
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4.5" fill="currentColor">
                <path d={option.path} />
              </svg>
            </button>
          ))}
        </div>
        {sort}
        {filters}
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}
