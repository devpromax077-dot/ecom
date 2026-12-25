import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

/** Shown inside the storefront, so shoppers keep the header and footer to navigate from. */
export default function StoreNotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="text-primary text-sm font-semibold tracking-wider uppercase">Error 404</p>
      <h1 className="text-h1 mt-3">This page is not here</h1>
      <p className="text-muted mx-auto mt-4 max-w-prose">
        The link may be old, or the product may no longer be sold. Try the full range instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button href="/shop">Shop all products</Button>
        <Button href="/" variant="secondary">
          Back to home
        </Button>
      </div>
    </Container>
  );
}
