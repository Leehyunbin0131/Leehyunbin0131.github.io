// Golden canary for the current hello-world post. It pins the rendered result
// of every content feature that post exercises; update it deliberately if the
// post's content changes.
import { describe, expect, it } from "vitest";
import { SITE, readHtml } from "../support/dist";
import { one } from "../support/html";

const PAGE = "posts/hello-world/index.html";
const URL_ = `${SITE}/posts/hello-world/`;

describe("hello-world golden page", () => {
  const root = readHtml(PAGE);
  const main = one(root, "main#main-content");
  const article = one(main, "article#article");

  it("is the pagefind body", () => {
    expect(main.hasAttribute("data-pagefind-body")).toBe(true);
  });

  it("shows title, date, author and tags", () => {
    expect(one(main, "h1").text.trim()).toBe("안녕하세요, 블로그를 시작합니다");
    const time = one(main, "time");
    expect(time.getAttribute("datetime")).toBe("2026-12-10T00:00:00.000Z");
    expect(time.text.trim()).toBe("2026.12.10");
    const tagLinks = main
      .querySelectorAll('a[href^="/tags/"]')
      .map(a => [a.getAttribute("href"), a.text.trim()]);
    expect(tagLinks).toEqual([
      ["/tags/blog/", "#blog"],
      ["/tags/astro/", "#astro"],
    ]);
  });

  it("links the edit page on GitHub", () => {
    const edit = main
      .querySelectorAll("a")
      .find(a => a.text.includes("페이지 수정"));
    expect(edit?.getAttribute("href")).toBe(
      "https://github.com/Leehyunbin0131/Leehyunbin0131.github.io/edit/main/src/content/posts/hello-world.md"
    );
  });

  it("renders a TOC (side + popover) pointing at the article headings", () => {
    const headingIds = article.querySelectorAll("h2").map(h => h.id);
    expect(headingIds).toEqual([
      "코드-블록",
      "수식-katex",
      "다이어그램-mermaid",
      "댓글-giscus",
    ]);
    const tocs = root.querySelectorAll("nav[data-toc-nav]");
    expect(tocs).toHaveLength(2);
    for (const toc of tocs) {
      expect(
        toc.querySelectorAll("a").map(a => a.getAttribute("href"))
      ).toEqual(headingIds.map(id => `#${id}`));
      expect(toc.closest("[data-pagefind-ignore]")).not.toBeNull();
    }
  });

  it("renders math, mermaid and highlighted code", () => {
    expect(article.querySelectorAll(".katex-display")).toHaveLength(2);
    expect(article.querySelectorAll(".katex").length).toBeGreaterThanOrEqual(4);
    const mermaid = article.querySelectorAll("div.mermaid");
    expect(mermaid).toHaveLength(1);
    expect(mermaid[0].getAttribute("data-source")).toMatch(/^flowchart LR\n/);
    expect(
      article
        .querySelectorAll("pre[data-language]")
        .map(p => p.getAttribute("data-language"))
    ).toEqual(["python", "cpp"]);
  });

  it("has share links that carry the post URL", () => {
    const hrefs = main
      .querySelectorAll("a")
      .map(a => a.getAttribute("href") ?? "");
    expect(hrefs).toContain(`https://x.com/intent/post?url=${URL_}`);
    expect(hrefs).toContain(`https://www.facebook.com/sharer.php?u=${URL_}`);
    expect(hrefs).toContain(`mailto:?subject=See%20this%20post&body=${URL_}`);
  });

  it("embeds Giscus outside the search index", () => {
    const giscus = one(main, "[data-repo]");
    expect(giscus.attributes).toMatchObject({
      "data-repo": "Leehyunbin0131/Leehyunbin0131.github.io",
      "data-repo-id": "R_kgDOWN4Zig",
      "data-category": "Announcements",
      "data-category-id": "DIC_kwDOWN4Zis4DNHXr",
      "data-mapping": "pathname",
      "data-lang": "ko",
      "data-loading": "lazy",
    });
    expect(giscus.closest("[data-pagefind-ignore]")).not.toBeNull();
  });

  it("shows the footer copyright", () => {
    expect(one(root, "footer").text).toMatch(/© \d{4} Hyunbin Lee · 이현빈/);
  });
});
