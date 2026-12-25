import type { Db } from "mongodb";
import type { Auth } from "@/server/auth/config";

export type EnsureAdminResult = "created" | "promoted" | "already-admin";

/**
 * Creates the admin account through Better Auth (so the password is hashed the
 * same way as customer accounts), or promotes an existing account. Admins are
 * never created through public sign-up.
 */
export async function ensureAdmin(input: {
  auth: Auth;
  db: Db;
  email: string;
  password: string;
  name: string;
}): Promise<EnsureAdminResult> {
  const email = input.email.trim().toLowerCase();
  const users = input.db.collection("user");

  const existing = await users.findOne({ email });
  if (existing) {
    if (existing.role === "admin") return "already-admin";
    await users.updateOne({ email }, { $set: { role: "admin" } });
    return "promoted";
  }

  await input.auth.api.signUpEmail({
    body: { email, password: input.password, name: input.name },
  });
  await users.updateOne({ email }, { $set: { role: "admin" } });
  return "created";
}
