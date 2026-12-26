import { z } from "zod";
import { normalizePkPhone } from "@/lib/phone";

/** Input shapes for the cart, checkout and order-tracking actions. Shared by client and server. */

export const cartLineSchema = z.object({
  productId: z.string().regex(/^[a-f0-9]{24}$/i, "Unknown product."),
  variantSku: z.string().trim().min(1).max(64).nullish(),
  quantity: z.number().int().min(1).max(99),
});

export const cartLinesSchema = z.array(cartLineSchema).max(50, "Your cart has too many items.");

export const pricingRequestSchema = z.object({
  lines: cartLinesSchema,
  couponCode: z.string().trim().max(32).nullish(),
  city: z.string().trim().max(80).nullish(),
});

const phoneField = z
  .string()
  .trim()
  .min(1, "Enter your mobile number.")
  .max(20)
  .refine((value) => normalizePkPhone(value) !== null, {
    message: "Enter a valid mobile number, such as 03XXXXXXXXX.",
  });

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  phone: phoneField,
  email: z.email("Enter a valid email address.").max(160),
  city: z.string().trim().min(2, "Choose your city.").max(80),
  line1: z.string().trim().min(5, "Enter your street address.").max(240),
  postalCode: z
    .string()
    .trim()
    .regex(/^(\d{5})?$/, "Postal code is five digits, or leave it empty.")
    .nullish(),
  notes: z.string().trim().max(500).nullish(),
  couponCode: z.string().trim().max(32).nullish(),
  expectedTotal: z.number().int().min(0).nullish(),
  lines: cartLinesSchema.min(1, "Your cart is empty."),
  idempotencyKey: z.string().min(8).max(80),
});

export const trackingSchema = z.object({
  number: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^LS-\d{6}$/, "Enter the order number, such as LS-000001."),
  phone: phoneField,
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type TrackingInput = z.infer<typeof trackingSchema>;
