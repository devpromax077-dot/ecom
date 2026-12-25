/**
 * Creates the first admin account, or promotes an existing account to admin.
 * Run: ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:create-admin
 */
import mongoose from "mongoose";
import { createAuth } from "../src/server/auth/config";
import { ensureAdmin } from "../src/server/seed/admin";

async function main() {
  const uri = process.env.MONGODB_URI;
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME ?? "Store admin";

  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local first.");
  if (!secret || secret.length < 32)
    throw new Error("BETTER_AUTH_SECRET must be at least 32 characters.");
  if (!email) throw new Error("ADMIN_EMAIL is required.");
  if (!password || password.length < 8)
    throw new Error("ADMIN_PASSWORD must be at least 8 characters.");

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  try {
    const db = mongoose.connection.db;
    if (!db) throw new Error("MongoDB connection has no database handle.");
    const auth = createAuth({ db, client: mongoose.connection.getClient(), secret, baseURL });
    // Let Better Auth finish creating its indexes before the connection closes.
    await auth.$context;
    const result = await ensureAdmin({ auth, db, email, password, name });
    const messages = {
      created: "Admin account created.",
      promoted: "Existing account promoted to admin.",
      "already-admin": "Account is already an admin. Nothing changed.",
    } as const;
    console.log(messages[result]);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
