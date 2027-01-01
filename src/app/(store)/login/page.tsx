import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/auth-forms";
import { Container } from "@/components/ui/container";
import { getCurrentUser } from "@/server/auth/guards";
import { safeNextPath } from "@/lib/safe-next";

/** Blocking, because the page reads the search string and checks the session before rendering. */
export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const destination = safeNextPath(next);
  if (await getCurrentUser()) redirect(destination);

  return (
    <Container className="py-12 lg:py-16">
      <div className="rounded-card mx-auto max-w-lg bg-white p-6 shadow-sm sm:p-10">
        <h1 className="text-h1">Sign in</h1>
        <p className="text-muted mt-3">Your saved cart and order history are waiting for you.</p>
        <div className="mt-8">
          <LoginForm next={destination} />
        </div>
        <p className="text-muted mt-8 text-sm">
          Ordering as a guest? You do not need an account.{" "}
          <Link href="/track-order" className="text-primary underline underline-offset-4">
            Track a guest order
          </Link>
        </p>
      </div>
    </Container>
  );
}
