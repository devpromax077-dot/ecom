import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatPKR } from "@/lib/money";
import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/catalog-rules";
import { listProducts } from "@/server/queries/catalog";

export const metadata: Metadata = { title: "Products" };

// Filters arrive in the URL, so this page is read on the server for every navigation.
export const instant = false;

const STATUS_LABEL: Record<ProductStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-ink font-display text-3xl">Products</h1>
        <Button href="/admin/products/new">New product</Button>
      </div>
      <Suspense fallback={<p className="text-muted">Loading products…</p>}>
        <ProductsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProductsList({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q = "", status = "" } = await searchParams;
  const statusFilter = (PRODUCT_STATUSES as readonly string[]).includes(status)
    ? (status as ProductStatus)
    : undefined;
  const rows = await listProducts({ status: statusFilter, q });

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <form method="get" className="flex flex-wrap items-end gap-3" role="search">
        <label className="text-ink grid gap-1 text-sm font-semibold">
          Search
          <input
            name="q"
            defaultValue={q}
            placeholder="Name, SKU or slug"
            className="border-line rounded-control min-h-11 w-64 max-w-full border bg-white px-3"
          />
        </label>
        <label className="text-ink grid gap-1 text-sm font-semibold">
          Status
          <select
            name="status"
            defaultValue={statusFilter ?? ""}
            className="border-line rounded-control min-h-11 border bg-white px-3"
          >
            <option value="">All</option>
            {PRODUCT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABEL[value]}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="secondary">
          Apply
        </Button>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-card border-divider grid gap-3 border bg-white p-8 text-center">
          <p className="text-ink font-semibold">No products match.</p>
          <p className="text-muted text-sm">
            Create a product, add an image and publish it when it is ready.
          </p>
        </div>
      ) : (
        <div className="rounded-card border-divider relative min-w-0 overflow-x-auto border bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Products</caption>
            <thead className="border-divider border-b">
              <tr className="text-muted">
                <th scope="col" className="px-4 py-3 font-semibold">
                  Product
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Price
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Stock
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Updated
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-divider border-b last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {row.image ? (
                        <Image
                          src={row.image}
                          alt=""
                          width={48}
                          height={60}
                          unoptimized
                          className="rounded-control size-12 object-cover"
                        />
                      ) : (
                        <span className="bg-petal rounded-control size-12" aria-hidden="true" />
                      )}
                      <div>
                        <p className="text-ink font-semibold">{row.name}</p>
                        <p className="text-muted">
                          {row.sku ?? "No SKU"}
                          {row.variantCount > 0 ? ` · ${row.variantCount} variants` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="bg-surface text-ink rounded-control px-2 py-1 text-xs font-semibold">
                      {STATUS_LABEL[row.status]}
                    </span>
                  </td>
                  <td className="text-ink px-4 py-3">
                    {row.salePrice !== null ? (
                      <>
                        <span className="font-semibold">{formatPKR(row.salePrice)}</span>{" "}
                        <span className="text-muted line-through">
                          {formatPKR(row.regularPrice)}
                        </span>
                      </>
                    ) : (
                      formatPKR(row.regularPrice)
                    )}
                  </td>
                  <td className="text-ink px-4 py-3">{row.stock}</td>
                  <td className="text-muted px-4 py-3">
                    {new Date(row.updatedAt).toLocaleDateString("en-PK")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/products/${row.id}`}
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
      )}
    </div>
  );
}
