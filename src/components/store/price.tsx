import { formatPKR } from "@/lib/money";
import { discountPercent } from "@/lib/storefront-rules";

export function Price({
  price,
  compareAt,
  fromPrice = false,
  showSaving = false,
  className = "",
}: {
  price: number;
  compareAt: number | null;
  fromPrice?: boolean;
  showSaving?: boolean;
  className?: string;
}) {
  const saving = discountPercent(price, compareAt);
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${className}`}>
      {fromPrice ? <span className="text-muted text-sm">From</span> : null}
      <span className="text-ink font-semibold tabular-nums">{formatPKR(price)}</span>
      {compareAt !== null ? (
        <span className="text-muted text-sm tabular-nums">
          <s>
            <span className="sr-only">Was </span>
            {formatPKR(compareAt)}
          </s>
        </span>
      ) : null}
      {showSaving && saving > 0 ? (
        <span className="text-ink bg-accent rounded-control px-2 py-0.5 text-xs font-semibold">
          Save {saving}%
        </span>
      ) : null}
    </p>
  );
}
