/**
 * A small, safe subset of Markdown for post and page bodies. It produces data, never HTML,
 * so the renderer can only ever emit text and the links it chose to allow.
 *
 * Supported: "## " and "### " headings, "- " lists, paragraphs (blank lines separate them),
 * **bold**, and [text](url) links to http(s) pages or to paths on this site.
 */

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "strong"; text: string }
  | { kind: "link"; text: string; href: string };

export type Block =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { kind: "paragraph"; inline: Inline[] }
  | { kind: "list"; items: Inline[][] };

const LINK_OR_BOLD = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Only web addresses and same-site paths. Protocol-relative and script URLs are refused. */
export function isSafeHref(href: string): boolean {
  if (/^https?:\/\/[^\s]+$/i.test(href)) return true;
  return href.startsWith("/") && !href.startsWith("//") && !href.startsWith("/\\");
}

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  let cursor = 0;
  for (const match of text.matchAll(LINK_OR_BOLD)) {
    const index = match.index ?? 0;
    if (index > cursor) parts.push({ kind: "text", text: text.slice(cursor, index) });
    if (match[1] !== undefined) {
      parts.push({ kind: "strong", text: match[1] });
    } else if (match[2] !== undefined && match[3] !== undefined && isSafeHref(match[3])) {
      parts.push({ kind: "link", text: match[2], href: match[3] });
    } else {
      parts.push({ kind: "text", text: match[0] });
    }
    cursor = index + match[0].length;
  }
  if (cursor < text.length) parts.push({ kind: "text", text: text.slice(cursor) });
  return parts;
}

export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: string[] | null = null;

  const flush = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: "paragraph", inline: parseInline(paragraph.join(" ")) });
      paragraph = [];
    }
    if (list) {
      blocks.push({ kind: "list", items: list.map(parseInline) });
      list = null;
    }
  };

  for (const raw of source.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("### ")) {
      flush();
      blocks.push({ kind: "heading", level: 3, text: line.slice(4).trim() });
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push({ kind: "heading", level: 2, text: line.slice(3).trim() });
    } else if (line.startsWith("- ")) {
      if (paragraph.length > 0) {
        blocks.push({ kind: "paragraph", inline: parseInline(paragraph.join(" ")) });
        paragraph = [];
      }
      list = [...(list ?? []), line.slice(2).trim()];
    } else {
      if (list) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

/** Splits a page at its "## " headings, for pages shown as a list of questions. */
export function splitSections(source: string): {
  intro: string;
  sections: { title: string; body: string }[];
} {
  const [intro = "", ...rest] = source.replace(/\r\n?/g, "\n").split(/^[ \t]*## +/m);
  return {
    intro: intro.trim(),
    sections: rest.map((part) => {
      const [title = "", ...body] = part.split("\n");
      return { title: title.trim(), body: body.join("\n").trim() };
    }),
  };
}

/** Plain text for summaries and reading time, with markup removed. */
export function plainText(source: string): string {
  return source
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{2,3}\s+/gm, "")
    .replace(/^-\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Average adult reading speed of about 200 words a minute, never less than one minute. */
/** A search-result summary: plain text cut at a word boundary, with an ellipsis when shortened. */
export function summarize(source: string, maxLength = 155): string {
  const text = plainText(source);
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength - 1);
  const atWord = cut.slice(0, cut.lastIndexOf(" "));
  return `${(atWord || cut).replace(/[\s,;:.-]+$/, "")}…`;
}

export function readingMinutes(source: string): number {
  const words = plainText(source).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
