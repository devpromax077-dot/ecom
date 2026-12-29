/** Placeholder layouts shown while catalogue data loads, sized to match the real content. */

export function ListingSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-1 gap-x-3 gap-y-6 min-[300px]:grid-cols-2 sm:gap-x-4 sm:gap-y-10 lg:grid-cols-3 lg:gap-x-8"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="animate-pulse">
          <div className="rounded-card bg-petal aspect-square" />
          <div className="bg-petal mt-4 h-4 w-2/3 rounded" />
          <div className="bg-petal mt-2 h-4 w-1/3 rounded" />
        </div>
      ))}
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="rounded-card bg-petal aspect-square animate-pulse" />
      <div className="animate-pulse space-y-4">
        <div className="bg-petal h-10 w-3/4 rounded" />
        <div className="bg-petal h-6 w-1/3 rounded" />
        <div className="bg-petal h-24 w-full rounded" />
      </div>
    </div>
  );
}
