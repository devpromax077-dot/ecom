import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/admin/sign-in-form";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default function AdminSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main id="main" className="bg-surface flex min-h-dvh items-center py-16">
      <Container className="max-w-md">
        <Suspense
          fallback={
            <div aria-busy="true" className="rounded-card border-divider h-96 border bg-white" />
          }
        >
          <SignInCard searchParams={searchParams} />
        </Suspense>
      </Container>
    </main>
  );
}

async function SignInCard({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "/admin/products" } = await searchParams;
  return (
    <div className="rounded-card border-divider border bg-white p-8 shadow-md">
      <p className="text-primary text-sm font-semibold tracking-wider uppercase">Store admin</p>
      <h1 className="text-ink font-display mt-2 text-3xl">Sign in</h1>
      <p className="text-muted mt-2 text-sm">Only staff accounts can open the admin.</p>
      <div className="mt-6">
        <SignInForm next={next} />
      </div>
    </div>
  );
}
