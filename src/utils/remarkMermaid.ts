import type { RemarkPlugin } from "@astrojs/markdown-remark";
import type { Data, Node } from "mdast";
import { visit } from "unist-util-visit";

/** A ```mermaid block, rendered by remark-rehype as `data.hName`. */
interface Mermaid extends Node {
  type: "mermaid";
  data: Data;
}

declare module "mdast" {
  interface BlockContentMap {
    mermaid: Mermaid;
  }
  interface RootContentMap {
    mermaid: Mermaid;
  }
}

/**
 * Remark plugin that turns ```mermaid fenced code blocks into
 * `<div class="mermaid">` elements holding the raw diagram source.
 *
 * Using `<div>` instead of `<pre>` avoids AstroPaper's code-block Copy button
 * script decorating the element before Mermaid reads its source.
 * The block is no longer a `code` node, so Shiki leaves it alone, and the
 * diagram is rendered in the browser by `src/components/MermaidRenderer.astro`.
 */
export const remarkMermaid: RemarkPlugin = () => tree => {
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
