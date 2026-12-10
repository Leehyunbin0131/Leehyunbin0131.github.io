// Known quirks of the current build, pinned by name so that fixing one is a
// deliberate change: when you fix a quirk, flip or delete its test here.
import { describe, expect, it } from "vitest";
import {
  SITE,
  exists,
  htmlPages,
  jsonLd,
  meta,
  postPages,
  readHtml,
  readText,
} from "../support/dist";
import { one } from "../support/html";

describe("known quirks", () => {
  it("D1: pages link /favicon.ico although the file is not built", () => {
    expect(exists("favicon.ico")).toBe(false);
    for (const page of htmlPages) {
      const icons = readHtml(page)
        .querySelectorAll('link[rel="icon"]')
        .map(l => l.getAttribute("href"));
      expect(icons, page).toContain("/favicon.ico");
    }
  });

  it("D2: JSON-LD headline carries the ' | <site title>' suffix", () => {
    for (const page of postPages) {
      const root = readHtml(page);
      const [ld] = jsonLd(root).filter(d => d["@type"] === "BlogPosting");
      const title = one(root, "main h1").text.trim();
      expect(ld.headline, page).toBe(`${title} | Hyunbin's Tech Blog`);
    }
  });

  it("D3: post pages declare og:type twice (website, then article)", () => {
    for (const page of postPages) {
      expect(meta(readHtml(page), "property", "og:type"), page).toEqual([
        "website",
        "article",
      ]);
    }
  });

  it("D4: 404.html declares /404/ as its canonical URL", () => {
    expect(
      one(readHtml("404.html"), 'link[rel="canonical"]').getAttribute("href")
    ).toBe(`${SITE}/404/`);
  });

  it("D5: robots.txt starts with a blank line", () => {
    expect(readText("robots.txt").startsWith("\nUser-agent: *\n")).toBe(true);
  });
});
