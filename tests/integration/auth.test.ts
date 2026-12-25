import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createAuth, type Auth } from "@/server/auth/config";
import { isAdmin } from "@/lib/auth-rules";
import { ensureAdmin } from "@/server/seed/admin";
import { connectTestDb, disconnectTestDb, resetTestDb } from "./db";

const PASSWORD = "correct-horse-battery";
const SECRET = "test-secret-that-is-at-least-32-characters-long";

let auth: Auth;

function usersCollection() {
  const db = mongoose.connection.db;
  if (!db) throw new Error("Test database is not connected");
  return db.collection("user");
}

/** Turns the Set-Cookie headers from a sign-in into a Cookie header for later requests. */
function cookieHeaderFrom(response: Response): Headers {
  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  return new Headers({ cookie });
}

beforeAll(async () => {
  await connectTestDb();
  const db = mongoose.connection.db;
  if (!db) throw new Error("Test database is not connected");
  auth = createAuth({
    db,
    client: mongoose.connection.getClient(),
    secret: SECRET,
    baseURL: "http://localhost:3000",
  });
});

beforeEach(async () => {
  await resetTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("accounts and roles", () => {
  it("creates customers by default and stores the password hashed", async () => {
    await auth.api.signUpEmail({
      body: { email: "buyer@example.com", password: PASSWORD, name: "Buyer" },
    });

    const user = await usersCollection().findOne({ email: "buyer@example.com" });
    expect(user?.role).toBe("customer");
    expect(JSON.stringify(user)).not.toContain(PASSWORD);
  });

  it("ignores a role sent by the client during sign-up", async () => {
    await auth.api
      .signUpEmail({
        body: {
          email: "sneaky@example.com",
          password: PASSWORD,
          name: "Sneaky",
          role: "admin",
        } as never,
      })
      .catch(() => undefined);

    const user = await usersCollection().findOne({ email: "sneaky@example.com" });
    expect(user).not.toBeNull();
    expect(isAdmin(user as { role?: string })).toBe(false);
  });

  it("rejects passwords shorter than eight characters", async () => {
    await expect(
      auth.api.signUpEmail({
        body: { email: "short@example.com", password: "1234567", name: "Short" },
      }),
    ).rejects.toThrow();
  });

  it("creates an admin once and reports the existing admin on repeat runs", async () => {
    const db = mongoose.connection.db;
    if (!db) throw new Error("Test database is not connected");
    const input = { auth, db, email: "Owner@Example.com", password: PASSWORD, name: "Owner" };

    expect(await ensureAdmin(input)).toBe("created");
    expect(await ensureAdmin(input)).toBe("already-admin");
    expect(await usersCollection().countDocuments({ email: "owner@example.com" })).toBe(1);
  });

  it("promotes an existing customer to admin without changing the password", async () => {
    const db = mongoose.connection.db;
    if (!db) throw new Error("Test database is not connected");
    await auth.api.signUpEmail({
      body: { email: "shopper@example.com", password: PASSWORD, name: "Shopper" },
    });

    const result = await ensureAdmin({
      auth,
      db,
      email: "shopper@example.com",
      password: "another-password",
      name: "x",
    });

    expect(result).toBe("promoted");
    const session = await auth.api.signInEmail({
      body: { email: "shopper@example.com", password: PASSWORD },
      asResponse: true,
    });
    expect(session.ok).toBe(true);
  });

  it("returns the admin role on the session only for admin accounts", async () => {
    const db = mongoose.connection.db;
    if (!db) throw new Error("Test database is not connected");
    await auth.api.signUpEmail({
      body: { email: "customer@example.com", password: PASSWORD, name: "C" },
    });
    await ensureAdmin({ auth, db, email: "admin@example.com", password: PASSWORD, name: "A" });

    const customerSignIn = await auth.api.signInEmail({
      body: { email: "customer@example.com", password: PASSWORD },
      asResponse: true,
    });
    const adminSignIn = await auth.api.signInEmail({
      body: { email: "admin@example.com", password: PASSWORD },
      asResponse: true,
    });

    const customerSession = await auth.api.getSession({
      headers: cookieHeaderFrom(customerSignIn),
    });
    const adminSession = await auth.api.getSession({ headers: cookieHeaderFrom(adminSignIn) });

    expect(isAdmin(customerSession?.user as { role?: string })).toBe(false);
    expect(isAdmin(adminSession?.user as { role?: string })).toBe(true);
  });

  it("returns no session without a cookie", async () => {
    const session = await auth.api.getSession({ headers: new Headers() });
    expect(session).toBeNull();
  });
});
