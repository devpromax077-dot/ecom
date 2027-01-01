import type { ReactNode } from "react";

/** Questions that fold open one at a time. Works without JavaScript. */
export function FaqList({
  name,
  items,
  heading: Heading = "h3",
}: {
  /** Shared by the questions of one list, so opening one closes the others. */
  name: string;
  items: { question: string; answer: ReactNode }[];
  /** "h2" when the questions sit directly under the page title. */
  heading?: "h2" | "h3";
}) {
  return (
    <div className="grid content-start gap-3">
      {items.map((item, index) => (
        <details
          key={item.question}
          name={name}
          open={index === 0}
          className="group rounded-card border-primary/45 open:border-primary open:bg-primary hover:border-primary border transition-colors"
        >
          <summary className="rounded-card text-ink group-open:text-background flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 group-open:-outline-offset-4 group-open:outline-white sm:px-6 [&::-webkit-details-marker]:hidden">
            <Heading className="text-lg font-semibold text-inherit sm:text-xl">
              {item.question}
            </Heading>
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
          <div className="[&_p]:text-background [&_ul]:text-background px-5 pb-6 leading-relaxed sm:px-6 [&_a]:text-white">
            {item.answer}
          </div>
        </details>
      ))}
    </div>
  );
}
