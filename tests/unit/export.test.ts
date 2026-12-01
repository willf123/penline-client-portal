import { describe, expect, it } from "vitest";
import { csvCell, markdownToHtml, safeFilename } from "@/lib/export";

describe("csvCell", () => {
  it("quotes and escapes", () => {
    expect(csvCell('a "quote", here')).toBe('"a ""quote"", here"');
  });
  it("neutralises spreadsheet formula injection", () => {
    for (const evil of ["=HYPERLINK(\"x\")", "+1", "-2", "@SUM(A1)"]) {
      expect(csvCell(evil).startsWith(`"'`)).toBe(true);
    }
  });
});

describe("markdownToHtml", () => {
  it("escapes raw HTML before formatting", () => {
    const html = markdownToHtml('# Hi <script>alert(1)</script>\n\n<img src=x onerror="steal()">');
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });
  it("renders headings, lists and emphasis", () => {
    const html = markdownToHtml("## Title\n\n1. **One**\n2. Two\n\n- a\n\n> quote");
    expect(html).toContain("<h2>Title</h2>");
    expect(html).toContain("<ol>");
    expect(html).toContain("<strong>One</strong>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<blockquote>quote</blockquote>");
  });
});

describe("toExcerpt", () => {
  it("strips markdown markers and tags but keeps hyphenated words", async () => {
    const { toExcerpt } = await import("@/lib/data/text");
    const ex = toExcerpt("# Title\n\n- A **12-person** studio\n> Quote <script>x</script>\n1. Two-pass edit");
    expect(ex).toBe("Title A 12-person studio Quote x Two-pass edit");
  });
});

describe("safeFilename", () => {
  it("strips path and header-breaking characters", () => {
    expect(safeFilename('../../etc/passwd"\r\nX: y')).not.toMatch(/[./"\r\n:]/);
  });
});
