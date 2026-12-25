const points = [
  { title: "Cash on delivery", text: "Pay when your order arrives." },
  { title: "Delivered across Pakistan", text: "Orders ship to your city and area." },
  { title: "Five steps, one routine", text: "Each product has a clear place in your routine." },
];

export function TrustBar() {
  return (
    <section aria-label="Why shop with us" className="border-divider border-y bg-white">
      <ul className="mx-auto grid max-w-(--container-page) gap-6 px-4 py-8 sm:px-6 md:grid-cols-3 lg:px-8">
        {points.map((point) => (
          <li key={point.title}>
            <p className="text-ink font-semibold">{point.title}</p>
            <p className="text-muted mt-1 text-sm">{point.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
