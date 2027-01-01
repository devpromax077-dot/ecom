/**
 * Which top-level links fit in the header bar at each width. As the screen narrows they move
 * into the menu one at a time, last link first. `bar` shows a link in the header from that width;
 * `menu` hides its copy in the menu from the same width, so a link is never in both.
 * Widths come from the measured labels: re-measure them if a label in `primaryNav` changes.
 */
export const NAV_FIT: Record<string, { bar: string; menu: string }> = {
  "/shop": { bar: "hidden min-[480px]:block", menu: "min-[480px]:hidden" },
  "/skin-care": { bar: "hidden min-[620px]:block", menu: "min-[620px]:hidden" },
  "/hair-care": { bar: "hidden min-[740px]:block", menu: "min-[740px]:hidden" },
  "/best-sellers": { bar: "hidden min-[880px]:block", menu: "min-[880px]:hidden" },
  "/new-arrivals": { bar: "hidden min-[1060px]:block", menu: "min-[1060px]:hidden" },
  "/collections": { bar: "hidden min-[1220px]:block", menu: "min-[1220px]:hidden" },
};

/** From this width every link fits, so the menu button goes away. */
export const MENU_HIDDEN = "min-[1220px]:hidden";
