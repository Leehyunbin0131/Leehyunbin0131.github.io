import { afterEach, describe, expect, it, vi } from "vitest";
import type { CollectionEntry } from "astro:content";
import { postFilter } from "@/utils/postFilter";
import { getSortedPosts } from "@/utils/getSortedPosts";
import { getUniqueTags } from "@/utils/getUniqueTags";
import { getPostsByGroupCondition } from "@/pages/archives/_utils/getPostsByGroupCondition";

type PostData = CollectionEntry<"posts">["data"];

function post(
  id: string,
  data: Partial<PostData> = {}
): CollectionEntry<"posts"> {
  return {
    id,
    collection: "posts",
    data: {
      author: "Tester",
      title: id,
      description: id,
      tags: ["others"],
      pubDatetime: new Date("2026-01-01T00:00:00Z"),
      ...data,
    },
  } as CollectionEntry<"posts">;
}

const ids = (posts: CollectionEntry<"posts">[]) => posts.map(p => p.id);

/** Simulates a production build (`astro build`) running at `now`. */
function buildAt(now: string) {
  vi.stubEnv("DEV", false);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(now));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("postFilter in dev (Vitest default: import.meta.env.DEV === true)", () => {
  it("hides drafts", () => {
    expect(postFilter(post("d", { draft: true }))).toBe(false);
  });

  it("shows future-dated posts", () => {
    expect(
      postFilter(post("f", { pubDatetime: new Date("2999-01-01T00:00:00Z") }))
    ).toBe(true);
  });
});

describe("postFilter in a production build (site timezone Asia/Seoul)", () => {
  // 2026-03-01 23:00 in Seoul, 14:00 in UTC.
  const NOW = "2026-03-01T14:00:00Z";

  it("hides drafts", () => {
    buildAt(NOW);
    expect(postFilter(post("d", { draft: true }))).toBe(false);
  });

  it("shows a post published earlier the same Seoul day", () => {
    buildAt(NOW);
    expect(
      postFilter(
        post("p", { pubDatetime: new Date("2026-03-01T09:00:00+09:00") })
      )
    ).toBe(true);
  });

  it("shows a post later in the same Seoul day (day-granular publishing)", () => {
    buildAt("2026-03-01T00:30:00+09:00");
    expect(
      postFilter(
        post("p", { pubDatetime: new Date("2026-03-01T23:00:00+09:00") })
      )
    ).toBe(true);
  });

  it("hides a post dated the next Seoul day", () => {
    buildAt(NOW);
    expect(
      postFilter(
        post("p", { pubDatetime: new Date("2026-03-02T00:00:00+09:00") })
      )
    ).toBe(false);
  });

  it("honours a per-post timezone override", () => {
    buildAt(NOW);
    // 16:00Z is already 3/2 in Seoul but still 3/1 in UTC.
    const pubDatetime = new Date("2026-03-01T16:00:00Z");
    expect(postFilter(post("seoul", { pubDatetime }))).toBe(false);
    expect(postFilter(post("utc", { pubDatetime, timezone: "UTC" }))).toBe(
      true
    );
  });
});

describe("getSortedPosts", () => {
  it("sorts newest first by modDatetime, falling back to pubDatetime", () => {
    const posts = [
      post("old", { pubDatetime: new Date("2026-01-01T00:00:00Z") }),
      post("updated", {
        pubDatetime: new Date("2025-06-01T00:00:00Z"),
        modDatetime: new Date("2026-02-01T00:00:00Z"),
      }),
      post("new", { pubDatetime: new Date("2026-01-15T00:00:00Z") }),
      post("nullmod", {
        pubDatetime: new Date("2025-12-01T00:00:00Z"),
        modDatetime: null,
      }),
    ];
    expect(ids(getSortedPosts(posts))).toEqual([
      "updated",
      "new",
      "old",
      "nullmod",
    ]);
  });

  it("drops drafts", () => {
    const posts = [post("a"), post("b", { draft: true })];
    expect(ids(getSortedPosts(posts))).toEqual(["a"]);
  });

  it("drops future posts in a production build", () => {
    buildAt("2026-03-01T14:00:00Z");
    const posts = [
      post("today", { pubDatetime: new Date("2026-03-01T10:00:00+09:00") }),
      post("tomorrow", { pubDatetime: new Date("2026-03-02T10:00:00+09:00") }),
    ];
    expect(ids(getSortedPosts(posts))).toEqual(["today"]);
  });

  it("does not mutate the input array", () => {
    const posts = [
      post("a", { pubDatetime: new Date("2026-01-01T00:00:00Z") }),
      post("b", { pubDatetime: new Date("2026-02-01T00:00:00Z") }),
    ];
    getSortedPosts(posts);
    expect(ids(posts)).toEqual(["a", "b"]);
  });
});

describe("getUniqueTags", () => {
  it("dedupes by slug, keeps the first label and sorts by slug", () => {
    const posts = [
      post("a", { tags: ["TypeScript", "astro"] }),
      post("b", { tags: ["typescript", "Blog"] }),
    ];
    expect(getUniqueTags(posts)).toEqual([
      { tag: "astro", tagName: "astro" },
      { tag: "blog", tagName: "Blog" },
      { tag: "typescript", tagName: "TypeScript" },
    ]);
  });

  it("ignores tags that only appear on drafts", () => {
    const posts = [
      post("a", { tags: ["astro"] }),
      post("d", { tags: ["secret"], draft: true }),
    ];
    expect(getUniqueTags(posts).map(t => t.tag)).toEqual(["astro"]);
  });

  it("slugifies Hangul tags", () => {
    expect(getUniqueTags([post("a", { tags: ["한국어 태그"] })])).toEqual([
      { tag: "한국어-태그", tagName: "한국어 태그" },
    ]);
  });
});

describe("getPostsByGroupCondition", () => {
  it("groups posts by the returned key, keeping input order", () => {
    const posts = [
      post("a", { pubDatetime: new Date("2026-05-01T00:00:00Z") }),
      post("b", { pubDatetime: new Date("2025-05-01T00:00:00Z") }),
      post("c", { pubDatetime: new Date("2026-01-01T00:00:00Z") }),
    ];
    const groups = getPostsByGroupCondition(posts, p =>
      p.data.pubDatetime.getUTCFullYear()
    );
    expect(Object.keys(groups).sort()).toEqual(["2025", "2026"]);
    expect(ids(groups[2026])).toEqual(["a", "c"]);
    expect(ids(groups[2025])).toEqual(["b"]);
  });

  it("returns an empty object for no posts", () => {
    expect(getPostsByGroupCondition([], () => "x")).toEqual({});
  });
});
