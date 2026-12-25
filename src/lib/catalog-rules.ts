/** Catalogue rules that do not need the database. Kept pure so they can be unit tested. */

export const ROUTINE_STEPS = ["cleanse", "tone", "treat", "moisturise", "protect"] as const;
export type RoutineStep = (typeof ROUTINE_STEPS)[number];

export const PRODUCT_STATUSES = ["draft", "published", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

/** URL-safe slug. Names that have no Latin letters (for example Urdu) need an explicit slug. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export type PublishableProduct = {
  name: string;
  images: readonly string[];
  regularPrice: number;
  variants: readonly { title: string; price: number }[];
};

/** Reasons a product cannot go live. An empty list means it can be published. */
export function publishProblems(product: PublishableProduct): string[] {
  const problems: string[] = [];
  if (product.name.trim().length < 2) problems.push("Give the product a name.");
  if (product.images.length === 0) problems.push("Add at least one image.");
  if (product.regularPrice < 1) problems.push("Set a regular price above zero.");
  for (const variant of product.variants) {
    if (variant.price < 1) problems.push(`Set a price for the ${variant.title} variant.`);
  }
  return problems;
}

/**
 * Shopper-facing images: uploaded files, generated sample placeholders in /public/samples,
 * or https URLs from an external store.
 */
export function isAllowedImageUrl(value: string): boolean {
  if (value.includes("..")) return false;
  return (
    value.startsWith("/uploads/") || value.startsWith("/samples/") || value.startsWith("https://")
  );
}
