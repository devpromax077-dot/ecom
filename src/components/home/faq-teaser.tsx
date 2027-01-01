import { FaqList } from "@/components/content/faq-list";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { homeFaq } from "@/content/home-faq";

export function FaqTeaser() {
  return (
    <section aria-labelledby="faq-teaser-heading">
      <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16 lg:py-14">
        <div>
          <h2 id="faq-teaser-heading" className="text-h1">
            Questions, answered
          </h2>
          <div className="mt-6">
            <Button href="/faq">All questions</Button>
          </div>
        </div>
        <FaqList
          name="home-faq"
          items={homeFaq.map((item) => ({
            question: item.question,
            answer: <p>{item.answer}</p>,
          }))}
        />
      </Container>
    </section>
  );
}
