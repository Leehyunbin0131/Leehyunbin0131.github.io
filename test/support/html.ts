import { parse, type HTMLElement } from "node-html-parser";

/**
 * Parses HTML into a queryable DOM. Unlike node-html-parser's default, `<pre>`
 * content is parsed as elements, so Shiki's line spans can be queried.
 */
export function parseHtml(html: string): HTMLElement {
  return parse(html, {
    blockTextElements: { script: true, noscript: true, style: true },
  });
}

/** Returns the first match or throws with the selector in the message. */
export function one(root: HTMLElement, selector: string): HTMLElement {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`no element matches ${selector}`);
  return el;
}
