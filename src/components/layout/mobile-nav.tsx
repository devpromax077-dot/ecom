"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { footerColumns, primaryNav } from "@/content/site";
import { CloseIcon, MenuIcon } from "./icons";

/** Submenus from the desktop header are listed as their own groups here. */
const menuColumns = [
  ...primaryNav.flatMap((item) =>
    item.children ? [{ heading: item.label, links: item.children }] : [],
  ),
  ...footerColumns.filter((column) => column.heading !== "Shop"),
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const trigger = triggerRef.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      trigger?.focus();
    };
  }, [open]);

  return (
    <div className="xl:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((value) => !value)}
        className="rounded-control text-ink hover:bg-petal inline-flex h-11 w-11 items-center justify-center"
      >
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>

      {open ? (
        <div
          id={panelId}
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="drawer-in fixed inset-x-0 top-16 bottom-0 z-50 overflow-y-auto bg-white px-4 pt-4 pb-24 lg:top-20 xl:hidden"
        >
          <nav aria-label="Mobile">
            <ul className="divide-divider flex flex-col divide-y">
              {primaryNav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="text-ink flex min-h-12 items-center text-lg font-semibold"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-8 space-y-8">
              {menuColumns.map((column) => (
                <section key={column.heading}>
                  <h2 className="text-muted text-xs font-semibold tracking-wider uppercase">
                    {column.heading}
                  </h2>
                  <ul className="mt-3 space-y-1">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="text-ink flex min-h-11 items-center text-base"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
