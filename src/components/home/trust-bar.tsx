import { Container } from "@/components/ui/container";

const points = [
  {
    title: "Cash on delivery",
    text: "Pay when your order arrives.",
    icon: "M3 6.5h18v11H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6 10v4M18 10v4",
  },
  {
    title: "Delivered across Pakistan",
    text: "Orders ship to your city and area.",
    icon: "M2.5 6h11v10h-11zM13.5 9.5h4l4 3.5v3h-8zM7 18.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5ZM17 18.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z",
  },
  {
    title: "Five steps, one routine",
    text: "Each product has a clear place in your routine.",
    icon: "M12 3c3.5 4.2 6 7.3 6 10.5a6 6 0 0 1-12 0C6 10.3 8.5 7.2 12 3ZM9.5 14a2.5 2.5 0 0 0 2.5 2.5",
  },
];

export function TrustBar() {
  return (
    <section aria-label="Why shop with us" className="bg-surface">
      <Container>
        <ul className="grid gap-6 py-8 md:grid-cols-3">
          {points.map((point) => (
            <li key={point.title} className="flex items-center gap-4">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="text-primary size-9 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={point.icon} />
              </svg>
              <div>
                <p className="text-ink font-semibold">{point.title}</p>
                <p className="text-muted text-sm">{point.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
