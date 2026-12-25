/** Role rules, kept pure so they can be tested without a session. */

export const ROLES = ["customer", "admin"] as const;
export type Role = (typeof ROLES)[number];

export function isAdmin(user: { role?: string | null } | null | undefined): boolean {
  return user?.role === "admin";
}
