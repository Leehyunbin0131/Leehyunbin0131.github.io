import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { HTMLElement } from "node-html-parser";
import { parseHtml } from "./html";

export const DIST = fileURLToPath(new URL("../../dist/", import.meta.url));

if (!existsSync(join(DIST, "index.html"))) {
  throw new Error(
    `dist/ is missing or incomplete (${DIST}). Run \`pnpm build\` before \`pnpm test:dist\`.`
  );
}

/** Absolute site origin + base, without a trailing slash. */
export const SITE = "https://leehyunbin0131.github.io";

export const distPath = (rel: string) => join(DIST, rel);
export const exists = (rel: string) => existsSync(distPath(rel));
export const readText = (rel: string) => readFileSync(distPath(rel), "utf8");
export const readBytes = (rel: string) => readFileSync(distPath(rel));

const htmlCache = new Map<string, HTMLElement>();
export function readHtml(rel: string): HTMLElement {
  let root = htmlCache.get(rel);
  if (!root) {
    root = parseHtml(readText(rel));
    htmlCache.set(rel, root);
  }
  return root;
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

/** Every built HTML page, as dist-relative POSIX paths (assets excluded). */
export const htmlPages: string[] = walk(DIST)
  .map(f => relative(DIST, f).split(sep).join("/"))
  .filter(f => f.endsWith(".html"))
  .filter(f => !f.startsWith("_astro/") && !f.startsWith("pagefind/"))
  .sort();

/** "posts/a/index.html" -> "/posts/a/", "index.html" -> "/", "404.html" -> "/404.html" */
export function pageUrlPath(rel: string): string {
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html"))
    return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

/**
 * Built post pages: every index.html under dist/posts/ except the listing
 * (`posts/index.html`) and its pagination pages (`posts/<n>/index.html`).
 */
export const postPages: string[] = htmlPages.filter(
  f =>
    f.startsWith("posts/") &&
    f !== "posts/index.html" &&
    !/^posts\/\d+\/index\.html$/.test(f)
);

export const postUrlPaths = postPages.map(pageUrlPath);

/** Non-post pages that are part of the site (everything but posts and 404). */
export const nonPostPages = htmlPages.filter(
  f => !postPages.includes(f) && f !== "404.html"
);

export const meta = (
  root: HTMLElement,
  attr: "name" | "property",
  key: string
) =>
  root
    .querySelectorAll(`meta[${attr}="${key}"]`)
    .map(m => m.getAttribute("content"));

export function jsonLd(root: HTMLElement): Record<string, unknown>[] {
  return root
    .querySelectorAll('script[type="application/ld+json"]')
    .map(s => JSON.parse(s.textContent) as Record<string, unknown>);
}

/** Text contents of every <tag>…</tag> in a simple generated XML file. */
export function xmlTexts(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "g");
  return [...xml.matchAll(re)].map(m => m[1]);
}
