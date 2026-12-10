import { describe, expect, it } from "vitest";
import {
  SITE,
  htmlPages,
  jsonLd,
  meta,
  nonPostPages,
  pageUrlPath,
  postPages,
  readHtml,
} from "../support/dist";
import { one } from "../support/html";

const SITE_TITLE = "Hyunbin's Tech Blog";
const canonicalOf = (page: string) =>
  one(readHtml(page), 'link[rel="canonical"]').getAttribute("href");

describe.each(htmlPages)("<head> of %s", page => {
  const root = readHtml(page);

  it("declares lang=ko and dir=ltr", () => {
    const html = one(root, "html");
    expect(html.getAttribute("lang")).toBe("ko");
    expect(html.getAttribute("dir")).toBe("ltr");
  });

  it("has a title ending with the site title", () => {
    const title = one(root, "title").text;
    expect(title === SITE_TITLE || title.endsWith(` | ${SITE_TITLE}`)).toBe(
      true
    );
  });

  it("has an absolute canonical URL matched by og:url and twitter:url", () => {
    const canonical = canonicalOf(page);
    expect(canonical).toMatch(new RegExp(`^${SITE}/`));
    expect(meta(root, "property", "og:url")).toEqual([canonical]);
    expect(meta(root, "property", "twitter:url")).toEqual([canonical]);
  });

  it("has absolute og:image and twitter:image", () => {
    const [ogImage] = meta(root, "property", "og:image");
    expect(ogImage).toMatch(new RegExp(`^${SITE}/`));
    expect(meta(root, "property", "twitter:image")).toEqual([ogImage]);
    expect(meta(root, "property", "twitter:card")).toEqual([
      "summary_large_image",
    ]);
  });

  it("links the RSS feed and sitemap", () => {
    const rss = one(root, 'link[rel="alternate"][type="application/rss+xml"]');
    expect(rss.getAttribute("href")).toBe(`${SITE}/rss.xml`);
    expect(one(root, 'link[rel="sitemap"]').getAttribute("href")).toBe(
      "/sitemap-index.xml"
    );
  });
});

describe("canonical URLs of site pages", () => {
  it.each(nonPostPages.concat(postPages))(
    "%s is canonical at its own path",
    page => {
      expect(canonicalOf(page)).toBe(`${SITE}${pageUrlPath(page)}`);
    }
  );
});

describe("non-post pages", () => {
  it.each(nonPostPages.concat("404.html"))("%s uses default-og.jpg", page => {
    expect(meta(readHtml(page), "property", "og:image")).toEqual([
      `${SITE}/default-og.jpg`,
    ]);
  });

  it.each(nonPostPages)("%s has no BlogPosting JSON-LD", page => {
    expect(
      jsonLd(readHtml(page)).filter(d => d["@type"] === "BlogPosting")
    ).toEqual([]);
  });
});

describe.each(postPages)("post page %s", page => {
  const root = readHtml(page);
  const canonical = `${SITE}${pageUrlPath(page)}`;

  it("uses the generated per-post OG image", () => {
    expect(meta(root, "property", "og:image")).toEqual([
      `${canonical}index.png`,
    ]);
  });

  it("declares article:published_time as an ISO date", () => {
    const [published] = meta(root, "property", "article:published_time");
    expect(published).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it("has BlogPosting JSON-LD matching the page", () => {
    const [ld] = jsonLd(root).filter(d => d["@type"] === "BlogPosting");
    expect(ld).toBeDefined();
    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld.datePublished).toBe(
      meta(root, "property", "article:published_time")[0]
    );
    expect(ld.image).toBe(`${canonical}index.png`);
    expect(String(ld.headline)).toContain(one(root, "main h1").text.trim());
  });
});
