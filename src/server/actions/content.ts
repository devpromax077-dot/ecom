"use server";

import "server-only";
import { updateTag } from "next/cache";
import { ZodError } from "zod";
import { AuthorizationError, requireAdmin } from "@/server/auth/guards";
import { ContentError, savePage, savePost, setMessageStatus } from "@/server/services/content";
import { pageInputSchema, postInputSchema } from "@/validation/content";

/** Admin content actions. Each checks the admin role and validates its input again. */

export type ContentActionResult =
  | { ok: true; id: string }
  | { ok: false; code: string; message: string; fieldErrors: Record<string, string> };

function fieldErrorsFrom(error: ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

async function run(
  act: (actor: { id: string; name: string }) => Promise<{ id: string }>,
): Promise<ContentActionResult> {
  let actor: { id: string; name: string };
  try {
    const user = await requireAdmin();
    actor = { id: user.id, name: user.name || user.email };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { ok: false, code: error.code, message: error.message, fieldErrors: {} };
    }
    throw error;
  }

  try {
    const result = await act(actor);
    // Blog and page edits show on the storefront at once.
    updateTag("content");
    return { ok: true, id: result.id };
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        ok: false,
        code: "INVALID_INPUT",
        message: "Check the highlighted fields.",
        fieldErrors: fieldErrorsFrom(error),
      };
    }
    if (error instanceof ContentError) {
      return {
        ok: false,
        code: error.code,
        message: error.message,
        fieldErrors: error.fieldErrors,
      };
    }
    throw error;
  }
}

export async function savePostAction(
  raw: unknown,
  id: string | null,
): Promise<ContentActionResult> {
  return run((actor) => savePost(id, postInputSchema.parse(raw), actor));
}

export async function savePageAction(raw: unknown, id: string): Promise<ContentActionResult> {
  return run(async (actor) => {
    await savePage(id, pageInputSchema.parse(raw), actor);
    return { id };
  });
}

export async function setMessageStatusAction(
  id: string,
  status: "new" | "handled",
): Promise<ContentActionResult> {
  return run(async (actor) => {
    await setMessageStatus(id, status, actor);
    return { id };
  });
}
