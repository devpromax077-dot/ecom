import Link from "next/link";
import { SectionHeader } from "./section-header";
import { routineSteps } from "@/content/site";

/** The five routine steps as a row of links to each step's range. */
export function RoutinePath() {
  return (
    <nav aria-labelledby="routine-steps-heading">
      <SectionHeader id="routine-steps-heading" title="Your routine, step by step" />
      <ol className="mt-7 grid gap-3 sm:grid-cols-2 lg:mt-9 lg:grid-cols-5 lg:gap-5">
        {routineSteps.map((step, index) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className="group rounded-card flex h-full flex-col gap-2 bg-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-md lg:p-6"
            >
              <span
                aria-hidden="true"
                className="bg-primary font-display mb-1 flex h-10 w-10 items-center justify-center rounded-full text-base text-white"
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
