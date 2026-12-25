import type { ReactNode } from "react";

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-card border-divider bg-surface border px-6 py-16 text-center">
      <h2 className="text-h3">{title}</h2>
      {children ? <div className="text-muted mt-3">{children}</div> : null}
    </div>
  );
}
