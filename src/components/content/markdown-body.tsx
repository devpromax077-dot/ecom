import Link from "next/link";
import { parseBlocks, type Inline } from "@/lib/markdown-lite";

/** Renders the safe Markdown subset as elements. Nothing here uses raw HTML. */
export function MarkdownBody({ source }: { source: string }) {
  const blocks = parseBlocks(source);
  return (
    <div className="grid max-w-prose gap-5">
      {blocks.map((block, index) => {
        if (block.kind === "heading") {
          return block.level === 2 ? (
            <h2 key={index} className="text-h3 mt-4">
              {block.text}
            </h2>
          ) : (
            <h3 key={index} className="text-ink mt-2 text-lg font-semibold">
              {block.text}
            </h3>
          );
        }
        if (block.kind === "list") {
          return (
            <ul key={index} className="text-ink list-disc space-y-2 ps-6 leading-relaxed">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <Inlines parts={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="text-ink leading-relaxed">
            <Inlines parts={block.inline} />
          </p>
        );
      })}
    </div>
  );
}

function Inlines({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, index) => {
        if (part.kind === "strong") return <strong key={index}>{part.text}</strong>;
        if (part.kind === "link") {
          const className = "text-primary font-semibold underline underline-offset-4";
          return part.href.startsWith("/") ? (
            <Link key={index} href={part.href} className={className}>
              {part.text}
            </Link>
          ) : (
            <a
              key={index}
              href={part.href}
              className={className}
              rel="noopener noreferrer"
              target="_blank"
            >
              {part.text}
            </a>
          );
        }
        return <span key={index}>{part.text}</span>;
      })}
    </>
  );
}
