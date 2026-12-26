"use server";

import "server-only";
import { Types } from "mongoose";
import { AuthorizationError, requireUser } from "@/server/auth/guards";
import { Cart } from "@/server/models";
import { mergeLines, type CartLine } from "@/lib/cart-rules";
import { cartLinesSchema } from "@/validation/checkout";
import { ZodError } from "zod";

/**
 * Signed-in carts are kept on the account, so they follow the buyer between devices.
 * Guests keep their cart in the browser only.
 */

export type CartSyncResult =
  { ok: true; lines: CartLine[] } | { ok: false; code: string; message: string };

function parseLines(raw: unknown): CartLine[] {
  return cartLinesSchema.parse(raw).map((line) => ({
    productId: line.productId,
    variantSku: line.variantSku ?? null,
    quantity: line.quantity,
  }));
}

async function storedLines(userId: string): Promise<CartLine[]> {
  const cart = await Cart.findOne({ userId }).lean();
  return (cart?.items ?? []).map(
    (item: { product: Types.ObjectId; variantSku?: string | null; quantity: number }) => ({
      productId: String(item.product),
      variantSku: item.variantSku ?? null,
      quantity: item.quantity,
    }),
  );
}

async function writeLines(userId: string, lines: CartLine[]): Promise<void> {
  await Cart.updateOne(
    { userId },
    {
      $set: {
        items: lines.map((line) => ({
          product: new Types.ObjectId(line.productId),
          variantSku: line.variantSku,
          quantity: line.quantity,
        })),
      },
    },
    { upsert: true },
  );
}

async function run(act: (userId: string) => Promise<CartLine[]>): Promise<CartSyncResult> {
  try {
    const user = await requireUser();
    return { ok: true, lines: await act(user.id) };
  } catch (error) {
    if (error instanceof AuthorizationError)
      return { ok: false, code: error.code, message: error.message };
    if (error instanceof ZodError)
      return { ok: false, code: "INVALID_INPUT", message: "Your cart could not be saved." };
    throw error;
  }
}

/** Called at sign-in: the guest's cart is added to the saved one, and the result replaces the local cart. */
export async function mergeCartAction(raw: unknown): Promise<CartSyncResult> {
  return run(async (userId) => {
    const merged = mergeLines(await storedLines(userId), parseLines(raw));
    await writeLines(userId, merged);
    return merged;
  });
}

/** Called after each change while signed in: the saved cart becomes exactly what the buyer sees. */
export async function saveCartAction(raw: unknown): Promise<CartSyncResult> {
  return run(async (userId) => {
    const lines = mergeLines([], parseLines(raw));
    await writeLines(userId, lines);
    return lines;
  });
}

/** Loads the saved cart for a signed-in buyer. The server copy is the source of truth for them. */
export async function loadCartAction(): Promise<CartSyncResult> {
  return run((userId) => storedLines(userId));
}
