import { describe, expect, it } from "vitest";
import {
  SITE,
  exists,
  htmlPages,
  pageUrlPath,
  postUrlPaths,
  readText,
  xmlTexts,
} from "../support/dist";

describe("rss.xml", () => {
  const xml = readText("rss.xml");
  const channel = xml.replace(/<item>[\s\S]*<\/item>/g, "");
  const items = xmlTexts(xml, "item");

  it("describes the site in the channel", () => {
    expect(xmlTexts(channel, "title")).toEqual(["Hyunbin&apos;s Tech Blog"]);
    expect(xmlTexts(channel, "description")).toEqual([
      "Hyunbin Lee의 개발 기록과 기술 노트",
    ]);
    expect(xmlTexts(channel, "link")).toEqual([`${SITE}/`]);
  });

  it("has exactly one item per built post", () => {
    const links = items.map(item => xmlTexts(item, "link")[0]).sort();
    expect(links).toEqual(postUrlPaths.map(p => `${SITE}${p}`).sort());
  });

  it("gives every item a permalink guid equal to its link and a pubDate", () => {
    for (const item of items) {
      const [link] = xmlTexts(item, "link");
      expect(item).toContain(`<guid isPermaLink="true">${link}</guid>`);
      const [pubDate] = xmlTexts(item, "pubDate");
      expect(pubDate).toMatch(
        /^\w{3}, \d{2} \w{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/
      );
      expect(Number.isNaN(Date.parse(pubDate))).toBe(false);
      expect(xmlTexts(item, "title")[0]).toBeTruthy();
    }
  });
});

describe("sitemap", () => {
  it("indexes sitemap-0.xml", () => {
    expect(xmlTexts(readText("sitemap-index.xml"), "loc")).toEqual([
      `${SITE}/sitemap-0.xml`,
    ]);
    expect(exists("sitemap-0.xml")).toBe(true);
  });

  it("lists exactly the built HTML pages except 404", () => {
    const locs = xmlTexts(readText("sitemap-0.xml"), "loc").sort();
    const pages = htmlPages
      .filter(p => p !== "404.html")
      .map(p => `${SITE}${pageUrlPath(p)}`)
      .sort();
    expect(locs).toEqual(pages);
  });
});

describe("robots.txt", () => {
  const lines = readText("robots.txt")
    .split("\n")
    .map(l => l.trim())
    .filter(Boolean);

  it("allows all crawlers and points to the sitemap index", () => {
    expect(lines).toEqual([
      "User-agent: *",
      "Allow: /",
      `Sitemap: ${SITE}/sitemap-index.xml`,
    ]);
  });
});
