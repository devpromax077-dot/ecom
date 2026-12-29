import Link from "next/link";
import { routineSteps } from "@/content/site";

/** The five routine steps as a row of links to each step's range. */
export function RoutinePath() {
  return (
    <nav aria-labelledby="routine-steps-heading">
      <h2 id="routine-steps-heading" className="sr-only">
        Routine steps
      </h2>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {routineSteps.map((step, index) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className="group rounded-card border-divider hover:border-primary flex h-full flex-col gap-3 border bg-white p-5 transition-colors"
            >
              <span
                aria-hidden="true"
                className="bg-petal font-display text-primary flex h-10 w-10 items-center justify-center rounded-full text-base"
              >
                {index + 1}
              </span>
              <span className="text-ink group-hover:text-primary text-lg font-semibold">
                {step.label}
              </span>
              <span className="text-muted text-sm leading-relaxed">{step.summary}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
