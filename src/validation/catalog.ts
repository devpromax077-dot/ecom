import { z } from "zod";
import { isAllowedImageUrl, PRODUCT_STATUSES, ROUTINE_STEPS } from "@/lib/catalog-rules";

/** Shared by the admin forms and the Server Actions. Every action re-validates its input. */

const MAX_RUPEES = 1_000_000;

const wholeRupees = z
  .number({ error: "Enter a whole number of rupees." })
  .int("Use whole rupees, without decimals.")
  .min(0, "Price cannot be negative.")
  .max(MAX_RUPEES, "Price is too high.");

const optionalRupees = wholeRupees.nullable();

const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine(isAllowedImageUrl, "Images must be uploaded files or https links.");

const optionalText = (max: number) => z.string().trim().max(max);

const stockCount = z
  .number({ error: "Enter a stock count." })
  .int("Stock must be a whole number.")
  .min(0, "Stock cannot be negative.")
  .max(100_000);

const objectIdString = z.string().regex(/^[a-f0-9]{24}$/i, "Choose a valid option.");

export const variantInputSchema = z
  .object({
    sku: z.string().trim().min(1, "SKU is required.").max(64),
    title: z.string().trim().min(1, "Variant name is required.").max(120),
    price: wholeRupees,
    salePrice: optionalRupees,
    stock: stockCount,
    image: imageUrl.nullable(),
  })
  .superRefine((variant, ctx) => {
    if (variant.salePrice !== null && variant.salePrice >= variant.price) {
      ctx.addIssue({
        code: "custom",
        path: ["salePrice"],
        message: "Sale price must be lower than the price.",
      });
    }
  });

export const productInputSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(160),
    slug: z.string().trim().max(100),
    sku: z.string().trim().max(64).nullable(),
    shortDescription: optionalText(300),
    description: optionalText(5000),
    regularPrice: wholeRupees.min(1, "Regular price must be above zero."),
    salePrice: optionalRupees,
    images: z.array(imageUrl).max(10, "Use up to 10 images."),
    category: objectIdString.nullable(),
    collections: z.array(objectIdString).max(20),
    routineStep: z.enum(ROUTINE_STEPS).nullable(),
    ingredients: z.array(z.string().trim().min(1).max(120)).max(50),
    benefits: z.array(z.string().trim().min(1).max(160)).max(20),
    recommendedFor: z.array(z.string().trim().min(1).max(160)).max(20),
    usage: optionalText(2000),
    variants: z.array(variantInputSchema).max(20),
    stock: stockCount,
    featured: z.boolean(),
    bestseller: z.boolean(),
    status: z.enum(PRODUCT_STATUSES),
    seoTitle: optionalText(70),
    seoDescription: optionalText(180),
  })
  .superRefine((product, ctx) => {
    if (product.salePrice !== null && product.salePrice >= product.regularPrice) {
      ctx.addIssue({
        code: "custom",
        path: ["salePrice"],
        message: "Sale price must be lower than the regular price.",
      });
    }
    const seen = new Set<string>();
    product.variants.forEach((variant, index) => {
      const key = variant.sku.toUpperCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["variants", index, "sku"],
          message: "Each variant needs its own SKU.",
        });
      }
      seen.add(key);
    });
  });

export type ProductInput = z.infer<typeof productInputSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  slug: z.string().trim().max(100),
  order: z.number().int().min(0).max(999),
  image: imageUrl.nullable(),
  seoTitle: optionalText(70),
  seoDescription: optionalText(180),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const COLLECTION_KINDS = ["type", "concern", "range", "merch"] as const;

export const collectionInputSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  slug: z.string().trim().max(100),
  kind: z.enum(COLLECTION_KINDS),
  rule: z.enum(["manual", "auto"]),
  image: imageUrl.nullable(),
  description: optionalText(2000),
  seoTitle: optionalText(70),
  seoDescription: optionalText(180),
});

export type CollectionInput = z.infer<typeof collectionInputSchema>;
