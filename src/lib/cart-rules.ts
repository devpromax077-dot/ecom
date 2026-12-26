/** Pure cart rules, shared by the browser cart and the server. */

export const MAX_LINES = 50;
export const MAX_QUANTITY = 99;

export type CartLine = {
  productId: string;
  variantSku: string | null;
  quantity: number;
};

/** One line per product and option: adding the same choice again raises the quantity. */
export function lineKey(line: Pick<CartLine, "productId" | "variantSku">): string {
  return `${line.productId}|${line.variantSku ?? ""}`;
}

/** Combines two carts. Matching lines add up, capped at the maximum quantity. */
export function mergeLines(base: CartLine[], extra: CartLine[]): CartLine[] {
  const merged = new Map<string, CartLine>();
  for (const line of [...base, ...extra]) {
    const key = lineKey(line);
    const existing = merged.get(key);
    if (existing) {
      existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + line.quantity);
    } else {
      merged.set(key, { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity) });
    }
  }
  return [...merged.values()].slice(0, MAX_LINES);
}

export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(value)));
}
