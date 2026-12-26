import "server-only";
import { Types } from "mongoose";
import { connectDb } from "@/server/db/connect";
import { Coupon, Product, type ProductDoc } from "@/server/models";
import {
  computeShipping,
  computeTotals,
  effectiveUnitPrice,
  evaluateCoupon,
  type CouponFailure,
  type CouponRule,
} from "@/lib/pricing";
import { MAX_LINES, MAX_QUANTITY, type CartLine } from "@/lib/cart-rules";
import { loadShippingRule } from "./shipping";

/**
 * Read-only cart pricing for the cart and checkout pages. It applies the same rules the
 * order transaction applies, but writes nothing. The order service re-prices everything
 * inside its transaction, so a stale or tampered cart cannot change what is charged.
 */

export type CartProblem = "unavailable" | "invalid_option" | "out_of_stock";

export type CartLinePricing = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  variantSku: string | null;
  variantTitle: string | null;
  unitPrice: number;
  compareAt: number | null;
  quantity: number;
  available: number;
  lineTotal: number;
  problem: CartProblem | null;
  problemMessage: string | null;
};

export type CouponStatus = {
  code: string;
  applied: boolean;
  message: string | null;
};

export type CartPricing = {
  lines: CartLinePricing[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  freeThreshold: number | null;
  amountToFreeShipping: number | null;
  coupon: CouponStatus | null;
  canCheckout: boolean;
};

export type PriceCartInput = {
  lines: CartLine[];
  couponCode?: string | null;
  city?: string | null;
  now?: Date;
};

const COUPON_MESSAGES: Record<CouponFailure | "not_found", string> = {
  not_found: "That coupon code is not valid.",
  inactive: "This coupon is not active.",
  not_started: "This coupon is not active yet.",
  expired: "This coupon has expired.",
  exhausted: "This coupon has been used up.",
  min_subtotal: "Add more items to your cart to use this coupon.",
};

const PROBLEM_MESSAGES: Record<CartProblem, string> = {
  unavailable: "This product is no longer available.",
  invalid_option: "Please choose a valid option for this product.",
  out_of_stock: "Sold out.",
};

function isObjectId(value: string): boolean {
  return Types.ObjectId.isValid(value) && String(new Types.ObjectId(value)) === value;
}

function availableOf(doc: { stock: number; variants?: { stock: number }[] }): number {
  return doc.variants?.length
    ? doc.variants.reduce((sum, variant) => sum + variant.stock, 0)
    : doc.stock;
}

export async function priceCart(input: PriceCartInput): Promise<CartPricing> {
  await connectDb();
  const now = input.now ?? new Date();
  const lines = input.lines.slice(0, MAX_LINES);

  const ids = [...new Set(lines.map((line) => line.productId))].filter(isObjectId);
  const products = (await Product.find({
    _id: { $in: ids.map((id) => new Types.ObjectId(id)) },
    status: "published",
  }).lean()) as unknown as ProductDoc[];
  const byId = new Map(products.map((product) => [String(product._id), product]));

  const componentIds = [
    ...new Set(
      products.flatMap((product) =>
        (product.bundleItems ?? []).map((item) => String(item.product)),
      ),
    ),
  ];
  const components = componentIds.length
    ? ((await Product.find({
        _id: { $in: componentIds.map((id) => new Types.ObjectId(id)) },
        status: "published",
      }).lean()) as unknown as ProductDoc[])
    : [];
  const componentById = new Map(components.map((component) => [String(component._id), component]));

  const priced: CartLinePricing[] = lines.map((line) => {
    const quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(line.quantity)));
    const product = byId.get(line.productId);
    const base = {
      productId: line.productId,
      slug: "",
      name: "",
      image: null,
      variantSku: null,
      variantTitle: null,
      unitPrice: 0,
      compareAt: null,
      quantity,
      available: 0,
      lineTotal: 0,
    };
    const fail = (problem: CartProblem, overrides: Partial<CartLinePricing> = {}) => ({
      ...base,
      ...overrides,
      problem,
      problemMessage: PROBLEM_MESSAGES[problem],
    });

    if (!product) return fail("unavailable", { name: "Unavailable product" });

    const variants = product.variants ?? [];
    const hasVariants = variants.length > 0;
    let unitPrice: number;
    let compareAt: number | null = null;
    let variantTitle: string | null = null;
    let image = product.images?.[0] ?? null;
    let available: number;

    if (hasVariants) {
      const variant = variants.find((candidate) => candidate.sku === line.variantSku);
      if (!variant) {
        return fail("invalid_option", { slug: product.slug, name: product.name, image });
      }
      unitPrice = effectiveUnitPrice(variant.price, variant.salePrice ?? null);
      compareAt = unitPrice < variant.price ? variant.price : null;
      variantTitle = variant.title;
      image = variant.image ?? image;
      available = variant.stock;
    } else {
      if (line.variantSku) {
        return fail("invalid_option", { slug: product.slug, name: product.name, image });
      }
      unitPrice = effectiveUnitPrice(product.regularPrice, product.salePrice ?? null);
      compareAt = unitPrice < product.regularPrice ? product.regularPrice : null;
      available = product.stock;
    }

    const bundleItems = product.bundleItems ?? [];
    if (bundleItems.length > 0) {
      // A bundle is only as available as its scarcest component, in whole bundles.
      const counts = bundleItems.map((item) => {
        const component = componentById.get(String(item.product));
        return component ? Math.floor(availableOf(component) / item.quantity) : 0;
      });
      available = counts.length ? Math.min(...counts) : 0;
    }

    const problem: CartProblem | null = quantity > available ? "out_of_stock" : null;
    const line_ = {
      ...base,
      slug: product.slug,
      name: product.name,
      image,
      variantSku: hasVariants ? (line.variantSku ?? null) : null,
      variantTitle,
      unitPrice,
      compareAt,
      available,
      lineTotal: unitPrice * quantity,
    };
    if (problem) {
      return {
        ...line_,
        problem,
        problemMessage: available > 0 ? `Only ${available} left.` : PROBLEM_MESSAGES.out_of_stock,
      };
    }
    return { ...line_, problem: null, problemMessage: null };
  });

  const subtotal = priced.reduce((sum, line) => (line.problem ? sum : sum + line.lineTotal), 0);

  let coupon: CouponStatus | null = null;
  let freeShipping = false;
  let discount = 0;
  if (input.couponCode?.trim()) {
    const code = input.couponCode.trim().toUpperCase();
    const rule = await Coupon.findOne({ code }).lean();
    if (!rule) {
      coupon = { code, applied: false, message: COUPON_MESSAGES.not_found };
    } else {
      const evaluated = evaluateCoupon(rule as unknown as CouponRule, subtotal, now);
      if (evaluated.ok) {
        coupon = { code, applied: true, message: null };
        discount = evaluated.discount;
        freeShipping = evaluated.freeShipping;
      } else {
        coupon = { code, applied: false, message: COUPON_MESSAGES[evaluated.reason] };
      }
    }
  }

  const rule = await loadShippingRule(input.city ?? "");
  const shipping = computeShipping(subtotal, rule, freeShipping);
  const totals = computeTotals({ subtotal, discount, shipping });
  const threshold = rule.freeThreshold;
  const amountToFreeShipping =
    threshold !== null && !freeShipping && shipping > 0 && subtotal < threshold
      ? threshold - subtotal
      : null;

  const hasProblems = priced.some((line) => line.problem !== null);
  const couponBlocks = coupon !== null && !coupon.applied;

  return {
    lines: priced,
    subtotal: totals.subtotal,
    discount: totals.discount,
    shipping: totals.shipping,
    total: totals.total,
    freeThreshold: threshold,
    amountToFreeShipping,
    coupon,
    canCheckout: priced.length > 0 && !hasProblems && !couponBlocks,
  };
}
