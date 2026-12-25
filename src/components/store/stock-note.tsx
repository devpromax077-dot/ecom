import type { StockStatus } from "@/lib/storefront-rules";

export function StockNote({ stock, available }: { stock: StockStatus; available: number }) {
  if (stock === "out") {
    return <p className="text-danger text-sm font-semibold">Out of stock</p>;
  }
  if (stock === "low") {
    return <p className="text-ink text-sm font-semibold">Only {available} left</p>;
  }
  return <p className="text-success text-sm font-semibold">In stock</p>;
}
