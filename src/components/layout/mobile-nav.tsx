"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  footerColumns,
  menuLinks,
  shopperLinks,
  skinCareLinks,
  type NavLink,
} from "@/content/site";
import { CloseIcon, MenuIcon } from "./icons";
import { MENU_HIDDEN, NAV_FIT } from "./nav-fit";
import { SocialLinks } from "./social-links";

/** A group or link tied to a header link leaves the menu when that link shows in the bar. */
const menuColumns: { heading: string; links: NavLink[]; barHref?: string }[] = [
  { heading: "Skin care range", links: skinCareLinks, barHref: "/skin-care" },
  ...footerColumns,
  { heading: "Your order", links: shopperLinks },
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
    // Links already in the header bar are hidden here, so focus the first one that shows.
    Array.from(panelRef.current?.querySelectorAll<HTMLElement>("a") ?? [])
      .find((link) => link.getClientRects().length > 0)
      ?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    // The header bar stays usable above the menu, so using it closes the menu.
    function onClick(event: MouseEvent) {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !trigger?.contains(target)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      // Give focus back, unless the shopper has already moved on to something in the header bar.
      if (document.activeElement === document.body) trigger?.focus();
    };
  }, [open]);

  return (
    <div className={`ml-1 ${MENU_HIDDEN}`}>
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

      {/* Hangs from the sticky header: its blur makes "fixed" relative to the header, not the screen. */}
      {open ? (
        <div
          id={panelId}
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="drawer-in bg-background absolute inset-x-0 top-full z-50 h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain px-4 pt-4 pb-28 sm:px-6 lg:h-[calc(100dvh-5rem)]"
        >
          <nav aria-label="Mobile">
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {menuLinks.map((item) => (
                <li
                  key={item.href}
                  className={`border-divider border-b ${NAV_FIT[item.barHref ?? item.href]?.menu ?? ""}`}
                >
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="font-display text-ink hover:text-primary flex min-h-12 items-center text-lg font-semibold"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-9 grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-3">
              {menuColumns.map((column) => (
                <section
                  key={column.heading}
                  className={column.barHref ? NAV_FIT[column.barHref]?.menu : undefined}
                >
                  <h2 className="text-primary font-sans text-xs font-bold tracking-wider uppercase">
                    {column.heading}
                  </h2>
                  <ul className="mt-2">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="text-ink hover:text-primary flex min-h-11 items-center text-base"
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
          <div className="bg-primary rounded-card mt-10 flex justify-center px-4 py-5 [&_:focus-visible]:outline-white">
            <SocialLinks />
          </div>
        </div>
      ) : null}
    </div>
  );
}
