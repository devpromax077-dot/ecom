import { z } from "zod";
import { ADMIN_TARGET_STATUSES } from "@/lib/order-rules";

export const orderNumberSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^LS-\d{6}$/, "Enter an order number such as LS-000001.");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .nullish()
    .transform((value) => value ?? "");

export const transitionSchema = z
  .object({
    number: orderNumberSchema,
    to: z.enum(ADMIN_TARGET_STATUSES, { message: "Choose where to move this order." }),
    note: optionalText(300),
    courier: z
      .string()
      .trim()
      .max(60, "Keep the courier name under 60 characters.")
      .nullish()
      .transform((value) => value || null),
    trackingNumber: z
      .string()
      .trim()
      .max(80, "Keep the tracking number under 80 characters.")
      .nullish()
      .transform((value) => value || null),
  })
  .superRefine((value, context) => {
    if (value.to === "shipped" && !value.courier) {
      context.addIssue({
        code: "custom",
        path: ["courier"],
        message: "Enter the courier company.",
      });
    }
  });

export const refundSchema = z.object({
  number: orderNumberSchema,
  amount: z
    .number({ message: "Enter the refund amount." })
    .int("Enter whole rupees.")
    .min(1, "The refund must be at least Rs 1.")
    .max(10_000_000, "That amount is too large."),
  reason: z
    .string()
    .trim()
    .min(2, "Say why the order is being refunded.")
    .max(200, "Keep the reason under 200 characters."),
});

export type TransitionInput = z.infer<typeof transitionSchema>;
export type RefundInput = z.infer<typeof refundSchema>;
