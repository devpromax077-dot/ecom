import type { Metadata } from "next";
import { Suspense } from "react";
import { MessageStatusButton } from "@/components/admin/content-forms";
import { listMessageRows } from "@/server/queries/admin-content";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesPage() {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <h1 className="text-ink font-display text-3xl">Contact messages</h1>
      <Suspense fallback={<p className="text-muted">Loading messages…</p>}>
        <MessageTable />
      </Suspense>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

async function MessageTable() {
  const rows = await listMessageRows();
  if (rows.length === 0) {
    return (
      <p className="rounded-card border-divider text-muted border bg-white p-8 text-center">
        No messages yet.
      </p>
    );
  }
  return (
    <ul className="grid gap-4">
      {rows.map((row) => (
        <li key={row.id} className="rounded-card border-divider grid gap-3 border bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-ink font-semibold">
                {row.name}
                {row.status === "new" ? (
                  <span className="bg-petal rounded-control ms-2 px-2 py-0.5 text-xs font-semibold">
                    New
                  </span>
                ) : null}
              </p>
              <p className="text-muted text-sm">
                <a
                  href={`mailto:${row.email}`}
                  className="text-primary underline underline-offset-4"
                >
                  {row.email}
                </a>
                {row.phone ? <> · {row.phone}</> : null}
              </p>
            </div>
            <div className="text-right">
              <p className="text-muted text-sm">{dateFormat.format(new Date(row.createdAt))}</p>
              <MessageStatusButton id={row.id} status={row.status} name={row.name} />
            </div>
          </div>
          <p className="text-ink leading-relaxed whitespace-pre-line">{row.message}</p>
        </li>
      ))}
    </ul>
  );
}
