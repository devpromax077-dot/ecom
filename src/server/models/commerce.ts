import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

import { ORDER_STATUSES } from "@/lib/order-rules";

const { ObjectId } = Schema.Types;

/** Customers are stored by Better Auth in the `user` collection, keyed by string id. */

const cartSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true },
    items: {
      type: [
        {
          product: { type: ObjectId, ref: "Product", required: true },
          variantSku: { type: String, default: null },
          quantity: { type: Number, required: true, min: 1, max: 99, validate: Number.isInteger },
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);

const wishlistSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true },
    products: { type: [{ type: ObjectId, ref: "Product" }], default: [] },
  },
  { timestamps: true },
);

const orderLineSchema = new Schema(
  {
    product: { type: ObjectId, ref: "Product", required: true },
    variantSku: { type: String, default: null },
    name: { type: String, required: true },
    variantTitle: { type: String, default: null },
    image: { type: String, default: null },
    unitPrice: { type: Number, required: true, min: 0, validate: Number.isInteger },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    lineTotal: { type: Number, required: true, min: 0, validate: Number.isInteger },
    // The stock taken when the order was placed, so a cancellation puts back exactly that.
    deductions: {
      type: [
        {
          product: { type: ObjectId, ref: "Product", required: true },
          variantSku: { type: String, default: null },
          quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
          _id: false,
        },
      ],
      default: [],
    },
  },
  { _id: false },
);

export { ORDER_STATUSES };

const orderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    userId: { type: String, default: null },
    contact: {
      name: { type: String, required: true, trim: true, maxlength: 120 },
      phone: { type: String, required: true },
      email: { type: String, required: true, lowercase: true, trim: true },
    },
    address: {
      city: { type: String, required: true, trim: true, maxlength: 80 },
      line1: { type: String, required: true, trim: true, maxlength: 240 },
      postalCode: { type: String, default: null },
      notes: { type: String, default: "", maxlength: 500 },
    },
    items: { type: [orderLineSchema], required: true },
    subtotal: { type: Number, required: true, min: 0, validate: Number.isInteger },
    discount: { type: Number, required: true, min: 0, validate: Number.isInteger },
    shipping: { type: Number, required: true, min: 0, validate: Number.isInteger },
    total: { type: Number, required: true, min: 0, validate: Number.isInteger },
    coupon: {
      code: { type: String, default: null },
      discount: { type: Number, default: 0 },
      freeShipping: { type: Boolean, default: false },
    },
    paymentMethod: { type: String, enum: ["cod"], default: "cod" },
    paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
    status: { type: String, enum: ORDER_STATUSES, default: "pending" },
    history: {
      type: [
        {
          status: String,
          at: Date,
          note: { type: String, default: "" },
          by: { type: String, default: null },
        },
      ],
      default: [],
    },
    shipment: {
      courier: { type: String, default: null },
      trackingNumber: { type: String, default: null },
      shippedAt: { type: Date, default: null },
    },
    refunds: {
      type: [{ amount: Number, reason: String, at: Date }],
      default: [],
    },
    idempotencyKey: { type: String, default: null },
  },
  { timestamps: true },
);

orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ "contact.phone": 1, number: 1 });

const reviewSchema = new Schema(
  {
    product: { type: ObjectId, ref: "Product", required: true },
    userId: { type: String, required: true },
    order: { type: ObjectId, ref: "Order", default: null },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    title: { type: String, default: "", maxlength: 120 },
    body: { type: String, default: "", maxlength: 2000 },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    verifiedBuyer: { type: Boolean, default: false },
  },
  { timestamps: true },
);

reviewSchema.index({ product: 1, userId: 1 }, { unique: true });
reviewSchema.index({ product: 1, status: 1 });

const couponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ["percent", "fixed", "free_shipping"], required: true },
    value: { type: Number, required: true, min: 0, default: 0 },
    minSubtotal: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, default: null, min: 0 },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
    usageLimit: { type: Number, default: null, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type OrderDoc = InferSchemaType<typeof orderSchema> & { _id: Types.ObjectId };

export const Cart = defineModel("Cart", cartSchema);
export const Wishlist = defineModel("Wishlist", wishlistSchema);
export const Order = defineModel("Order", orderSchema);
export const Review = defineModel("Review", reviewSchema);
export const Coupon = defineModel("Coupon", couponSchema);
