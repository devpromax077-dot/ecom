import { RoutinePath } from "@/components/home/routine-path";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function HomePage() {
  return (
    <section className="bg-surface">
      <Container className="grid gap-12 py-16 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-24">
        <div>
          <p className="text-primary text-sm font-semibold tracking-wider uppercase">
            Your routine
          </p>
          <h1 className="text-display mt-4">Five steps. The right product for each one.</h1>
          <p className="text-muted mt-6 max-w-prose text-lg">
            Start with the step you need, or build a complete routine for your skin in one order.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/shop" size="lg">
              Shop all products
            </Button>
            <Button href="/collections" variant="secondary" size="lg">
              Shop by concern
            </Button>
          </div>
        </div>

        <RoutinePath />
      </Container>
    </section>
  );
}
