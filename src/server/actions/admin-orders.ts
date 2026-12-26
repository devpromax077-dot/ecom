"use server";

import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import { ZodError } from "zod";
import type { OrderStatus } from "@/lib/order-rules";
import { AuthorizationError, requireAdmin } from "@/server/auth/guards";
import { OrderError } from "@/server/services/errors";
import { recordRefund, transitionOrder } from "@/server/services/admin-orders";
import { refundSchema, transitionSchema } from "@/validation/admin-orders";

/** Every action is a public POST endpoint: it checks the admin role and validates its input. */

export type AdminOrderResult =
  | { ok: true; status: OrderStatus; totalRefunded?: number }
  | { ok: false; code: string; message: string; fieldErrors: Record<string, string> };

function fieldErrorsFrom(error: ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

function failure(
  code: string,
  message: string,
  fieldErrors: Record<string, string> = {},
): AdminOrderResult {
  return { ok: false, code, message, fieldErrors };
}

async function run(
  act: (actor: { id: string; name: string }) => Promise<AdminOrderResult>,
): Promise<AdminOrderResult> {
  let actor: { id: string; name: string };
  try {
    const user = await requireAdmin();
    actor = { id: user.id, name: user.name || user.email };
  } catch (error) {
    if (error instanceof AuthorizationError) return failure(error.code, error.message);
    throw error;
  }

  try {
    const result = await act(actor);
    // A cancellation puts stock back, so shoppers must see the new counts on their next request.
    updateTag("catalog");
    revalidatePath("/admin", "layout");
    return result;
  } catch (error) {
    if (error instanceof ZodError) {
      return failure("INVALID_INPUT", "Check the highlighted fields.", fieldErrorsFrom(error));
    }
    if (error instanceof OrderError) {
      return failure(error.code, error.message);
    }
    throw error;
  }
}

export async function transitionOrderAction(raw: unknown): Promise<AdminOrderResult> {
  return run(async (actor) => {
    const input = transitionSchema.parse(raw);
    const { status } = await transitionOrder(input.number, input, actor);
    return { ok: true, status };
  });
}

export async function recordRefundAction(raw: unknown): Promise<AdminOrderResult> {
  return run(async (actor) => {
    const input = refundSchema.parse(raw);
    const { status, totalRefunded } = await recordRefund(input.number, input, actor);
    return { ok: true, status, totalRefunded };
  });
}
