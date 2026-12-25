import "server-only";
import { connectDb } from "@/server/db/connect";
import { getEnv } from "@/server/env";
import { createAuth, type Auth } from "./config";

let instance: Promise<Auth> | undefined;

/** Shared Better Auth instance, created once per server process. */
export function getAuth(): Promise<Auth> {
  instance ??= (async () => {
    const conn = await connectDb();
    const env = getEnv();
    const db = conn.connection.db;
    if (!db) throw new Error("MongoDB connection has no database handle");
    return createAuth({
      db,
      client: conn.connection.getClient(),
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.NEXT_PUBLIC_SITE_URL,
    });
  })();
  instance.catch(() => {
    instance = undefined;
  });
  return instance;
}

export { createAuth };
export type { Auth };
