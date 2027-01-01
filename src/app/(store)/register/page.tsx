import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/account/auth-forms";
import { Container } from "@/components/ui/container";
import { getCurrentUser } from "@/server/auth/guards";
import { safeNextPath } from "@/lib/safe-next";

export const instant = false;

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

export default async function RegisterPage({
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
        <h1 className="text-h1">Create an account</h1>
        <p className="text-muted mt-3">
          Keep your cart and orders in one place. Guest checkout stays open.
        </p>
        <div className="mt-8">
          <RegisterForm next={destination} />
        </div>
      </div>
    </Container>
  );
}
