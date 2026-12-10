import { describe, expect, it } from "vitest";
import { tplStr, useTranslations } from "@/i18n";
import config from "@/config";
import ko from "@/i18n/lang/ko";
import en from "@/i18n/lang/en";

describe("tplStr", () => {
  it("fills placeholders regardless of their order in the template", () => {
    expect(tplStr("{{b}} then {{a}}", { a: 1, b: "two" })).toBe("two then 1");
  });

  it("replaces a missing variable with an empty string", () => {
    expect(tplStr("Share on {{platform}}!", {})).toBe("Share on !");
  });

  it("leaves text without placeholders unchanged", () => {
    expect(tplStr("plain", { a: 1 })).toBe("plain");
  });
});

describe("useTranslations", () => {
  it("returns Korean strings for 'ko'", () => {
    const t = useTranslations("ko");
    expect(t.nav.posts).toBe("글");
    expect(t.post.tableOfContents).toBe("목차");
  });

  it("falls back to English for an unknown locale", () => {
    expect(useTranslations("fr").nav.posts).toBe(en.nav.posts);
  });

  it("uses the site language when called with undefined", () => {
    expect(config.site.lang).toBe("ko");
    expect(useTranslations(undefined).nav.posts).toBe(ko.nav.posts);
  });

  it("always provides the table-of-contents labels", () => {
    for (const locale of ["ko", "en", "fr"]) {
      const t = useTranslations(locale);
      expect(t.post.tableOfContents).toBeTruthy();
      expect(t.a11y.skipTableOfContents).toBeTruthy();
    }
  });
});

describe("locale files", () => {
  const keyPaths = (obj: object, prefix = ""): string[] =>
    Object.entries(obj).flatMap(([k, v]) =>
      v && typeof v === "object"
        ? keyPaths(v, `${prefix}${k}.`)
        : [`${prefix}${k}`]
    );

  it("ko and en define the same keys", () => {
    expect(keyPaths(ko).sort()).toEqual(keyPaths(en).sort());
  });

  it("ko keeps every {{placeholder}} that en uses", () => {
    const placeholders = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort();
    const get = (obj: object, path: string) =>
      path.split(".").reduce<unknown>((o, k) => (o as never)[k], obj) as string;
    for (const path of keyPaths(en)) {
      expect(placeholders(get(ko, path)), path).toEqual(
        placeholders(get(en, path))
      );
    }
  });
});
