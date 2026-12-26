import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Confirmation links carry a token that only the order's buyer receives. It is an HMAC of the
 * order number, so it cannot be guessed from the sequential numbers, and it needs no database.
 */
const LABEL = "lumera:order-access:v1";

export function signOrderAccess(orderNumber: string, secret: string): string {
  return createHmac("sha256", secret).update(`${LABEL}:${orderNumber}`).digest("base64url");
}

/** The buyer of an order, or anyone holding its confirmation token, may see it. */
export function canViewOrder(
  order: { number: string; userId: string | null },
  viewer: { userId: string | null; token: string | null },
  secret: string,
): boolean {
  const owner = viewer.userId !== null && order.userId === viewer.userId;
  return owner || verifyOrderAccess(order.number, viewer.token, secret);
}

export function verifyOrderAccess(
  orderNumber: string,
  token: string | null | undefined,
  secret: string,
): boolean {
  if (!token) return false;
  const expected = Buffer.from(signOrderAccess(orderNumber, secret));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
