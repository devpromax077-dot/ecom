import { Suspense } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { routineSteps } from "@/content/site";
import { getHome } from "@/server/queries/storefront";

const heroButton = "w-full text-sm tracking-[0.1em] uppercase sm:w-auto";

/** Split hero: the offer on the left, a photo to the screen's edge on the right. */
export function HomeHero() {
  return (
    <section className="bg-surface grid lg:min-h-[min(46rem,calc(100svh-11rem))] lg:grid-cols-2">
      <div className="flex w-full flex-col justify-center px-4 py-12 sm:px-6 lg:ml-auto lg:max-w-[880px] lg:px-8 lg:py-14">
        <p className="font-display text-primary flex items-center gap-4 text-sm font-semibold tracking-[0.14em] uppercase">
          <span aria-hidden="true" className="bg-primary h-0.5 w-11" />
          Everyday skincare
        </p>
        <h1 className="text-hero mt-6 font-semibold">
          Good skincare, <em className="text-primary block">in the right</em> order
        </h1>
        <p className="text-muted mt-6 max-w-md text-lg">
          Start with the step you need, or build a complete routine from cleanser to sun care.
        </p>
        <div className="mt-9 flex flex-wrap gap-4">
          <Button href="/best-sellers" size="lg" className={heroButton}>
            Shop best sellers
          </Button>
          <Button href="/collections" variant="secondary" size="lg" className={heroButton}>
            Shop by concern
          </Button>
        </div>
        <div className="mt-9 min-h-20">
          <Suspense fallback={null}>
            <HeroStats />
          </Suspense>
        </div>
      </div>
      <div className="bg-petal relative aspect-[4/5] sm:aspect-[4/3] lg:aspect-auto">
        <Image
          src="/hero/skincare-portrait.webp"
          alt="A woman in a white robe and towel holding an open jar of face cream"
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover object-[50%_22%]"
        />
      </div>
    </section>
  );
}

/** Counted from the live catalogue, so the numbers are always true. Hidden when it is empty. */
async function HeroStats() {
  const { productCount, concerns } = await getHome();
  if (productCount === 0) return null;
  const stats = [
    { value: productCount, label: "Products" },
    { value: concerns.length, label: "Skin and hair concerns" },
    { value: routineSteps.length, label: "Routine steps" },
  ].filter((stat) => stat.value > 0);
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4 sm:gap-x-14">
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col-reverse">
          <dt className="text-muted text-xs tracking-[0.1em] uppercase">{stat.label}</dt>
          <dd className="text-ink text-4xl font-semibold tabular-nums lg:text-5xl">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
