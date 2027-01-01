"use client";

import { SORT_OPTIONS, type SortValue } from "@/lib/storefront-rules";

/** Sorts as soon as a choice is made. Without JavaScript, a button submits it instead. */
export function SortSelect({ value }: { value: SortValue }) {
  return (
    <>
      <span className="relative order-last w-full sm:order-none sm:w-auto">
        <select
          name="sort"
          aria-label="Sort products"
          defaultValue={value}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className="font-display border-line text-ink h-11 w-full cursor-pointer appearance-none rounded-md border bg-white pr-9 pl-3 text-base font-medium lg:h-8 lg:text-sm"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              Sort by {option.label.charAt(0).toLowerCase() + option.label.slice(1)}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 8"
          className="text-ink pointer-events-none absolute top-1/2 right-3 h-2 w-3 -translate-y-1/2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m1 1.5 5 5 5-5" />
        </svg>
      </span>
      <noscript>
        <button
          type="submit"
          className="border-primary text-primary rounded-control h-11 border bg-white px-4 font-semibold"
        >
          Sort
        </button>
      </noscript>
    </>
  );
}
