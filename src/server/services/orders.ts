import { Types, type ClientSession } from "mongoose";
import { normalizePkPhone } from "@/lib/phone";
import {
  computeShipping,
  computeTotals,
  effectiveUnitPrice,
  evaluateCoupon,
  type CouponRule,
} from "@/lib/pricing";
import { Counter, Coupon, Order, Product, type OrderDoc, type ProductDoc } from "@/server/models";
import { OrderError } from "./errors";
import { loadShippingRule } from "./shipping";
import { connectionForTransactions } from "@/server/db/session";

export const MAX_LINES = 50;
export const MAX_QUANTITY = 99;

export type PlaceOrderInput = {
  /** Client-generated key. Retrying with the same key returns the same order. */
  idempotencyKey: string;
  userId: string | null;
  contact: { name: string; phone: string; email: string };
  address: { city: string; line1: string; postalCode?: string | null; notes?: string };
  lines: { productId: string; variantSku?: string | null; quantity: number }[];
  couponCode?: string | null;
  /** The total the buyer saw. If the server now computes a different total, nothing is written. */
  expectedTotal?: number | null;
  now?: Date;
};

type Deduction = {
  productId: Types.ObjectId;
  variantSku: string | null;
  quantity: number;
  label: string;
};

type PricedLine = {
  productId: Types.ObjectId;
  variantSku: string | null;
  name: string;
  variantTitle: string | null;
  image: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  deductions: Deduction[];
};

function isObjectId(value: string): boolean {
  return Types.ObjectId.isValid(value) && String(new Types.ObjectId(value)) === value;
}

function duplicateKey(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
}

export async function findOrderByIdempotencyKey(key: string): Promise<OrderDoc | null> {
  return (await Order.findOne({ idempotencyKey: key }).lean()) as OrderDoc | null;
}

/** Reads and prices every line inside the transaction, so prices and stock are current at commit. */
async function priceLines(input: PlaceOrderInput, session: ClientSession): Promise<PricedLine[]> {
  if (input.lines.length === 0) throw new OrderError("EMPTY_CART", "Your cart is empty.");
  if (input.lines.length > MAX_LINES) {
    throw new OrderError("TOO_MANY_LINES", `An order can have at most ${MAX_LINES} lines.`);
  }

  for (const line of input.lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_QUANTITY) {
      throw new OrderError("INVALID_QUANTITY", `Quantity must be 1 to ${MAX_QUANTITY}.`);
    }
    if (!isObjectId(line.productId)) {
      throw new OrderError("PRODUCT_UNAVAILABLE", "A product in your cart is no longer available.");
    }
  }

  const ids = [...new Set(input.lines.map((line) => line.productId))].map(
    (id) => new Types.ObjectId(id),
  );
  const products = (await Product.find({ _id: { $in: ids }, status: "published" })
    .session(session)
    .lean()) as unknown as ProductDoc[];
  const byId = new Map(products.map((p) => [String(p._id), p]));

  // Bundle components are read in the same transaction.
  const componentIds = [
    ...new Set(products.flatMap((p) => (p.bundleItems ?? []).map((item) => String(item.product)))),
  ].map((id) => new Types.ObjectId(id));
  const components = componentIds.length
    ? ((await Product.find({ _id: { $in: componentIds }, status: "published" })
        .session(session)
        .lean()) as unknown as ProductDoc[])
    : [];
  const componentById = new Map(components.map((p) => [String(p._id), p]));

  return input.lines.map((line) => {
    const product = byId.get(line.productId);
    if (!product) {
      throw new OrderError(
        "PRODUCT_UNAVAILABLE",
        "A product in your cart is no longer available.",
        {
          productId: line.productId,
        },
      );
    }

    const hasVariants = (product.variants ?? []).length > 0;
    let unitPrice: number;
    let variantTitle: string | null = null;
    let image: string | null = product.images?.[0] ?? null;

    if (hasVariants) {
      const variant = (product.variants ?? []).find((v) => v.sku === line.variantSku);
      if (!variant) {
        throw new OrderError("INVALID_VARIANT", "Please choose a valid option for your product.", {
          productId: line.productId,
        });
      }
      unitPrice = effectiveUnitPrice(variant.price, variant.salePrice ?? null);
      variantTitle = variant.title;
      image = variant.image ?? image;
    } else {
      if (line.variantSku) {
        throw new OrderError("INVALID_VARIANT", "This product has no options to choose from.", {
          productId: line.productId,
        });
      }
      unitPrice = effectiveUnitPrice(product.regularPrice, product.salePrice ?? null);
    }

    const bundleItems = product.bundleItems ?? [];
    let deductions: Deduction[];

    if (bundleItems.length > 0) {
      // A bundle has no stock of its own: each component is deducted instead.
      deductions = bundleItems.map((item) => {
        const component = componentById.get(String(item.product));
        if (!component) {
          throw new OrderError("INVALID_BUNDLE", "A bundle component is unavailable.", {
            productId: line.productId,
          });
        }
        if ((component.bundleItems ?? []).length > 0) {
          throw new OrderError("INVALID_BUNDLE", "Bundles cannot contain other bundles.");
        }
        return {
          productId: component._id,
          variantSku: item.variantSku ?? null,
          quantity: item.quantity * line.quantity,
          label: component.name,
        };
      });
    } else {
      deductions = [
        {
          productId: product._id,
          variantSku: hasVariants ? (line.variantSku ?? null) : null,
          quantity: line.quantity,
          label: variantTitle ? `${product.name} (${variantTitle})` : product.name,
        },
      ];
    }

    return {
      productId: product._id,
      variantSku: hasVariants ? (line.variantSku ?? null) : null,
      name: product.name,
      variantTitle,
      image,
      unitPrice,
      quantity: line.quantity,
      lineTotal: unitPrice * line.quantity,
      deductions,
    };
  });
}

/** Merges deductions so one component used in several lines is decremented once. */
function mergeDeductions(lines: PricedLine[]): Deduction[] {
  const merged = new Map<string, Deduction>();
  for (const d of lines.flatMap((line) => line.deductions)) {
    const key = `${d.productId}|${d.variantSku ?? ""}`;
    const existing = merged.get(key);
    if (existing) existing.quantity += d.quantity;
    else merged.set(key, { ...d });
  }
  return [...merged.values()];
}

/**
 * Conditional decrement: succeeds only if enough stock remains. Under concurrent
 * orders exactly one of two competing purchases of the last unit matches.
 */
async function decrementStock(d: Deduction, session: ClientSession): Promise<void> {
  const result = d.variantSku
    ? await Product.updateOne(
        {
          _id: d.productId,
          variants: { $elemMatch: { sku: d.variantSku, stock: { $gte: d.quantity } } },
        },
        { $inc: { "variants.$.stock": -d.quantity } },
        { session },
      )
    : await Product.updateOne(
        { _id: d.productId, variants: { $size: 0 }, stock: { $gte: d.quantity } },
        { $inc: { stock: -d.quantity } },
        { session },
      );

  if (result.matchedCount === 0) {
    throw new OrderError(
      "OUT_OF_STOCK",
      `Sorry, ${d.label} is no longer available in that quantity.`,
      {
        label: d.label,
        requested: d.quantity,
      },
    );
  }
}

async function consumeCoupon(code: string, session: ClientSession): Promise<void> {
  const result = await Coupon.updateOne(
    {
      code,
      active: true,
      $or: [{ usageLimit: null }, { $expr: { $lt: ["$usedCount", "$usageLimit"] } }],
    },
    { $inc: { usedCount: 1 } },
    { session },
  );
  if (result.matchedCount === 0) {
    throw new OrderError("COUPON_INVALID", "This coupon can no longer be used.", {
      reason: "exhausted",
    });
  }
}

async function nextOrderNumber(session: ClientSession): Promise<string> {
  const counter = await Counter.findByIdAndUpdate(
    "order",
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after", session },
  );
  return `LS-${String(counter?.seq ?? 1).padStart(6, "0")}`;
}

/**
 * Places a COD order. Stock, coupon usage, the order number and the order document
 * are all written in one transaction: any failure leaves no partial state.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<OrderDoc> {
  const existing = await findOrderByIdempotencyKey(input.idempotencyKey);
  if (existing) return existing;

  const phone = normalizePkPhone(input.contact.phone);
  if (!phone) {
    throw new OrderError(
      "INVALID_PHONE",
      "Enter a valid Pakistani mobile number, such as 03XXXXXXXXX.",
    );
  }

  const now = input.now ?? new Date();
  const connection = await connectionForTransactions();
  const session = await connection.startSession();

  try {
    let created: OrderDoc | undefined;

    await session.withTransaction(async () => {
      const lines = await priceLines(input, session);
      const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);

      let coupon: CouponRule | null = null;
      let couponCode: string | null = null;
      let couponResult: { discount: number; freeShipping: boolean } = {
        discount: 0,
        freeShipping: false,
      };

      if (input.couponCode) {
        couponCode = input.couponCode.trim().toUpperCase();
        const rule = await Coupon.findOne({ code: couponCode }).session(session).lean();
        if (!rule) {
          throw new OrderError("COUPON_INVALID", "That coupon code is not valid.", {
            reason: "not_found",
          });
        }
        coupon = rule as unknown as CouponRule;
        const evaluated = evaluateCoupon(coupon, subtotal, now);
        if (!evaluated.ok) {
          throw new OrderError("COUPON_INVALID", "That coupon code cannot be used on this order.", {
            reason: evaluated.reason,
          });
        }
        couponResult = { discount: evaluated.discount, freeShipping: evaluated.freeShipping };
      }

      const rule = await loadShippingRule(input.address.city, session);
      const shipping = computeShipping(subtotal, rule, couponResult.freeShipping);
      const totals = computeTotals({ subtotal, discount: couponResult.discount, shipping });
      if (
        input.expectedTotal !== undefined &&
        input.expectedTotal !== null &&
        input.expectedTotal !== totals.total
      ) {
        throw new OrderError(
          "PRICE_CHANGED",
          "Prices or delivery charges changed. Review your order and try again.",
          { total: totals.total },
        );
      }

      for (const deduction of mergeDeductions(lines)) {
        await decrementStock(deduction, session);
      }
      for (const line of lines) {
        await Product.updateOne(
          { _id: line.productId },
          { $inc: { soldCount: line.quantity } },
          { session },
        );
      }

      if (couponCode) await consumeCoupon(couponCode, session);

      const number = await nextOrderNumber(session);
      const [order] = await Order.create(
        [
          {
            number,
            userId: input.userId,
            contact: { name: input.contact.name, phone, email: input.contact.email },
            address: {
              city: input.address.city,
              line1: input.address.line1,
              postalCode: input.address.postalCode ?? null,
              notes: input.address.notes ?? "",
            },
            items: lines.map((line) => ({
              product: line.productId,
              variantSku: line.variantSku,
              name: line.name,
              variantTitle: line.variantTitle,
              image: line.image,
              unitPrice: line.unitPrice,
              quantity: line.quantity,
              lineTotal: line.lineTotal,
              deductions: line.deductions.map((d) => ({
                product: d.productId,
                variantSku: d.variantSku,
                quantity: d.quantity,
              })),
            })),
            subtotal: totals.subtotal,
            discount: totals.discount,
            shipping: totals.shipping,
            total: totals.total,
            coupon: {
              code: couponCode,
              discount: couponResult.discount,
              freeShipping: couponResult.freeShipping,
            },
            paymentMethod: "cod",
            paymentStatus: "unpaid",
            status: "pending",
            history: [{ status: "pending", at: now, note: "Order placed" }],
            idempotencyKey: input.idempotencyKey,
          },
        ],
        { session },
      );
      created = order;
    });

    if (!created) throw new Error("Order transaction finished without an order.");
    return created;
  } catch (error) {
    // Another request with the same key committed first: return that order.
    if (duplicateKey(error)) {
      const winner = await findOrderByIdempotencyKey(input.idempotencyKey);
      if (winner) return winner;
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
