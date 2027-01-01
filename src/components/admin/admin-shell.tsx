import Link from "next/link";
import { site } from "@/content/site";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { SignOutButton } from "./sign-out-button";

const NAV = [
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/blog", label: "Blog" },
  { href: "/admin/pages", label: "Pages" },
  { href: "/admin/messages", label: "Messages" },
] as const;

export function AdminShell({ userName, children }: { userName: string; children: ReactNode }) {
  return (
    <div className="bg-surface min-h-dvh w-full min-w-0">
      <header className="border-divider border-b bg-white print:hidden">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/admin/products" className="text-ink font-display min-h-11 text-lg">
              {site.shortName} admin
            </Link>
            <nav aria-label="Admin">
              <ul className="flex flex-wrap gap-1">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-ink hover:bg-petal rounded-control inline-flex min-h-11 items-center px-3 text-sm font-semibold"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-muted text-sm">{userName}</span>
            <Link
              href="/"
              className="text-primary min-h-11 px-2 text-sm font-semibold underline underline-offset-4"
            >
              View store
            </Link>
            <SignOutButton />
          </div>
        </Container>
      </header>
      <main id="main" className="py-8">
        <Container>{children}</Container>
      </main>
    </div>
  );
}

export function AdminForbidden() {
  return (
    <div className="bg-surface flex min-h-dvh items-center py-16">
      <Container className="max-w-md">
        <div className="rounded-card border-divider border bg-white p-8">
          <h1 className="text-ink font-display text-2xl">This account cannot open the admin</h1>
          <p className="text-muted mt-3">
            Sign in with a staff account, or ask the store owner to grant admin access.
          </p>
          <div className="mt-6">
            <SignOutButton />
          </div>
        </div>
      </Container>
    </div>
  );
}
