import { z } from "zod";
import { normalizePkPhone } from "@/lib/phone";

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Enter a web address of at least 2 characters.")
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only.");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .nullish()
    .transform((value) => value || null);

const body = z.string().max(40_000, "The text is too long.").default("");

export const postInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Enter a title.")
    .max(160, "Keep the title under 160 characters."),
  slug: slugField,
  excerpt: z.string().trim().max(300, "Keep the summary under 300 characters.").default(""),
  body,
  categoryId: z
    .string()
    .regex(/^(?:[a-f0-9]{24})?$/i, "Choose a valid category.")
    .nullish()
    .transform((value) => value || null),
  status: z.enum(["draft", "published"], { message: "Choose draft or published." }),
  seoTitle: optionalText(70),
  seoDescription: optionalText(180),
});

export const pageInputSchema = z.object({
  title: z.string().trim().min(3, "Enter a title.").max(160),
  slug: slugField,
  body,
  published: z.boolean(),
  isTemplate: z.boolean(),
  seoTitle: optionalText(70),
  seoDescription: optionalText(180),
});

/** The public contact form. The website field is a hidden trap for automated form fillers. */
export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.email("Enter a valid email address.").max(254),
  phone: z
    .string()
    .trim()
    .max(20)
    .nullish()
    .refine(
      (value) => !value || normalizePkPhone(value) !== null,
      "Enter a valid mobile number, such as 03XXXXXXXXX.",
    )
    .transform((value) => (value ? normalizePkPhone(value) : null)),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more, at least 10 characters.")
    .max(3000, "Keep the message under 3000 characters."),
  website: z.string().max(200).nullish(),
});

export type PostInput = z.infer<typeof postInputSchema>;
export type PageInput = z.infer<typeof pageInputSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
