import type { Metadata } from "next";
import { ContactForm } from "@/components/content/contact-form";
import { PageIntro } from "@/components/store/page-intro";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Contact",
  description: "Send us a question about a product, a routine or an order.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageIntro
        title="Contact"
        text="Questions about a product, a routine or an order? Send us a note and include your order number if you have one."
        crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      />
      <Container className="py-12 lg:py-16">
        <ContactForm />
      </Container>
    </>
  );
}
