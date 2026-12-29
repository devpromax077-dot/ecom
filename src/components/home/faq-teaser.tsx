import { Button } from "@/components/ui/button";
import { homeFaq } from "@/content/home-faq";

export function FaqTeaser() {
  return (
    <section
      aria-labelledby="faq-teaser-heading"
      className="mx-auto max-w-[1760px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <div>
          <h2 id="faq-teaser-heading" className="text-h2">
            Questions, answered
          </h2>
          <div className="mt-8">
            <Button href="/faq" variant="secondary">
              All questions
            </Button>
          </div>
        </div>
        <div className="grid gap-3">
          {homeFaq.map((item) => (
            <details
              key={item.question}
              className="group rounded-card border-divider border bg-white p-5"
            >
              <summary className="text-ink flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {item.question}
                <span
                  aria-hidden="true"
                  className="text-primary text-xl transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="text-muted mt-3 leading-relaxed">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
