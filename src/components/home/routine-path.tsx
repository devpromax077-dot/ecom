import Link from "next/link";
import { routineSteps } from "@/content/site";

export function RoutinePath() {
  return (
    <nav aria-labelledby="routine-steps-heading" className="relative">
      <h2 id="routine-steps-heading" className="sr-only">
        Routine steps
      </h2>
      <ol className="relative space-y-4">
        {routineSteps.map((step, index) => (
          <li key={step.key} className="relative">
            <Link
              href={step.href}
              className="group rounded-card border-divider flex items-center gap-5 border bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md"
            >
              <span
                aria-hidden="true"
                className="bg-petal font-display text-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg"
              >
                {index + 1}
              </span>
              <span className="min-w-0">
                <span className="text-ink group-hover:text-primary block text-lg font-semibold">
                  {step.label}
                </span>
                <span className="text-muted block text-sm">{step.summary}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
