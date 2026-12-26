import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { listPostRows } from "@/server/queries/admin-content";

export const metadata: Metadata = { title: "Articles" };

export default function BlogAdminPage() {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-ink font-display text-3xl">Articles</h1>
        <Button href="/admin/blog/new">New article</Button>
      </div>
      <Suspense fallback={<p className="text-muted">Loading articles…</p>}>
        <PostTable />
      </Suspense>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeZone: "Asia/Karachi",
});

async function PostTable() {
  const rows = await listPostRows();
  if (rows.length === 0) {
    return (
      <p className="rounded-card border-divider text-muted border bg-white p-8 text-center">
        No articles yet.
      </p>
    );
  }
  return (
    <div className="rounded-card border-divider relative min-w-0 overflow-x-auto border bg-white">
      <table className="w-full min-w-[560px] text-left text-sm">
        <caption className="sr-only">Articles</caption>
        <thead className="border-divider border-b">
          <tr className="text-muted">
            <th scope="col" className="px-4 py-3 font-semibold">
              Title
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Category
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Status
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
              <td className="text-ink px-4 py-3 font-semibold">{row.title}</td>
              <td className="text-ink px-4 py-3">{row.categoryName ?? "None"}</td>
              <td className="text-ink px-4 py-3">
                {row.status === "published" ? "Published" : "Draft"}
              </td>
              <td className="text-ink px-4 py-3">{dateFormat.format(new Date(row.updatedAt))}</td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/admin/blog/${row.id}`}
                  className="text-primary inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                >
                  Edit<span className="sr-only"> {row.title}</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
