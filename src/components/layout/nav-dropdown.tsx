"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import type { NavLink } from "@/content/site";

/** A desktop menu that opens on hover, click or keyboard, and closes on Escape or when left. */
export function NavDropdown({ label, links }: { label: string; links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <div
      className="relative"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        // A mouse has already opened the menu by hovering, so its click must not close it again.
        onClick={(event) => setOpen(event.detail > 0 ? true : !open)}
        className="font-display text-ink hover:text-primary flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium tracking-[0.1em] whitespace-nowrap uppercase transition-colors"
      >
        {label}
        <svg
          aria-hidden="true"
          viewBox="0 0 12 8"
          className={`h-2 w-3 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="m1 1.5 5 5 5-5" />
        </svg>
      </button>
      <ul
        id={panelId}
        hidden={!open}
        className="rounded-control border-primary/30 bg-background absolute top-full -left-5 z-50 min-w-60 overflow-hidden border py-2 shadow-md"
      >
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              onClick={() => setOpen(false)}
              className="text-ink hover:bg-primary focus-visible:bg-primary flex min-h-11 items-center px-5 text-base transition-colors hover:text-white focus-visible:text-white"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
