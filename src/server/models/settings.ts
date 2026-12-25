import { Schema } from "mongoose";
import { defineModel, optionalWholeRupees } from "./helpers";

/** Singleton documents: one row each, keyed by "default". */

const websiteSettingsSchema = new Schema(
  {
    key: { type: String, default: "default", unique: true },
    brandName: { type: String, required: true, maxlength: 80 },
    tagline: { type: String, default: "", maxlength: 160 },
    announcement: { type: String, default: "", maxlength: 200 },
    contactEmail: { type: String, default: null },
    contactPhone: { type: String, default: null },
    social: {
      instagram: { type: String, default: null },
      facebook: { type: String, default: null },
      tiktok: { type: String, default: null },
    },
    seoTitle: { type: String, default: null, maxlength: 70 },
    seoDescription: { type: String, default: null, maxlength: 180 },
  },
  { timestamps: true },
);

const shippingSettingsSchema = new Schema(
  {
    key: { type: String, default: "default", unique: true },
    flatRate: { type: Number, required: true, min: 0, validate: Number.isInteger },
    freeThreshold: { type: Number, default: null, min: 0, validate: optionalWholeRupees },
    cityOverrides: {
      type: [{ city: String, flatRate: { type: Number, min: 0 } }],
      default: [],
    },
  },
  { timestamps: true },
);

const paymentSettingsSchema = new Schema(
  {
    key: { type: String, default: "default", unique: true },
    codEnabled: { type: Boolean, default: true },
    codMaxOrderValue: { type: Number, default: null, min: 0 },
    // Gateways are configured here as enabled flags only; secrets live in env.
    gateways: {
      type: [{ provider: String, enabled: { type: Boolean, default: false } }],
      default: [],
    },
  },
  { timestamps: true },
);

export const WebsiteSettings = defineModel("WebsiteSettings", websiteSettingsSchema);
export const ShippingSettings = defineModel("ShippingSettings", shippingSettingsSchema);
export const PaymentSettings = defineModel("PaymentSettings", paymentSettingsSchema);
