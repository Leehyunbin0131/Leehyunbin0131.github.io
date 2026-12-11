import { describe, expect, it } from "vitest";
import config from "@/config";
import { exists, htmlPages, postUrlPaths, readHtml } from "../support/dist";
import { one } from "../support/html";

/** `/posts/` and its pagination pages (`/posts/2/`) are listings, not posts. */
const isListingHref = (href: string) => /^\/posts\/(?:\d+\/)?$/.test(href);

/** Every link under /posts/ that is not a listing link, broken ones included. */
const postLinks = (root: ReturnType<typeof readHtml>) =>
  root
    .querySelectorAll('a[href^="/posts/"]')
    .map(a => a.getAttribute("href")!)
    .filter(href => !isListingHref(href));

const resolvesToBuiltPost = (href: string) =>
  postUrlPaths.includes(href) && exists(`${href.slice(1)}index.html`);

const tagPages = htmlPages.filter(
  f => f.startsWith("tags/") && f !== "tags/index.html"
);
const postListingPages = htmlPages.filter(f =>
  /^posts\/(?:\d+\/)?index\.html$/.test(f)
);

describe("post links on listing pages", () => {
  it("finds the post listing and at least one tag page", () => {
    expect(postListingPages).toContain("posts/index.html");
    expect(tagPages.length).toBeGreaterThan(0);
  });

  it.each([
    "index.html",
    "archives/index.html",
    ...postListingPages,
    ...tagPages,
  ])("%s links only to built posts", page => {
    const broken = postLinks(readHtml(page)).filter(
      href => !resolvesToBuiltPost(href)
    );
    expect(broken, `broken post links on ${page}`).toEqual([]);
  });

  it.each(["posts/index.html", ...tagPages])(
    "%s lists at least one post",
    page => {
      const main = one(readHtml(page), "main");
      expect(
        postLinks(main).filter(resolvesToBuiltPost).length
      ).toBeGreaterThan(0);
    }
  );
});

describe("home page", () => {
  const root = readHtml("index.html");
  const main = one(root, "main");
  const featured = main.querySelector("section#featured");
  const recent = main.querySelector("section#recent-posts");
  const featuredLinks = featured ? postLinks(featured) : [];
  const recentLinks = recent ? postLinks(recent) : [];

  it("loads the editorial display font and applies it to the brand and hero", () => {
    const stylesheets = root
      .querySelectorAll('link[rel="stylesheet"]')
      .map(l => l.getAttribute("href") ?? "");
    expect(
      stylesheets.some(
        href => href.includes("Fraunces") && href.includes("Hahmlet")
      )
    ).toBe(true);

    const brandLink = one(root, 'header a[href="/"]');
    expect(brandLink.classList.contains("font-display")).toBe(true);
    expect(brandLink.text).toContain("무엇을, 왜");

    const hero = one(main, "section#hero");
    const heroHeading = one(hero, "h1");
    expect(heroHeading.classList.contains("font-display")).toBe(true);
    expect(heroHeading.text.trim()).toBe("무엇을, 왜");
    expect(hero.text).toContain("No-one knows exactly what they want.");
  });

  it("lists at least one post", () => {
    expect(featuredLinks.length + recentLinks.length).toBeGreaterThan(0);
  });

  it("caps recent posts at posts.perIndex", () => {
    expect(recentLinks.length).toBeLessThanOrEqual(config.posts.perIndex);
  });

  it("does not repeat featured posts under recent posts", () => {
    expect(recentLinks.filter(l => featuredLinks.includes(l))).toEqual([]);
  });

  it("links to all posts", () => {
    expect(main.querySelectorAll('a[href="/posts/"]').length).toBeGreaterThan(
      0
    );
  });
});

describe.each([
  ["posts/index.html", "/posts/", "글 (페이지 1)"],
  ["tags/index.html", "/tags/", "태그"],
  ["archives/index.html", "/archives/", "아카이브"],
  ["about/index.html", "/about/", "소개"],
  ["search/index.html", "/search/", "검색"],
  ["tags/blog/index.html", "/tags/", "blog"],
])("%s", (page, navHref, crumb) => {
  const root = readHtml(page);

  it("marks its section in the header nav", () => {
    const current = root
      .querySelectorAll("#menu-items a[aria-current='page']")
      .map(a => a.getAttribute("href"));
    expect(current).toEqual([navHref]);
  });

  it("has a breadcrumb from home to the current page", () => {
    const nav = one(root, 'nav[aria-label="breadcrumb"]');
    expect(nav.querySelector("a")?.getAttribute("href")).toBe("/");
    expect(one(nav, '[aria-current="page"]').text.trim()).toBe(crumb);
  });
});

describe("tags index", () => {
  const hrefs = one(readHtml("tags/index.html"), "main")
    .querySelectorAll('a[href^="/tags/"]')
    .map(a => a.getAttribute("href")!);

  it("lists tags in alphabetical order", () => {
    expect(hrefs.length).toBeGreaterThan(0);
    expect(hrefs).toEqual([...hrefs].sort());
  });

  it("links only to built tag pages", () => {
    for (const href of hrefs)
      expect(exists(`${href.slice(1)}index.html`), href).toBe(true);
  });
});

describe("archives", () => {
  const main = one(readHtml("archives/index.html"), "main");
  const sups = main.querySelectorAll("sup");
  const label = (sup: (typeof sups)[number]) =>
    sup.previousElementSibling?.text.trim() ?? "";
  const years = sups.filter(s => /^\d{4}$/.test(label(s)));
  const months = sups.filter(s => /^\d{1,2}월$/.test(label(s)));

  it("groups posts by year, newest year first", () => {
    const ys = years.map(label).map(Number);
    expect(ys.length).toBeGreaterThan(0);
    expect(ys).toEqual([...ys].sort((a, b) => b - a));
  });

  it("shows a count per year equal to the posts listed under it", () => {
    for (const sup of years) {
      const block = sup.parentNode!;
      expect(Number(sup.text), label(sup)).toBe(postLinks(block).length);
    }
  });

  it("labels months in Korean with counts that add up to the year", () => {
    expect(months.length).toBeGreaterThan(0);
    for (const sup of years) {
      const block = sup.parentNode!;
      const monthTotal = block
        .querySelectorAll("sup")
        .filter(s => months.includes(s))
        .reduce((n, s) => n + Number(s.text), 0);
      expect(monthTotal).toBe(Number(sup.text));
    }
  });

  it("lists every post exactly once", () => {
    expect(postLinks(main).sort()).toEqual([...postUrlPaths].sort());
  });
});
