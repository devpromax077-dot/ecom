import type { SampleProduct } from "./data";

/**
 * Starter text for the sample products' fold-out sections. It says what kind of product it is
 * and nothing about results, because the products are not real. Ingredients are a plain
 * placeholder: an invented list on a skincare product could mislead someone with an allergy.
 */
export type SampleCopy = {
  description: string;
  benefits: string[];
  recommendedFor: string[];
  ingredients: string[];
  usage: string;
};

const INGREDIENTS = ["Sample text. Add the ingredients printed on the product label here"];
const NOTE = "This is sample text. Replace it with your approved product copy before launch.";

const COPY: Record<NonNullable<SampleProduct["routineStep"]> | "hair" | "bundle", SampleCopy> = {
  cleanse: {
    description: `A face wash for the first step of a routine, used morning and evening.\n\n${NOTE}`,
    benefits: ["Washes away the day's dirt and oil", "Rinses off with water"],
    recommendedFor: ["The cleansing step of a daily routine", "Morning and evening use"],
    ingredients: INGREDIENTS,
    usage:
      "Wet your face, massage in a small amount, then rinse well. Avoid the eye area. Try a patch test first.",
  },
  tone: {
    description: `A toner for the step between cleansing and serum.\n\n${NOTE}`,
    benefits: ["Goes on straight after cleansing", "Light, watery texture"],
    recommendedFor: ["The toning step of a daily routine", "Layering under a serum or cream"],
    ingredients: INGREDIENTS,
    usage:
      "After cleansing, apply with your hands or a cotton pad and let it settle. Try a patch test first.",
  },
  treat: {
    description: `A serum for the treatment step, used after toner and before cream.\n\n${NOTE}`,
    benefits: ["A few drops cover the face", "Layers under a moisturiser"],
    recommendedFor: ["The treatment step of a daily routine", "Anyone adding one serum at a time"],
    ingredients: INGREDIENTS,
    usage:
      "Press a few drops into clean skin, then follow with a moisturiser. Try a patch test first.",
  },
  moisturise: {
    description: `A cream for the moisturising step, used after serum.\n\n${NOTE}`,
    benefits: ["Moisturises the skin", "Finishes an evening routine"],
    recommendedFor: ["The moisturising step of a daily routine", "Skin that feels dry"],
    ingredients: INGREDIENTS,
    usage: "Smooth a small amount over the face and neck as the last step. Try a patch test first.",
  },
  protect: {
    description: `A daytime product for the last step of a morning routine.\n\n${NOTE}`,
    benefits: ["Finishes a morning routine", "Goes on over a moisturiser"],
    recommendedFor: ["The final morning step", "Daytime use"],
    ingredients: INGREDIENTS,
    usage: "Apply evenly as the last step of your morning routine. Try a patch test first.",
  },
  hair: {
    description: `A wash-day product for hair and scalp.\n\n${NOTE}`,
    benefits: ["Made for wash day", "Rinses out with water"],
    recommendedFor: ["Regular wash days"],
    ingredients: INGREDIENTS,
    usage: "Work through wet hair, leave briefly, then rinse well. Avoid the eye area.",
  },
  bundle: {
    description: `A set of products that work together as a simple routine.\n\n${NOTE}`,
    benefits: ["Several routine steps in one order", "Costs less than its regular set price"],
    recommendedFor: ["Starting a routine", "Gifting"],
    ingredients: ["See each product in the set for its own ingredients"],
    usage: "Use the products in routine order: cleanse, tone, then moisturise.",
  },
};

export function sampleCopy(product: { routineStep: SampleProduct["routineStep"] }): SampleCopy {
  return COPY[product.routineStep ?? "hair"];
}

export const BUNDLE_COPY = COPY.bundle;
