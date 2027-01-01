import Link from "next/link";

/** The title row every homepage section shares, with an optional link to the full page. */
export function SectionHeader({
  id,
  title,
  href,
  linkLabel,
}: {
  id: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <h2 id={id} className="text-h1">
        {title}
      </h2>
      {href ? (
        <Link
          href={href}
          className="text-primary hover:text-primary-hover inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
        >
          {linkLabel}
        </Link>
      ) : null}
    </div>
  );
}
