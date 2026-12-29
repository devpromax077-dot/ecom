import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel, optionalWholeRupees } from "./helpers";

const { ObjectId } = Schema.Types;

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    parent: { type: ObjectId, ref: "Category", default: null },
    image: { type: String, default: null },
    order: { type: Number, default: 0 },
    seoTitle: { type: String, default: null, maxlength: 70 },
    seoDescription: { type: String, default: null, maxlength: 180 },
  },
  { timestamps: true },
);

const collectionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    kind: { type: String, enum: ["type", "concern", "range", "merch"], required: true },
    rule: { type: String, enum: ["manual", "auto"], default: "manual" },
    image: { type: String, default: null },
    description: { type: String, default: "", maxlength: 2000 },
    seoTitle: { type: String, default: null, maxlength: 70 },
    seoDescription: { type: String, default: null, maxlength: 180 },
  },
  { timestamps: true },
);

const variantSchema = new Schema(
  {
    sku: { type: String, required: true, trim: true, maxlength: 64 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    price: { type: Number, required: true, min: 0, validate: Number.isInteger },
    salePrice: { type: Number, default: null, min: 0, validate: optionalWholeRupees },
    stock: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
    image: { type: String, default: null },
  },
  { _id: false },
);

const bundleItemSchema = new Schema(
  {
    product: { type: ObjectId, ref: "Product", required: true },
    variantSku: { type: String, default: null },
    quantity: { type: Number, required: true, default: 1, min: 1, validate: Number.isInteger },
  },
  { _id: false },
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, default: null, trim: true, maxlength: 64 },
    shortDescription: { type: String, default: "", maxlength: 300 },
    description: { type: String, default: "", maxlength: 5000 },
    regularPrice: { type: Number, required: true, min: 0, validate: Number.isInteger },
    salePrice: { type: Number, default: null, min: 0, validate: optionalWholeRupees },
    images: { type: [String], default: [] },
    category: { type: ObjectId, ref: "Category", default: null, index: true },
    collections: { type: [{ type: ObjectId, ref: "Collection" }], default: [] },
    routineStep: {
      type: String,
      enum: ["cleanse", "tone", "treat", "moisturise", "protect", null],
      default: null,
    },
    ingredients: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    recommendedFor: { type: [String], default: [] },
    usage: { type: String, default: "", maxlength: 2000 },
    variants: { type: [variantSchema], default: [] },
    stock: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    bundleItems: { type: [bundleItemSchema], default: [] },
    relatedProducts: { type: [{ type: ObjectId, ref: "Product" }], default: [] },
    boughtTogether: { type: [{ type: ObjectId, ref: "Product" }], default: [] },
    featured: { type: Boolean, default: false },
    bestseller: { type: Boolean, default: false },
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft" },
    publishedAt: { type: Date, default: null },
    rating: {
      avg: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0, min: 0 },
    },
    soldCount: { type: Number, default: 0, min: 0 },
    isSample: { type: Boolean, default: false },
    seoTitle: { type: String, default: null, maxlength: 70 },
    seoDescription: { type: String, default: null, maxlength: 180 },
  },
  { timestamps: true },
);

// Only string SKUs are unique. A sparse index would still index explicit nulls and
// reject a second product without a SKU.
productSchema.index(
  { sku: 1 },
  { unique: true, partialFilterExpression: { sku: { $type: "string" } } },
);
productSchema.index({ "variants.sku": 1 }, { unique: true, sparse: true });
productSchema.index({ status: 1, category: 1 });
productSchema.index({ status: 1, collections: 1, regularPrice: 1 });
productSchema.index({ status: 1, bestseller: 1 });
productSchema.index({ status: 1, featured: 1 });
productSchema.index({ status: 1, publishedAt: -1 });

export type CategoryDoc = InferSchemaType<typeof categorySchema> & { _id: Types.ObjectId };
export type CollectionDoc = InferSchemaType<typeof collectionSchema> & { _id: Types.ObjectId };
export type ProductDoc = InferSchemaType<typeof productSchema> & { _id: Types.ObjectId };

export const Category = defineModel("Category", categorySchema);
export const Collection = defineModel("Collection", collectionSchema);
export const Product = defineModel("Product", productSchema);
