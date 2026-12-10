# Feeds, SEO, and OG assets

Feeds, SEO, and OG assets ensures readers, feed aggregators, search crawlers, and social previews receive valid RSS, XML sitemaps, `robots.txt`, dynamic Hangul PNG Open Graph images, and structured HTML metadata across all built routes.

## Sub-features

- `feed-rss` serves a valid RSS 2.0 XML document at `/rss.xml` listing published posts.
- `seo-sitemap-robots` serves `/sitemap-index.xml`, `/sitemap-0.xml`, and `/robots.txt` pointing to the canonical site URL.
- `og-images` serves valid PNG binary images at `/og.png` and `/posts/<slug>/index.png`.
- `seo-head-meta` emits canonical URLs, OpenGraph/Twitter tags, and `BlogPosting` JSON-LD on post pages.
- `dist-contract-suite` verifies the full static build against `test/site/*.test.ts`.

## How to get to it (user POV)

- Click the `RSS Feed` link in the home hero (`href="/rss.xml"`).
- Fetch `/rss.xml`, `/sitemap-index.xml`, `/sitemap-0.xml`, `/robots.txt`, `/og.png`, and `/posts/hello-world/index.png` via HTTP client or social card crawler.
- Inspect document `<head>` metadata on `/` and `/posts/hello-world/`.

## Driving it with preview_* and verify-blog.sh

Preconditions:

- `verify-blog.sh doctor --run <run-id>` reports `healthy: true`.
- `dist/` is freshly built for the current git revision.

- **Run live HTTP endpoint checks.** Execute `./.agents/skills/verify-blog/scripts/verify-blog.sh check-http --run <run-id> --feature feeds-seo-and-og`. Command exits `0`, prints `allPassed: true`, and writes `<evidenceDir>/feeds-seo-and-og/http-checks.json` confirming HTTP `200` status, content types, non-empty PNG magic bytes (`89504e470d0a1a0a`) for `/og.png` and `/posts/hello-world/index.png`, RSS/sitemap XML contents, `robots.txt`, Pagefind index JSON, and `404` status for an unknown route.
- **Run built-site contract tests.** Execute `pnpm test:dist` and capture its summary output to `<evidenceDir>/feeds-seo-and-og/vitest-dist.log`. All specs under `test/site/` (feeds, head-meta, hello-world-golden, listing-pages, og-images, quirks, routes, search) pass with exit code `0`.
- **Inspect rendered OG image in browser.** Optionally open `/posts/hello-world/index.png` in the incognito preview tab (`preview_navigate({ tabId, target: { kind: "environment-port", port: <PORT>, path: "/posts/hello-world/index.png" } })`) and capture `preview_snapshot({ tabId, save: true })` to visually verify Hangul glyph rendering (Pretendard TTF via satori) without tofu/missing boxes.
- **Proof.** Retain `<evidenceDir>/feeds-seo-and-og/http-checks.json`, `vitest-dist.log`, and (if visually checked) the copied OG image screenshot `og-hello-world.png`.

## Gotchas

- `test/site/quirks.test.ts` intentionally pins 5 known build quirks (`D1` missing `/favicon.ico`, `D2` JSON-LD headline suffix, `D3` duplicate `og:type` on posts, `D4` `/404/` canonical URL, `D5` leading blank line in `robots.txt`); check `test/site/quirks.test.ts` before treating those as regressions.
- Dynamic OG images depend on build-time Pretendard TTF font loading (`astro.config.ts`); checking only HTTP `200` and PNG magic bytes confirms image emission, while rendering `/posts/hello-world/index.png` in the preview tab proves Korean characters actually draw properly.
- `pnpm test:dist` reads `dist/` directly from disk, whereas `verify-blog.sh check-http` verifies the live HTTP responses served by `astro preview`; run both when proving build + serving behavior.
