import { describe, expect, it } from "vitest";
import { summarize } from "@/lib/markdown-lite";

describe("summarize", () => {
  it("returns short text unchanged apart from markup", () => {
    expect(summarize("## Heading\n\nUse **gentle** cleansers.")).toBe(
      "Heading Use gentle cleansers.",
    );
  });

  it("cuts long text at a word boundary with an ellipsis", () => {
    const text = "word ".repeat(80);
    const result = summarize(text);
    expect(result.length).toBeLessThanOrEqual(155);
    expect(result.endsWith("…")).toBe(true);
    expect(result).not.toMatch(/\s…$/);
    expect(
      result
        .replace("…", "")
        .split(" ")
        .every((word) => word === "word" || word === ""),
    ).toBe(true);
  });

  it("returns an empty string for an empty body", () => {
    expect(summarize("")).toBe("");
  });
});
