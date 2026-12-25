import "server-only";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/auth-rules";
import { getAuth } from "./index";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export class AuthorizationError extends Error {
  constructor(
    readonly code: "UNAUTHENTICATED" | "FORBIDDEN",
    message: string,
  ) {
    super(message);
    this.name = "AuthorizationError";
  }
}

/** The signed-in user, or null for guests. Reads the session from request cookies. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const user = session.user as Partial<SessionUser> & { id: string };
  return {
    id: user.id,
    name: user.name ?? "",
    email: user.email ?? "",
    role: user.role ?? "customer",
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthorizationError("UNAUTHENTICATED", "Sign in to continue.");
  return user;
}

/** Every admin action calls this first. Throws; never returns a partial result. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isAdmin(user)) throw new AuthorizationError("FORBIDDEN", "Admin access required.");
  return user;
}
