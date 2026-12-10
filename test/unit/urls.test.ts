import { describe, expect, it } from "vitest";
import { slugifyAll, slugifyStr } from "@/utils/slugify";
import { toTransitionName } from "@/utils/toTransitionName";
import { getPostSlug, getPostUrl } from "@/utils/getPostPaths";
import { getAssetPath, stripLocale } from "@/utils/withBase";

describe("slugifyStr", () => {
  it("lowercases and hyphenates ASCII strings", () => {
    expect(slugifyStr("E2E Testing")).toBe("e2e-testing");
    expect(slugifyStr("TypeScript")).toBe("typescript");
  });

  it("keeps Hangul characters instead of dropping them", () => {
    expect(slugifyStr("한국어 태그")).toBe("한국어-태그");
    expect(slugifyStr("React 한글")).toBe("react-한글");
  });

  it("keeps some ASCII punctuation as-is (current behavior)", () => {
    expect(slugifyStr("node.js")).toBe("node.js");
    expect(slugifyStr("C++")).toBe("c++");
  });
});

describe("slugifyAll", () => {
  it("slugifies every entry and keeps order", () => {
    expect(slugifyAll(["Hello World", "한국어 태그", "Astro"])).toEqual([
      "hello-world",
      "한국어-태그",
      "astro",
    ]);
  });
});

describe("toTransitionName", () => {
  it("turns dots into hyphens", () => {
    expect(toTransitionName("hello.world")).toBe("hello-world");
  });

  it("prefixes names that would start with a digit", () => {
    expect(toTransitionName("2024 recap")).toBe("p-2024-recap");
  });

  it("falls back to 'post' when nothing usable remains", () => {
    expect(toTransitionName("")).toBe("post");
    expect(toTransitionName("---")).toBe("post");
  });

  it("hex-encodes non-ASCII characters as u + 6 hex digits", () => {
    expect(toTransitionName("한")).toBe("u00d55c");
    expect(toTransitionName("Hello 세계")).toBe("hello-u00c138u00acc4");
  });

  it("replaces characters that are invalid in a CSS ident", () => {
    expect(toTransitionName("a:b")).toBe("a-b");
  });

  it("always produces a valid CSS custom-ident", () => {
    for (const input of ["hello.world", "2024", "한국어", "a:b/c", "", "x y"]) {
      expect(toTransitionName(input)).toMatch(/^[a-zA-Z_-][a-zA-Z0-9_-]*$/);
    }
  });
});

describe("getPostSlug", () => {
  it("uses the id for a post at the collection root", () => {
    expect(getPostSlug("hello-world", "src/content/posts/hello-world.md")).toBe(
      "/hello-world"
    );
  });

  it("keeps nested directories as slug segments", () => {
    expect(
      getPostSlug("examples/my-post", "src/content/posts/examples/my-post.md")
    ).toBe("/examples/my-post");
  });

  it("slugifies directory names", () => {
    expect(getPostSlug("x", "src/content/posts/My Dir/x.md")).toBe("/my-dir/x");
  });

  it("skips directories starting with an underscore", () => {
    expect(getPostSlug("x", "src/content/posts/_drafts/x.md")).toBe("/x");
    expect(getPostSlug("x", "src/content/posts/My Dir/_wip/x.md")).toBe(
      "/my-dir/x"
    );
  });

  it("works without a file path", () => {
    expect(getPostSlug("hello-world", undefined)).toBe("/hello-world");
  });
});

describe("getPostUrl", () => {
  it("builds a trailing-slash URL under /posts/ for the default locale", () => {
    expect(
      getPostUrl("examples/my-post", "src/content/posts/examples/my-post.md")
    ).toBe("/posts/examples/my-post/");
  });
});

describe("getAssetPath", () => {
  it("prefixes a single leading slash (base is '/')", () => {
    expect(getAssetPath("og.png")).toBe("/og.png");
    expect(getAssetPath("/og.png")).toBe("/og.png");
    expect(getAssetPath("//og.png")).toBe("/og.png");
  });

  it("returns the base root for an empty path", () => {
    expect(getAssetPath("")).toBe("/");
  });
});

describe("stripLocale", () => {
  it("strips a matching locale prefix", () => {
    expect(stripLocale("/en/posts/foo", "en")).toBe("/posts/foo");
    expect(stripLocale("/en", "en")).toBe("/");
  });

  it("leaves other paths unchanged", () => {
    expect(stripLocale("/posts/foo", "en")).toBe("/posts/foo");
    expect(stripLocale("/english/foo", "en")).toBe("/english/foo");
  });
});
