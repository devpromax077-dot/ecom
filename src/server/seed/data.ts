/**
 * Sample catalogue and settings for store setup. Pure data, no framework imports.
 *
 * Every product is marked `isSample`, uses neutral placeholder copy and makes no
 * efficacy, certification or ingredient claims. Replace or remove before launch.
 */

export const SAMPLE_CATEGORIES = [
  { name: "Skin care", slug: "skin-care", order: 1 },
  { name: "Hair care", slug: "hair-care", order: 2 },
] as const;

export const SAMPLE_COLLECTIONS = [
  { name: "Face wash", slug: "face-wash", kind: "type", routineStep: "cleanse" },
  { name: "Toners", slug: "toner", kind: "type", routineStep: "tone" },
  { name: "Serums", slug: "serums", kind: "type", routineStep: "treat" },
  { name: "Creams", slug: "creams", kind: "type", routineStep: "moisturise" },
  { name: "Sun care", slug: "sun-care", kind: "type", routineStep: "protect" },
  { name: "Hair care", slug: "hair-care", kind: "type", routineStep: null },
  { name: "Bundles", slug: "bundles", kind: "merch", routineStep: null },
  { name: "Acne care", slug: "acne-care", kind: "concern", routineStep: null },
  { name: "Dark spots", slug: "dark-spots", kind: "concern", routineStep: null },
  { name: "Uneven tone", slug: "uneven-tone", kind: "concern", routineStep: null },
  {
    name: "Hair fall and dry scalp",
    slug: "hair-fall-dry-scalp",
    kind: "concern",
    routineStep: null,
  },
] as const;

type SampleVariant = {
  sku: string;
  title: string;
  price: number;
  salePrice?: number;
  stock: number;
};

export type SampleProduct = {
  name: string;
  slug: string;
  sku: string;
  category: (typeof SAMPLE_CATEGORIES)[number]["slug"];
  collections: ReadonlyArray<(typeof SAMPLE_COLLECTIONS)[number]["slug"]>;
  routineStep: "cleanse" | "tone" | "treat" | "moisturise" | "protect" | null;
  regularPrice: number;
  salePrice?: number;
  stock: number;
  variants?: SampleVariant[];
  featured?: boolean;
  bestseller?: boolean;
};

export const SAMPLE_PRODUCTS: readonly SampleProduct[] = [
  {
    name: "Gentle Foam Cleanser",
    slug: "gentle-foam-cleanser",
    sku: "SAMPLE-CLN-001",
    category: "skin-care",
    collections: ["face-wash"],
    routineStep: "cleanse",
    regularPrice: 1200,
    salePrice: 990,
    stock: 40,
    bestseller: true,
  },
  {
    name: "Oil Balance Face Wash",
    slug: "oil-balance-face-wash",
    sku: "SAMPLE-CLN-002",
    category: "skin-care",
    collections: ["face-wash", "acne-care"],
    routineStep: "cleanse",
    regularPrice: 1100,
    stock: 30,
  },
  {
    name: "Hydrating Cleansing Gel",
    slug: "hydrating-cleansing-gel",
    sku: "SAMPLE-CLN-003",
    category: "skin-care",
    collections: ["face-wash"],
    routineStep: "cleanse",
    regularPrice: 1350,
    salePrice: 1150,
    stock: 25,
  },
  {
    name: "Rose Hydrating Toner",
    slug: "rose-hydrating-toner",
    sku: "SAMPLE-TON-001",
    category: "skin-care",
    collections: ["toner"],
    routineStep: "tone",
    regularPrice: 950,
    stock: 35,
    featured: true,
  },
  {
    name: "Balancing Toner",
    slug: "balancing-toner",
    sku: "SAMPLE-TON-002",
    category: "skin-care",
    collections: ["toner"],
    routineStep: "tone",
    regularPrice: 900,
    stock: 35,
  },
  {
    name: "Lightweight Vitamin Serum",
    slug: "lightweight-vitamin-serum",
    sku: "SAMPLE-SER-001",
    category: "skin-care",
    collections: ["serums", "uneven-tone"],
    routineStep: "treat",
    regularPrice: 1600,
    stock: 0,
    variants: [
      { sku: "SAMPLE-SER-001-15", title: "15 ml", price: 900, stock: 20 },
      { sku: "SAMPLE-SER-001-30", title: "30 ml", price: 1600, salePrice: 1400, stock: 12 },
    ],
    featured: true,
  },
  {
    name: "Niacinamide Serum",
    slug: "niacinamide-serum",
    sku: "SAMPLE-SER-002",
    category: "skin-care",
    collections: ["serums", "dark-spots"],
    routineStep: "treat",
    regularPrice: 1600,
    stock: 22,
    bestseller: true,
  },
  {
    name: "Hyaluronic Hydration Serum",
    slug: "hyaluronic-hydration-serum",
    sku: "SAMPLE-SER-003",
    category: "skin-care",
    collections: ["serums"],
    routineStep: "treat",
    regularPrice: 1750,
    salePrice: 1500,
    stock: 18,
  },
  {
    name: "Daily Gel Moisturiser",
    slug: "daily-gel-moisturiser",
    sku: "SAMPLE-CRM-001",
    category: "skin-care",
    collections: ["creams"],
    routineStep: "moisturise",
    regularPrice: 1200,
    stock: 30,
  },
  {
    name: "Barrier Repair Cream",
    slug: "barrier-repair-cream",
    sku: "SAMPLE-CRM-002",
    category: "skin-care",
    collections: ["creams"],
    routineStep: "moisturise",
    regularPrice: 1650,
    salePrice: 1400,
    stock: 28,
    bestseller: true,
  },
  {
    name: "Night Recovery Cream",
    slug: "night-recovery-cream",
    sku: "SAMPLE-CRM-003",
    category: "skin-care",
    collections: ["creams"],
    routineStep: "moisturise",
    regularPrice: 1900,
    stock: 15,
  },
  {
    name: "Lightweight Sun Cream",
    slug: "lightweight-sun-cream",
    sku: "SAMPLE-SUN-001",
    category: "skin-care",
    collections: ["sun-care"],
    routineStep: "protect",
    regularPrice: 1450,
    stock: 26,
  },
  {
    name: "Tinted Sun Fluid",
    slug: "tinted-sun-fluid",
    sku: "SAMPLE-SUN-002",
    category: "skin-care",
    collections: ["sun-care"],
    routineStep: "protect",
    regularPrice: 1550,
    salePrice: 1300,
    stock: 20,
  },
  {
    name: "Daily Protect Lotion",
    slug: "daily-protect-lotion",
    sku: "SAMPLE-SUN-003",
    category: "skin-care",
    collections: ["sun-care"],
    routineStep: "protect",
    regularPrice: 1300,
    stock: 24,
  },
  {
    name: "Scalp Balance Shampoo",
    slug: "scalp-balance-shampoo",
    sku: "SAMPLE-HAIR-001",
    category: "hair-care",
    collections: ["hair-care", "hair-fall-dry-scalp"],
    routineStep: null,
    regularPrice: 1250,
    stock: 30,
  },
  {
    name: "Repair Hair Mask",
    slug: "repair-hair-mask",
    sku: "SAMPLE-HAIR-002",
    category: "hair-care",
    collections: ["hair-care"],
    routineStep: null,
    regularPrice: 1400,
    stock: 18,
  },
];

/** Bundles deduct stock from their component products, not from their own stock. */
export const SAMPLE_BUNDLES = [
  {
    name: "Starter Trio",
    slug: "starter-trio",
    sku: "SAMPLE-BND-001",
    category: "skin-care" as const,
    collections: ["bundles"] as const,
    regularPrice: 3200,
    salePrice: 2800,
    components: [
      { slug: "gentle-foam-cleanser", quantity: 1 },
      { slug: "rose-hydrating-toner", quantity: 1 },
      { slug: "daily-gel-moisturiser", quantity: 1 },
    ],
  },
];

/** Generated placeholder image for a sample product or bundle, served from public/samples. */
export function sampleImagePath(slug: string): string {
  return `/samples/${slug}.webp`;
}

export const SAMPLE_COUPON = {
  code: "WELCOME10",
  type: "percent" as const,
  value: 10,
  minSubtotal: 1000,
  maxDiscount: 500,
  active: true,
  isSample: true,
};

export const SAMPLE_SETTINGS = {
  website: {
    brandName: "Samiora by Sam",
    tagline: "A simple routine, step by step.",
    announcement: "Sample store: cash on delivery across Pakistan.",
  },
  shipping: { flatRate: 250, freeThreshold: 3000 },
  payment: { codEnabled: true },
};
