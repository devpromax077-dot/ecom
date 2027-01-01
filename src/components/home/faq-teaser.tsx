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
            <Button href="/faq" variant="rose">
              All questions
            </Button>
          </div>
        </div>
        <div className="grid content-start gap-3">
          {homeFaq.map((item, index) => (
            // A shared name lets only one answer stay open at a time.
            <details
              key={item.question}
              name="home-faq"
              open={index === 0}
              className="group rounded-card border-primary/45 open:border-primary open:bg-primary hover:border-primary border transition-colors"
            >
              <summary className="font-display text-ink group-open:text-background flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-lg font-semibold group-open:outline-white sm:px-6 sm:text-xl [&::-webkit-details-marker]:hidden">
                {item.question}
                <span
                  aria-hidden="true"
                  className="bg-primary text-background group-open:bg-background group-open:text-primary flex size-8 shrink-0 items-center justify-center rounded-full transition-colors"
                >
                  <svg viewBox="0 0 14 14" className="size-3" stroke="currentColor" strokeWidth="2">
                    <path d="M0 7h14" />
                    <path d="M7 0v14" className="group-open:hidden" />
                  </svg>
                </span>
              </summary>
              <p className="text-background px-5 pb-6 leading-relaxed sm:px-6">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
