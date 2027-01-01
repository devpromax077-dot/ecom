import type { Metadata } from "next";
import { ContactForm } from "@/components/content/contact-form";
import { HelpAside } from "@/components/content/help-aside";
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
      />
      <Container className="grid items-start gap-6 py-10 lg:grid-cols-[1.6fr_1fr] lg:gap-8 lg:py-14">
        <ContactForm />
        <HelpAside />
      </Container>
    </>
  );
}
