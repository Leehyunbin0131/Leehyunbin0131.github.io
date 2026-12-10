import { describe, expect, it } from "vitest";
import { buildTocTree, hasToc } from "@/utils/buildTocTree";

const h = (depth: number, slug: string) => ({ depth, slug, text: slug });

describe("buildTocTree", () => {
  it("nests h3 under the preceding h2", () => {
    expect(buildTocTree([h(2, "a"), h(3, "a1"), h(2, "b")])).toEqual([
      {
        depth: 2,
        slug: "a",
        text: "a",
        children: [{ depth: 3, slug: "a1", text: "a1", children: [] }],
      },
      { depth: 2, slug: "b", text: "b", children: [] },
    ]);
  });

  it("nests a skipped level (h2 -> h4) under the closest shallower heading", () => {
    const tree = buildTocTree([h(2, "a"), h(4, "a-deep"), h(3, "a1")], 4);
    expect(tree).toHaveLength(1);
    expect(tree[0].children.map(c => c.slug)).toEqual(["a-deep", "a1"]);
  });

  it("puts h3 at the top level when the post starts at h3", () => {
    const tree = buildTocTree([h(3, "x"), h(3, "y"), h(2, "z")]);
    expect(tree.map(t => t.slug)).toEqual(["x", "y", "z"]);
  });

  it("drops headings outside 2..maxDepth (h1 and deeper than maxDepth)", () => {
    const tree = buildTocTree([
      h(1, "title"),
      h(2, "a"),
      h(3, "a1"),
      h(4, "a1x"),
    ]);
    expect(tree.map(t => t.slug)).toEqual(["a"]);
    expect(tree[0].children.map(c => c.slug)).toEqual(["a1"]);
    expect(tree[0].children[0].children).toEqual([]);
  });

  it("respects a custom maxDepth", () => {
    expect(buildTocTree([h(2, "a"), h(3, "a1")], 2)).toEqual([
      { depth: 2, slug: "a", text: "a", children: [] },
    ]);
  });
});

describe("hasToc", () => {
  it("needs at least 2 headings in range", () => {
    expect(hasToc([h(2, "a")])).toBe(false);
    expect(hasToc([h(2, "a"), h(3, "b")])).toBe(true);
  });

  it("does not count headings outside the range", () => {
    expect(hasToc([h(1, "t"), h(2, "a"), h(4, "x")])).toBe(false);
    expect(hasToc([h(2, "a"), h(4, "x")], 4)).toBe(true);
  });
});
