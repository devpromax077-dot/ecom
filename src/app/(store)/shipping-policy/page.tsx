import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StaticPageView, staticPageMetadata } from "@/components/content/static-page";
import { getPublishedPage } from "@/server/queries/content";

/**
 * Published content page. A missing or unpublished page shows the not-found page with a noindex tag.
 * Cache Components sends the shell first, so the HTTP status stays 200.
 */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return staticPageMetadata("shipping-policy", await getPublishedPage("shipping-policy"));
}

export default async function Page() {
  const page = await getPublishedPage("shipping-policy");
  if (!page) notFound();
  return <StaticPageView page={page} crumb="Shipping policy" />;
}
