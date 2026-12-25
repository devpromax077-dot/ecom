import Link from "next/link";
import type { Campaign } from "@/server/queries/storefront-data";
import { StoreImage } from "@/components/store/store-image";

export function CampaignBanner({ campaign }: { campaign: Campaign }) {
  return (
    <section className="mx-auto max-w-(--container-page) px-4 sm:px-6 lg:px-8">
      <div className="rounded-card bg-petal relative isolate overflow-hidden px-6 py-12 sm:px-12">
        {campaign.image ? (
          <div className="absolute inset-0 -z-10 opacity-30">
            <StoreImage src={campaign.image} alt="" sizes="100vw" />
          </div>
        ) : null}
        {campaign.eyebrow ? (
          <p className="text-primary text-sm font-semibold tracking-wider uppercase">
            {campaign.eyebrow}
          </p>
        ) : null}
        <h2 className="text-h1 mt-3 max-w-2xl">{campaign.headline}</h2>
        {campaign.body ? <p className="text-muted mt-4 max-w-prose">{campaign.body}</p> : null}
        {campaign.linkHref && campaign.linkLabel ? (
          <Link
            href={campaign.linkHref}
            className="bg-primary hover:bg-primary-hover rounded-control mt-8 inline-flex h-12 items-center px-6 font-semibold text-white"
          >
            {campaign.linkLabel}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
