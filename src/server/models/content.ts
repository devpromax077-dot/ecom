import { Schema, type InferSchemaType, type Types } from "mongoose";
import { defineModel } from "./helpers";

const { ObjectId } = Schema.Types;

const bannerSchema = new Schema(
  {
    placement: { type: String, required: true, index: true },
    desktopImage: { type: String, default: null },
    mobileImage: { type: String, default: null },
    eyebrow: { type: String, default: "", maxlength: 80 },
    headline: { type: String, required: true, maxlength: 160 },
    body: { type: String, default: "", maxlength: 400 },
    linkLabel: { type: String, default: "", maxlength: 60 },
    linkHref: { type: String, default: null },
    order: { type: Number, default: 0 },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
bannerSchema.index({ placement: 1, active: 1, order: 1 });

const blogCategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  },
  { timestamps: true },
);

const blogPostSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    excerpt: { type: String, default: "", maxlength: 300 },
    body: { type: String, default: "" },
    cover: { type: String, default: null },
    category: { type: ObjectId, ref: "BlogCategory", default: null },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    publishedAt: { type: Date, default: null },
    seoTitle: { type: String, default: null, maxlength: 70 },
    seoDescription: { type: String, default: null, maxlength: 180 },
  },
  { timestamps: true },
);
blogPostSchema.index({ status: 1, publishedAt: -1 });

const pageSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    body: { type: String, default: "" },
    // Policy pages ship as templates that need the store owner's legal review.
    isTemplate: { type: Boolean, default: false },
    published: { type: Boolean, default: false },
    seoTitle: { type: String, default: null, maxlength: 70 },
    seoDescription: { type: String, default: null, maxlength: 180 },
  },
  { timestamps: true },
);

const navigationMenuSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    items: {
      type: [{ label: String, href: String, order: { type: Number, default: 0 } }],
      default: [],
    },
  },
  { timestamps: true },
);

const contactMessageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: null },
    message: { type: String, required: true, maxlength: 3000 },
    status: { type: String, enum: ["new", "handled"], default: "new" },
    ip: { type: String, default: null },
  },
  { timestamps: true },
);
contactMessageSchema.index({ status: 1, createdAt: -1 });

export type BannerDoc = InferSchemaType<typeof bannerSchema> & { _id: Types.ObjectId };

export const Banner = defineModel("Banner", bannerSchema);
export const BlogCategory = defineModel("BlogCategory", blogCategorySchema);
export const BlogPost = defineModel("BlogPost", blogPostSchema);
export const Page = defineModel("Page", pageSchema);
export const NavigationMenu = defineModel("NavigationMenu", navigationMenuSchema);
export const ContactMessage = defineModel("ContactMessage", contactMessageSchema);
