import { Container } from "@/components/ui/container";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

export function PageIntro({
  title,
  text,
  crumbs,
  wide = false,
}: {
  title: string;
  text?: string;
  crumbs?: Crumb[];
  /** Match the wide product grid used on listing pages. */
  wide?: boolean;
}) {
  return (
    <header className="bg-background border-divider border-b">
      <Container className={`py-10 lg:py-14 ${wide ? "max-w-[1760px]" : ""}`}>
        {crumbs ? <Breadcrumbs items={crumbs} /> : null}
        <h1 className="text-h1 mt-4 max-w-3xl">{title}</h1>
        {text ? <p className="text-muted mt-3 max-w-prose">{text}</p> : null}
      </Container>
    </header>
  );
}
