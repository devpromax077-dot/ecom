import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AdminForbidden, AdminShell } from "@/components/admin/admin-shell";
import { AuthorizationError, requireAdmin } from "@/server/auth/guards";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// The session is read on every request, so the admin never shows cached data.
// Opted out of instant navigation: every admin navigation waits for the server.
export const instant = false;

export default function AdminConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="text-muted p-8">Loading admin…</p>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  // Admin pages always render per request: never prerendered, never served from a cache.
  await connection();
  let user: Awaited<ReturnType<typeof requireAdmin>>;
  try {
    user = await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError && error.code === "UNAUTHENTICATED") {
      redirect("/admin/sign-in");
    }
    if (error instanceof AuthorizationError) return <AdminForbidden />;
    throw error;
  }
  return <AdminShell userName={user.name || user.email}>{children}</AdminShell>;
}
