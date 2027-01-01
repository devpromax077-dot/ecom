/**
 * Site content that will move to MongoDB (WebsiteSettings, NavigationMenu, Collection)
 * in M2 and M6. Components read it through this module only, so the swap is one file.
 */

export const site = {
  name: "Samiora by Sam",
  /** For sentences. */
  shortName: "Samiora",
  tagline: "Be You ∞ Be Samiora",
  /** For search engines and link previews. */
  description:
    "A simple routine for brighter, even-looking skin. Cash on delivery across Pakistan.",
  announcement: "Cash on delivery available across Pakistan",
} as const;

export type SocialNetwork = "whatsapp" | "instagram" | "tiktok" | "facebook";

export const socialLinks: { network: SocialNetwork; label: string; href: string }[] = [
  { network: "whatsapp", label: "WhatsApp", href: "https://wa.me/923473029166" },
  {
    network: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/samiora_bysam",
  },
  { network: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@samiorabysam" },
  { network: "facebook", label: "Facebook", href: "https://www.facebook.com/share/1JEuRjKBK8/" },
];

export type NavLink = { label: string; href: string };
export type NavItem = NavLink & { children?: NavLink[] };

export const skinCareLinks: NavLink[] = [
  { label: "Face wash", href: "/collections/face-wash" },
  { label: "Toners", href: "/collections/toner" },
  { label: "Serums", href: "/collections/serums" },
  { label: "Creams", href: "/collections/creams" },
  { label: "Sun care", href: "/collections/sun-care" },
];

export const hairCareLinks: NavLink[] = [
  { label: "Hair fall and dry scalp", href: "/collections/hair-fall-dry-scalp" },
];

export const primaryNav: NavItem[] = [
  {
    label: "Shop",
    href: "/shop",
    children: [
      { label: "All products", href: "/shop" },
      { label: "Skin care", href: "/skin-care" },
      { label: "Hair care", href: "/hair-care" },
      { label: "Bundles", href: "/collections/bundles" },
    ],
  },
  {
    label: "Skin care",
    href: "/skin-care",
    children: [{ label: "All skin care", href: "/skin-care" }, ...skinCareLinks],
  },
  { label: "Hair care", href: "/hair-care" },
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
];

/**
 * The menu behind the hamburger button. `barHref` names the header link whose submenu already
 * holds a page, so the menu drops it once that link fits in the bar.
 */
export const menuLinks: (NavLink & { barHref?: string })[] = [
  { label: "Shop all", href: "/shop" },
  { label: "Skin care", href: "/skin-care" },
  { label: "Hair care", href: "/hair-care" },
  { label: "Best sellers", href: "/best-sellers" },
  { label: "New arrivals", href: "/new-arrivals" },
  { label: "Top selling", href: "/top-selling" },
  { label: "Bundles", href: "/collections/bundles", barHref: "/shop" },
  { label: "All collections", href: "/collections" },
];

export const shopperLinks: NavLink[] = [
  { label: "Search", href: "/search" },
  { label: "Your cart", href: "/cart" },
  { label: "Your account", href: "/account" },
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
    heading: "Concerns",
    links: [
      { label: "Acne care", href: "/collections/acne-care" },
      { label: "Dark spots", href: "/collections/dark-spots" },
      { label: "Uneven tone", href: "/collections/uneven-tone" },
      { label: "Hair fall and dry scalp", href: "/collections/hair-fall-dry-scalp" },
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
