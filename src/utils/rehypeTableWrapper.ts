import type { RehypePlugin } from "@astrojs/markdown-remark";
import type { ElementContent, Nodes } from "hast";

/** An MDX JSX element such as `<ResponsiveTable>`; hast's own types omit it. */
type MdxJsxFlowElement = {
  type: "mdxJsxFlowElement";
  name: string | null;
  children: ElementContent[];
};

/**
 * Rehype plugin that wraps each table in a focusable, horizontally scrollable
 * `div.table-wrapper`, so wide tables scroll inside the post on small screens
 * instead of widening the page. `tabindex="0"` lets keyboard users scroll it.
 *
 * Tables inside `<ResponsiveTable>` (MDX) are skipped: it has its own wrapper.
 */
export const rehypeTableWrapper: RehypePlugin = () => tree => {
  const wrap = (node: Nodes | MdxJsxFlowElement) => {
    if (!("children" in node)) return;
    if (node.type === "mdxJsxFlowElement" && node.name === "ResponsiveTable")
      return;

    node.children.forEach((child, index) => {
      if (child.type === "element" && child.tagName === "table") {
        node.children[index] = {
          type: "element",
          tagName: "div",
          properties: { className: ["table-wrapper"], tabIndex: 0 },
          children: [child],
        };
        return;
      }
      wrap(child);
    });
  };

  wrap(tree);
};
