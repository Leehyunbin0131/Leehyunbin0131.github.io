import { readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  distPath,
  exists,
  postPages,
  readHtml,
  readText,
} from "../support/dist";
import { one } from "../support/html";

describe("search page", () => {
  it("mounts pagefind with the bundle path and locale", () => {
    const el = one(readHtml("search/index.html"), "#pagefind-search");
    expect(el.getAttribute("data-bundle-path")).toBe("/pagefind/");
    expect(el.getAttribute("data-locale")).toBe("ko");
    expect(el.getAttribute("data-backurl")).toBe("/search/");
  });
});

const nonEmptyFile = (rel: string) =>
  exists(rel) &&
  statSync(distPath(rel)).isFile() &&
  statSync(distPath(rel)).size > 0;

const filesIn = (rel: string) =>
  exists(rel)
    ? readdirSync(distPath(rel)).filter(f => nonEmptyFile(`${rel}/${f}`))
    : [];

describe("pagefind index", () => {
  const entry = JSON.parse(readText("pagefind/pagefind-entry.json")) as {
    languages: Record<
      string,
      { hash: string; wasm: string | null; page_count: number }
    >;
  };

  it("indexes exactly the post pages, in Korean", () => {
    expect(Object.keys(entry.languages)).toEqual(["ko"]);
    expect(entry.languages.ko.page_count).toBe(postPages.length);
  });

  it.each([
    "pagefind/pagefind.js",
    "pagefind/pagefind-ui.js",
    "pagefind/pagefind-ui.css",
    "pagefind/pagefind-worker.js",
    "pagefind/pagefind-highlight.js",
  ])("ships the runtime asset %s", file => {
    expect(nonEmptyFile(file), file).toBe(true);
  });

  it("ships the Korean index metadata named in pagefind-entry.json", () => {
    const meta = `pagefind/pagefind.${entry.languages.ko.hash}.pf_meta`;
    expect(nonEmptyFile(meta), meta).toBe(true);
  });

  it("ships a wasm module", () => {
    const { wasm } = entry.languages.ko;
    if (wasm) {
      const file = `pagefind/wasm.${wasm}.pagefind`;
      expect(nonEmptyFile(file), file).toBe(true);
    }
    expect(
      filesIn("pagefind").filter(f => /^wasm\..+\.pagefind$/.test(f))
    ).not.toEqual([]);
  });

  it.each(["pagefind/index", "pagefind/fragment"])(
    "%s/ holds at least one file",
    dir => {
      expect(filesIn(dir), dir).not.toEqual([]);
    }
  );
});
