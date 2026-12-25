import mongoose from "mongoose";
import { inject } from "vitest";

export async function connectTestDb(): Promise<void> {
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(inject("mongoUri"), { serverSelectionTimeoutMS: 20_000 });
  }
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
}

/** Empties every collection, including ones owned by Better Auth (not Mongoose models). */
export async function resetTestDb(): Promise<void> {
  const db = mongoose.connection.db;
  if (!db) throw new Error("Test database is not connected");
  const collections = await db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function disconnectTestDb(): Promise<void> {
  await mongoose.disconnect();
}
