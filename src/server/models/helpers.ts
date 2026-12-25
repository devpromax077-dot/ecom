import mongoose, { type Model, type Schema } from "mongoose";

/**
 * Reuse compiled models across hot reloads; Mongoose throws on recompiling a name.
 */
export function defineModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}

/**
 * Whole-rupee check for optional money fields. Mongoose runs custom validators on
 * null too, so a plain `Number.isInteger` rejects an unset (null) sale price.
 */
export const optionalWholeRupees = {
  validator: (value: unknown) => value === null || value === undefined || Number.isInteger(value),
  message: "{PATH} must be a whole number of rupees",
};
