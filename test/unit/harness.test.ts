import { describe, expect, it } from "vitest";
import config from "@/config";
import { getPostUrl } from "@/utils/getPostPaths";
import { useTranslations } from "@/i18n";

describe("L0 harness: Astro virtual modules resolve under Vitest", () => {
  it("resolves @/config through the @/ alias and astro:env/client", () => {
    expect(config.posts.perPage).toBe(6);
    expect(config.site.timezone).toBe("Asia/Seoul");
  });

  it("resolves astro:i18n for post URLs", () => {
    expect(getPostUrl("hello-world", "src/content/posts/hello-world.md")).toBe(
      "/posts/hello-world/"
    );
  });

  it("loads locale files through import.meta.glob", () => {
    expect(useTranslations("ko").nav.posts).toBe("글");
  });
});
