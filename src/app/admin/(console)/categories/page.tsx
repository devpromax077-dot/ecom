import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { listCategoryRows } from "@/server/queries/catalog";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-ink font-display text-3xl">Categories</h1>
        <Button href="/admin/categories/new">New category</Button>
      </div>
      <Suspense fallback={<p className="text-muted">Loading categories…</p>}>
        <CategoryTable />
      </Suspense>
    </div>
  );
}

async function CategoryTable() {
  const rows = await listCategoryRows();
  if (rows.length === 0) {
    return (
      <p className="rounded-card border-divider text-muted border bg-white p-8 text-center">
        No categories yet.
      </p>
    );
  }
  return (
    <div className="rounded-card border-divider relative min-w-0 overflow-x-auto border bg-white">
      <table className="w-full min-w-[480px] text-left text-sm">
        <caption className="sr-only">Categories</caption>
        <thead className="border-divider border-b">
          <tr className="text-muted">
            <th scope="col" className="px-4 py-3 font-semibold">
              Name
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Order
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Products
            </th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-divider border-b last:border-0">
              <td className="text-ink px-4 py-3 font-semibold">{row.name}</td>
              <td className="text-ink px-4 py-3">{row.order}</td>
              <td className="text-ink px-4 py-3">{row.productCount}</td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/admin/categories/${row.id}`}
                  className="text-primary inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                >
                  Edit<span className="sr-only"> {row.name}</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
