import { Schema } from "mongoose";
import { defineModel } from "./helpers";

/** Atomic sequence counters, e.g. order numbers. */
const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  { versionKey: false },
);

const auditLogSchema = new Schema(
  {
    actorId: { type: String, required: true },
    action: { type: String, required: true },
    target: { type: String, default: null },
    meta: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditLogSchema.index({ actorId: 1, createdAt: -1 });

const rateLimitSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 0 },
    resetAt: { type: Date, required: true },
  },
  { versionKey: false },
);
// TTL: MongoDB removes the bucket once its window has ended.
rateLimitSchema.index({ resetAt: 1 }, { expireAfterSeconds: 0 });

export const Counter = defineModel("Counter", counterSchema);
export const AuditLog = defineModel("AuditLog", auditLogSchema);
export const RateLimit = defineModel("RateLimit", rateLimitSchema);
