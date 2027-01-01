import { describe, expect, it } from "vitest";
import {
  isSafeHref,
  parseBlocks,
  parseInline,
  plainText,
  readingMinutes,
  splitSections,
} from "@/lib/markdown-lite";

describe("parseBlocks", () => {
  it("reads headings, paragraphs and lists", () => {
    const blocks = parseBlocks(
      "## Shipping\n\nWe deliver across Pakistan.\nOrders leave within a day.\n\n- Cash on delivery\n- Free over Rs 3,000\n\n### Timing\nSee below.",
    );
    expect(blocks).toEqual([
      { kind: "heading", level: 2, text: "Shipping" },
      {
        kind: "paragraph",
        inline: [{ kind: "text", text: "We deliver across Pakistan. Orders leave within a day." }],
      },
      {
        kind: "list",
        items: [
          [{ kind: "text", text: "Cash on delivery" }],
          [{ kind: "text", text: "Free over Rs 3,000" }],
        ],
      },
      { kind: "heading", level: 3, text: "Timing" },
      { kind: "paragraph", inline: [{ kind: "text", text: "See below." }] },
    ]);
  });

  it("handles Windows line endings and stray blank lines", () => {
    const blocks = parseBlocks("First.\r\n\r\n\r\nSecond.\r\n");
    expect(blocks.map((block) => block.kind)).toEqual(["paragraph", "paragraph"]);
  });

  it("never produces raw HTML from the source text", () => {
    const blocks = parseBlocks("<script>alert(1)</script> and <b>bold</b>");
    const [paragraph] = blocks;
    expect(paragraph?.kind).toBe("paragraph");
    if (paragraph?.kind === "paragraph") {
      expect(paragraph.inline).toEqual([
        { kind: "text", text: "<script>alert(1)</script> and <b>bold</b>" },
      ]);
    }
  });
});

describe("parseInline", () => {
  it("reads bold text and safe links", () => {
    expect(
      parseInline(
        "Read the **returns** page: [policy](/returns-policy) or [web](https://example.com/a).",
      ),
    ).toEqual([
      { kind: "text", text: "Read the " },
      { kind: "strong", text: "returns" },
      { kind: "text", text: " page: " },
      { kind: "link", text: "policy", href: "/returns-policy" },
      { kind: "text", text: " or " },
      { kind: "link", text: "web", href: "https://example.com/a" },
      { kind: "text", text: "." },
    ]);
  });

  it("keeps links that point somewhere unsafe as plain text", () => {
    const unsafe = parseInline("[click](javascript:alert(1)) and [other](//evil.example)");
    expect(unsafe.some((part) => part.kind === "link")).toBe(false);
  });
});

describe("isSafeHref", () => {
  it("allows web addresses and site paths only", () => {
    expect(isSafeHref("https://lumera.example/shop")).toBe(true);
    expect(isSafeHref("/blog/some-post")).toBe(true);
    expect(isSafeHref("//evil.example")).toBe(false);
    expect(isSafeHref("/\\evil.example")).toBe(false);
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("mailto:someone@example.com")).toBe(false);
  });
});

describe("plainText and reading time", () => {
  it("strips markup for summaries", () => {
    expect(plainText("## Title\n\n**Bold** and [a link](/x).")).toBe("Title Bold and a link.");
  });

  it("estimates reading time at about 200 words a minute, minimum one minute", () => {
    expect(readingMinutes("Short text.")).toBe(1);
    expect(readingMinutes(Array.from({ length: 500 }, () => "word").join(" "))).toBe(3);
  });
});

describe("splitSections", () => {
  it("separates the intro from each question and its answer", () => {
    expect(
      splitSections("Hello.\r\n\r\n## How do I pay?\r\n\r\nIn cash.\r\n### Note\r\nYes."),
    ).toEqual({
      intro: "Hello.",
      sections: [{ title: "How do I pay?", body: "In cash.\n### Note\nYes." }],
    });
  });

  it("returns no sections for a page without headings", () => {
    expect(splitSections("Just text.")).toEqual({ intro: "Just text.", sections: [] });
  });
});
