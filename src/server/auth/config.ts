import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import type { Db, MongoClient } from "mongodb";

export type AuthDeps = {
  db: Db;
  client: MongoClient;
  secret: string;
  baseURL: string;
};

/**
 * Builds the Better Auth instance from explicit dependencies, so tests can run it
 * against an in-memory database. The app wires it up in `./index.ts`.
 */
export function createAuth({ db, client, secret, baseURL }: AuthDeps) {
  return betterAuth({
    secret,
    baseURL,
    database: mongodbAdapter(db, { client }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        // Never settable by the client: admins are granted by script, not sign-up.
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
