import { describe, expect, it, vi } from "vitest";
import config from "@/config";
import { resolveDefaultOgImagePath } from "@/utils/resolveDefaultOgImagePath";
import { resolveTimezone } from "@/utils/resolveTimezone";

describe("resolved config", () => {
  it("applies the values from astro-paper.config.ts", () => {
    expect(config.site.url).toBe("https://leehyunbin0131.github.io/");
    expect(config.site.lang).toBe("ko");
    expect(config.site.dir).toBe("ltr");
    expect(config.site.timezone).toBe("Asia/Seoul");
    expect(config.posts.perPage).toBe(6);
    expect(config.posts.perIndex).toBe(4);
    expect(config.features.search).toBe("pagefind");
    expect(config.features.editPost).toEqual({
      enabled: true,
      url: "https://github.com/Leehyunbin0131/Leehyunbin0131.github.io/edit/main/",
    });
  });
});

describe("resolveDefaultOgImagePath", () => {
  const withOg = (ogImage: string, dynamicOgImage = true) => ({
    ...config,
    site: { ...config.site, ogImage },
    features: { ...config.features, dynamicOgImage },
  });

  it("uses public/default-og.jpg for the site config", () => {
    expect(resolveDefaultOgImagePath(config)).toBe("/default-og.jpg");
  });

  it("falls back to the generated /og.png when the file is missing", () => {
    expect(resolveDefaultOgImagePath(withOg("missing.jpg"))).toBe("/og.png");
  });

  it("throws when the file is missing and dynamic OG images are off", () => {
    expect(() =>
      resolveDefaultOgImagePath(withOg("missing.jpg", false))
    ).toThrow(Error);
  });

  it("rejects anything that is not a single filename", () => {
    for (const bad of ["../x", "a/b.jpg", "a\\b.jpg"]) {
      expect(() => resolveDefaultOgImagePath(withOg(bad))).toThrow(Error);
    }
  });
});

describe("resolveTimezone", () => {
  it("returns a valid IANA zone unchanged", () => {
    expect(resolveTimezone("Asia/Seoul")).toBe("Asia/Seoul");
  });

  it("returns UTC for an empty value", () => {
    expect(resolveTimezone(undefined)).toBe("UTC");
    expect(resolveTimezone("")).toBe("UTC");
  });

  it("falls back to UTC for an unknown zone and warns only once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(resolveTimezone("Bad/Zone")).toBe("UTC");
      expect(resolveTimezone("Bad/Zone")).toBe("UTC");
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toContain("Bad/Zone");
    } finally {
      warn.mockRestore();
    }
  });
});
