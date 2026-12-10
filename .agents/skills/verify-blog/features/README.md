# Hyunbin's Tech Blog verification map

This directory is the maintained source for verifying the user-facing behavior of **Hyunbin's Tech Blog** (`leehyunbin0131-blog`). Read this index before driving the site, then follow the matching feature file as the recipe.

## Baseline preconditions

- Launch an isolated production preview server with `./.agents/skills/verify-blog/scripts/verify-blog.sh launch --run <run-id>` and record `port`, `baseUrl`, and `evidenceDir`.
- Run `./.agents/skills/verify-blog/scripts/verify-blog.sh doctor --run <run-id>` and require `healthy: true` (owned PID, matching git revision, clean `/search/`, and Pagefind post count matching `dist/posts/`).
- Confirm `preview_status({})` reports `available: true` with the `incognito` profile.
- Open a fresh incognito tab via `preview_open({ target: { kind: "environment-port", port: <PORT>, path: "/" }, profileId: "incognito", open: false, reuseExistingTab: false })` and pass its `tabId` to every subsequent browser call.
- Baseline seed content in `src/content/posts/` includes at least `hello-world.md` (`안녕하세요, 블로그를 시작합니다`, featured: `true`, tags: `blog`, `astro`, with Python/C++ code blocks, KaTeX math, a Mermaid flowchart, and Giscus comments) and `src/content/pages/about.md`.
- Never drive an already-running `pnpm dev` server on port `4321` or a browser tab owned by the user.

## Driving conventions

- Start every recipe from the baseline state unless its preconditions specify a viewport (`preview_resize`) or color scheme (`preview_set_appearance`).
- Prefer accessible roles and Korean accessible names from `preview_snapshot` (`locator: "aria-ref=<ref>"`) over CSS selectors or pixel coordinates.
- Refresh `preview_snapshot` after every navigation or DOM-replacing interaction; `aria-ref` handles expire on navigation and View Transitions swaps.
- Wait for asynchronous hydration (Pagefind UI, Mermaid SVG rendering, Giscus iframe) with `preview_wait_for`, never fixed sleeps.
- Use `preview_evaluate` only for read-only inspection of DOM attributes, storage, computed styles, or SVG geometry—never to bypass user clicks or typing.
- Close the opened tab (`t3_preview_close`) and run `./.agents/skills/verify-blog/scripts/verify-blog.sh cleanup --run <run-id>` after every run, including failed runs. Never remove proof artifacts in `/tmp/verify-blog-evidence/<run-id>/`.

## Proof and skip reporting

- Capture both the user action (or pre-action state) and the resulting state, not only the final screen.
- UI proof includes a copied PNG screenshot (`preview_snapshot({ tabId, save: true })` copied into `<evidenceDir>/<feature>/`), the matching `accessibilityTree` saved as `.aria.txt`, and any read-only DOM/storage state saved as `.state.json`.
- HTTP/asset proof includes `<evidenceDir>/<feature>/http-checks.json` produced by `verify-blog.sh check-http`.
- Record the feature slug and entry point used with every artifact.
- If a sub-feature cannot run because seed content or environment preconditions are unmet (for example, pagination with `<= 6` posts, adjacent prev/next posts with `< 2` posts, or image lightbox with zero article images), report the unmet precondition and attempted path—never weaken the recipe to force a pass.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order:

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with preview_* and verify-blog.sh` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command or tool call and its observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands, and observable proof.

## Features

- [Navigation and discovery](./navigation-and-discovery.md) covers desktop and mobile header navigation, skip-to-content accessibility, tag filtering, archive grouping, About page, and 404 recovery.
- [Search](./search.md) covers Korean Pagefind search, URL `?q=` query hydration, matching, empty state, clearing, and `뒤로 가기` return to search results.
- [Post reading and rendering](./post-reading-and-rendering.md) covers post display, Shiki code copy, KaTeX math, client-side Mermaid SVG rendering, desktop side TOC vs mobile TOC popover, scroll progress, and Giscus comment mounting.
- [Theme toggle and sync](./theme-toggle-and-sync.md) covers manual light/dark toggle, persistence across reload and View Transitions, OS color-scheme sync, and live Mermaid/Giscus theme synchronization.
- [Feeds, SEO, and OG assets](./feeds-seo-and-og.md) covers RSS, XML sitemaps, `robots.txt`, dynamic Hangul OG PNG images, canonical/OpenGraph/JSON-LD metadata, and `pnpm test:dist` verification.
