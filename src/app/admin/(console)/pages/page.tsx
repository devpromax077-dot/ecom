import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listPageRows } from "@/server/queries/admin-content";

export const metadata: Metadata = { title: "Pages" };

export default function PagesAdminPage() {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <h1 className="text-ink font-display text-3xl">Pages</h1>
      <p className="text-muted max-w-prose">
        About, FAQ, contact and policy pages. Pages marked as needing legal review are placeholders
        until the owner has checked them.
      </p>
      <Suspense fallback={<p className="text-muted">Loading pages…</p>}>
        <PageTable />
      </Suspense>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeZone: "Asia/Karachi",
});

async function PageTable() {
  const rows = await listPageRows();
  return (
    <div className="rounded-card border-divider relative min-w-0 overflow-x-auto border bg-white">
      <table className="w-full min-w-[560px] text-left text-sm">
        <caption className="sr-only">Pages</caption>
        <thead className="border-divider border-b">
          <tr className="text-muted">
            <th scope="col" className="px-4 py-3 font-semibold">
              Title
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Address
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
              <td className="text-ink px-4 py-3 font-semibold">
                {row.title}
                {row.isTemplate ? (
                  <span className="bg-accent rounded-control ms-2 px-2 py-0.5 text-xs font-semibold">
                    Needs legal review
                  </span>
                ) : null}
              </td>
              <td className="text-ink px-4 py-3">/{row.slug}</td>
              <td className="text-ink px-4 py-3">{row.published ? "Published" : "Hidden"}</td>
              <td className="text-ink px-4 py-3">{dateFormat.format(new Date(row.updatedAt))}</td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/admin/pages/${row.id}`}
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
