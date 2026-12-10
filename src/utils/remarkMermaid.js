import { visit } from "unist-util-visit";

/**
 * Remark plugin that turns ```mermaid fenced code blocks into
 * `<div class="mermaid">` elements holding the raw diagram source.
 *
 * Using `<div>` instead of `<pre>` avoids AstroPaper's code-block Copy button
 * script decorating the element before Mermaid reads its source.
 * The block is no longer a `code` node, so Shiki leaves it alone, and the
 * diagram is rendered in the browser by `src/components/MermaidRenderer.astro`.
 */
export const remarkMermaid = () => tree => {
  visit(tree, "code", (node, index, parent) => {
    if (node.lang !== "mermaid" || !parent || index === undefined) return;
    parent.children[index] = {
      type: "mermaid",
      data: {
        hName: "div",
        hProperties: {
          className: ["mermaid"],
          "data-source": node.value,
        },
        hChildren: [{ type: "text", value: node.value }],
      },
    };
  });
};
