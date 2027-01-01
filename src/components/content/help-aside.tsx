import Link from "next/link";
import { SocialLinks } from "@/components/layout/social-links";

const sideLink = "font-semibold text-white underline underline-offset-4";

/** Ways to get help, shown beside the contact form and the information pages. */
export function HelpAside() {
  return (
    <aside
      aria-label="Other ways to get help"
      className="rounded-card bg-primary text-background grid gap-8 p-6 sm:p-8 [&_:focus-visible]:outline-white"
    >
      <div>
        <h2 className="text-h3 text-white">Message us directly</h2>
        <p className="mt-2">Find us on WhatsApp, Instagram, TikTok and Facebook.</p>
        <SocialLinks className="mt-5" />
      </div>
      <div className="border-background/25 border-t pt-7">
        <h2 className="text-h3 text-white">Already ordered?</h2>
        <p className="mt-2">
          <Link href="/track-order" className={sideLink}>
            Track your order
          </Link>{" "}
          with your order number and phone number, or read the{" "}
          <Link href="/faq" className={sideLink}>
            common questions
          </Link>
          .
        </p>
      </div>
    </aside>
  );
}
