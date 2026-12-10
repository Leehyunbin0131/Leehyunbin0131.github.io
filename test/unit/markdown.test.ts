import { beforeAll, describe, expect, it } from "vitest";
import {
  markdownConfigDefaults,
  type MarkdownRenderer,
} from "@astrojs/markdown-remark";
import astroConfig from "../../astro.config";
import { one, parseHtml } from "../support/html";

// Renders Markdown through the processor and Shiki config declared in the real
// astro.config.ts, the same way Astro's content layer does
// (`markdown.processor.createRenderer(shared)`).
async function createRenderer(): Promise<MarkdownRenderer> {
  const markdown = astroConfig.markdown;
  if (!markdown?.processor) {
    throw new Error("astro.config.ts no longer sets markdown.processor");
  }
  return markdown.processor.createRenderer({
    syntaxHighlight: markdownConfigDefaults.syntaxHighlight,
    shikiConfig: {
      ...markdownConfigDefaults.shikiConfig,
      ...markdown.shikiConfig,
    },
    gfm: true,
    smartypants: true,
  });
}

let renderer: MarkdownRenderer;
beforeAll(async () => {
  renderer = await createRenderer();
});

async function render(md: string) {
  const { code, metadata } = await renderer.render(md);
  return { root: parseHtml(code), headings: metadata.headings };
}

describe("markdown pipeline (astro.config.ts)", () => {
  it("renders a mermaid fence as div.mermaid with the source, not a <pre>", async () => {
    const { root } = await render("```mermaid\nflowchart LR\n  A --> B\n```\n");
    const div = one(root, "div.mermaid");
    expect(div.getAttribute("data-source")).toBe("flowchart LR\n  A --> B");
    expect(div.textContent).toBe("flowchart LR\n  A --> B");
    expect(root.querySelector("pre")).toBeNull();
  });

  it("wraps GFM tables in a focusable div.table-wrapper", async () => {
    const { root } = await render("| a | b |\n| - | - |\n| 1 | 2 |\n");
    const table = one(root, "table");
    const wrapper = table.parentNode!;
    expect(wrapper.tagName).toBe("DIV");
    expect(wrapper.classList.contains("table-wrapper")).toBe(true);
    expect(wrapper.getAttribute("tabindex")).toBe("0");
    expect(table.querySelectorAll("td").map(td => td.text)).toEqual(["1", "2"]);
  });

  it("renders inline and display math with KaTeX", async () => {
    const { root } = await render("Inline $x^2$ here.\n\n$$\na+b\n$$\n");
    expect(root.querySelectorAll(".katex-display")).toHaveLength(1);
    const inline = root
      .querySelectorAll(".katex")
      .filter(el => !el.closest(".katex-display"));
    expect(inline).toHaveLength(1);
    expect(inline[0].closest("p")).not.toBeNull();
  });

  it("turns > [!note] into a callout", async () => {
    const { root } = await render("> [!note]\n> Callout body.\n");
    const callout = one(root, ".callout");
    expect(callout.getAttribute("data-callout")).toBe("note");
    expect(callout.text).toContain("Callout body.");
    expect(root.querySelector("blockquote")).toBeNull();
  });

  it('adds a file name label for file="a.ts"', async () => {
    const { root } = await render('```ts file="a.ts"\nconst a = 1;\n```\n');
    const pre = one(root, "pre");
    expect(pre.getAttribute("data-language")).toBe("ts");
    const label = pre
      .querySelectorAll("span")
      .find(s => s.text.trim() === "a.ts");
    expect(label, "file name label span").toBeDefined();
  });

  it("highlights lines marked with // [!code highlight]", async () => {
    const { root } = await render(
      "```ts\nconst a = 1; // [!code highlight]\nconst b = 2;\n```\n"
    );
    const lines = root.querySelectorAll("pre code .line");
    expect(lines).toHaveLength(2);
    expect(lines[0].classList.contains("highlighted")).toBe(true);
    expect(lines[1].classList.contains("highlighted")).toBe(false);
    expect(lines[0].text).not.toContain("[!code");
  });

  it("gives Hangul headings Hangul ids", async () => {
    const { root, headings } = await render("## 수식 (KaTeX)\n");
    expect(one(root, "h2").getAttribute("id")).toBe("수식-katex");
    expect(headings).toEqual([
      { depth: 2, slug: "수식-katex", text: "수식 (KaTeX)" },
    ]);
  });

  it("renders '## Table of contents' as an ordinary h2", async () => {
    const { root, headings } = await render(
      "## Table of contents\n\n## A\n\n### B\n"
    );
    expect(root.querySelector("details")).toBeNull();
    expect(root.querySelectorAll("h2").map(h => h.text)).toEqual([
      "Table of contents",
      "A",
    ]);
    expect(headings.map(h => h.slug)).toEqual(["table-of-contents", "a", "b"]);
  });
});
