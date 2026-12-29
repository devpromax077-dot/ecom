/**
 * Site content that will move to MongoDB (WebsiteSettings, NavigationMenu, Collection)
 * in M2 and M6. Components read it through this module only, so the swap is one file.
 * The brand name is a placeholder.
 */

export const site = {
  name: "Lumera Skin",
  tagline: "A simple routine for brighter, even-looking skin.",
  announcement: "Cash on delivery available across Pakistan",
} as const;

export type NavLink = { label: string; href: string };
export type NavItem = NavLink & { children?: NavLink[] };

export const primaryNav: NavItem[] = [
  {
    label: "Shop",
    href: "/shop",
    children: [
      { label: "All products", href: "/shop" },
      { label: "Face wash", href: "/collections/face-wash" },
      { label: "Toners", href: "/collections/toner" },
      { label: "Serums", href: "/collections/serums" },
      { label: "Creams", href: "/collections/creams" },
      { label: "Sun care", href: "/collections/sun-care" },
    ],
  },
  { label: "Best sellers", href: "/best-sellers" },
  { label: "New arrivals", href: "/new-arrivals" },
  {
    label: "Shop by concern",
    href: "/collections",
    children: [
      { label: "Acne care", href: "/collections/acne-care" },
      { label: "Dark spots", href: "/collections/dark-spots" },
      { label: "Uneven tone", href: "/collections/uneven-tone" },
      { label: "Hair fall and dry scalp", href: "/collections/hair-fall-dry-scalp" },
      { label: "All collections", href: "/collections" },
    ],
  },
  { label: "Hair care", href: "/collections/hair-care" },
  { label: "Bundles", href: "/collections/bundles" },
  { label: "Blog", href: "/blog" },
];

/** Facts about how the shop works. Add only what is true today: no results or customer numbers. */
export const tickerItems = [
  "Cash on delivery",
  "Delivery across Pakistan",
  "A clear five-step routine",
  "Order without an account",
  "Track your order online",
];

export type RoutineStep = {
  key: string;
  label: string;
  summary: string;
  href: string;
};

export const routineSteps: RoutineStep[] = [
  {
    key: "cleanse",
    label: "Cleanse",
    summary: "Remove the day's dirt and oil.",
    href: "/collections/face-wash",
  },
  {
    key: "tone",
    label: "Tone",
    summary: "Prepare skin to absorb what comes next.",
    href: "/collections/toner",
  },
  {
    key: "treat",
    label: "Treat",
    summary: "Target the concern you care about most.",
    href: "/collections/serums",
  },
  {
    key: "moisturise",
    label: "Moisturise",
    summary: "Lock in hydration with a cream that suits your skin.",
    href: "/collections/creams",
  },
  {
    key: "protect",
    label: "Protect",
    summary: "Shield skin from the sun during the day.",
    href: "/collections/sun-care",
  },
];

export const footerColumns: { heading: string; links: NavLink[] }[] = [
  {
    heading: "Shop",
    links: [
      { label: "Face wash", href: "/collections/face-wash" },
      { label: "Serums", href: "/collections/serums" },
      { label: "Creams", href: "/collections/creams" },
      { label: "Hair care", href: "/collections/hair-care" },
      { label: "Bundles", href: "/collections/bundles" },
    ],
  },
  {
    heading: "Help",
    links: [
      { label: "FAQ", href: "/faq" },
      { label: "Contact us", href: "/contact" },
      { label: "Shipping policy", href: "/shipping-policy" },
      { label: "Returns and refunds", href: "/returns-policy" },
      { label: "Track order", href: "/track-order" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Privacy policy", href: "/privacy-policy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];
