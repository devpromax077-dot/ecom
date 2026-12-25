/**
 * Inserts sample catalogue and settings into the database named by MONGODB_URI.
 * Run: npm run db:seed   (idempotent; existing documents are left untouched)
 */
import mongoose from "mongoose";
import { seedSampleData } from "../src/server/seed";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local first.");

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  try {
    const report = await seedSampleData();
    const summary = Object.entries(report)
      .map(([key, count]) => `${key}: ${count} created`)
      .join(", ");
    console.log(`Seed complete. ${summary}`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
