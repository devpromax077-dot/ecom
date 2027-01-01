import { Container } from "@/components/ui/container";

export function PageIntro({ title, text }: { title: string; text?: string }) {
  return (
    <header>
      <Container className="flex flex-col items-center pt-6 pb-2 text-center lg:pt-8">
        <h1 className="text-h1 max-w-3xl">{title}</h1>
        {text ? <p className="text-muted mt-2 max-w-prose">{text}</p> : null}
      </Container>
    </header>
  );
}
