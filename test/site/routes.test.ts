import { describe, expect, it } from "vitest";
import { exists, postPages } from "../support/dist";

describe("built routes", () => {
  it.each([
    "index.html",
    "404.html",
    "about/index.html",
    "archives/index.html",
    "posts/index.html",
    "tags/index.html",
    "search/index.html",
    "rss.xml",
    "robots.txt",
    "sitemap-index.xml",
    "sitemap-0.xml",
    "og.png",
    "default-og.jpg",
    "favicon.svg",
    "pagefind/pagefind-entry.json",
  ])("emits %s", file => {
    expect(exists(file)).toBe(true);
  });

  it("emits at least one post page", () => {
    expect(postPages.length).toBeGreaterThan(0);
  });

  it("emits an OG image next to every post page", () => {
    for (const page of postPages) {
      expect(exists(page.replace(/index\.html$/, "index.png")), page).toBe(
        true
      );
    }
  });

  it("does not emit favicon.ico (see quirks D1)", () => {
    expect(exists("favicon.ico")).toBe(false);
  });
});
