"use server";

import "server-only";
import { headers } from "next/headers";
import { ZodError } from "zod";
import { ContentError, submitContactMessage } from "@/server/services/content";
import { contactSchema } from "@/validation/content";

/** The public contact form. Anyone can call it, so it validates everything and limits frequency. */

export type ContactResult =
  { ok: true } | { ok: false; code: string; message: string; fieldErrors: Record<string, string> };

async function clientAddress(): Promise<string | null> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || null;
  return list.get("x-real-ip");
}

export async function submitContactAction(raw: unknown): Promise<ContactResult> {
  try {
    const input = contactSchema.parse(raw);
    // A filled-in hidden field means a script, so report success without saving anything.
    if (input.website && input.website.trim() !== "") return { ok: true };
    await submitContactMessage(input, await clientAddress());
    return { ok: true };
  } catch (error) {
    if (error instanceof ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of error.issues) {
        const key = issue.path.join(".");
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return {
        ok: false,
        code: "INVALID_INPUT",
        message: "Check the highlighted fields.",
        fieldErrors,
      };
    }
    if (error instanceof ContentError) {
      return { ok: false, code: error.code, message: error.message, fieldErrors: {} };
    }
    throw error;
  }
}
