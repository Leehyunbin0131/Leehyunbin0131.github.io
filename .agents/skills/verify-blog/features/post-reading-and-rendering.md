# Post reading and rendering

Post reading and rendering lets a reader read a full technical post with Shiki syntax-highlighted code blocks and copy buttons, KaTeX inline and display math, client-side Mermaid SVG diagrams, heading anchor links, reading progress bar, responsive table of contents (desktop side TOC and mobile floating TOC popover), share/edit links, and Giscus comments.

## Sub-features

- `post-header-and-meta` renders title, Korean publish date, author, tag pills, and `페이지 수정` link.
- `post-code-copy` renders Shiki code blocks and copies code with `복사` -> `복사됨` feedback.
- `post-katex` renders inline (`.katex`) and display (`.katex-display`) math formulas without raw TeX fallback.
- `post-mermaid` lazily loads Mermaid and replaces `div.mermaid` text source with an inline `<svg>` (`data-processed="true"`, no `data-error`).
- `post-toc-desktop` shows the sticky side `목차` on viewports `>= 1280px`, highlights the active section on scroll, and returns to top via `맨 위로`.
- `post-toc-mobile` hides the side TOC below `1280px` and exposes the floating `#post-fab` button (`목차`) that toggles `#toc-popover`.
- `post-giscus` mounts the Giscus script inside `section[aria-label="댓글"]` and creates `iframe.giscus-frame`.

## How to get to it (user POV)

- Click a post card title (such as `안녕하세요, 블로그를 시작합니다`) from `/`, `/posts/`, `/tags/<tag>/`, `/archives/`, or `/search/`.
- Navigate directly to `/posts/hello-world/`.

## Driving it with preview_* and verify-blog.sh

Preconditions:

- `verify-blog.sh doctor --run <run-id>` reports `healthy: true`.
- An incognito tab is open with desktop viewport (`1440x900`).
- Seed post `/posts/hello-world/` exists and contains code blocks (`python`, `cpp`), KaTeX math, a Mermaid flowchart, multiple `h2` headings, and Giscus comments.

- **Open post and wait for Mermaid.** Navigate to `/posts/hello-world/` (or click `안녕하세요, 블로그를 시작합니다` from `/`). Wait for Mermaid rendering with `preview_wait_for({ tabId, selector: 'div.mermaid[data-processed="true"] svg' })`. Snapshot and verify `h1` reads `안녕하세요, 블로그를 시작합니다`, tags `blog` and `astro` are visible, and `페이지 수정` points to `https://github.com/Leehyunbin0131/Leehyunbin0131.github.io/edit/main/src/content/posts/hello-world.md`.
- **Inspect KaTeX and Mermaid rendering.** Run read-only `preview_evaluate` to confirm: `.katex` count `>= 4`, `.katex-display` count `>= 2`, every `div.mermaid` has `dataset.processed === "true"`, no `dataset.error`, and its child `<svg>` has non-zero bounding box (`width > 100 && height > 40`).
- **Copy code button.** Snapshot and click the first `복사` button (`button.copy-code`) via `preview_act`. Immediately inspect button text via `preview_evaluate` or snapshot; verify it transitions to `복사됨` and reverts back to `복사` after ~700ms.
- **Desktop side TOC and scroll progress.** At `1440x900`, verify `.toc-side nav` is visible with heading `목차` and links (`코드 블록`, `수식 (KaTeX)`, `다이어그램 (Mermaid)`, `댓글 (Giscus)`). Click `다이어그램 (Mermaid)` in the side TOC (or scroll down via `preview_act({ tabId, action: "scroll", deltaY: 900 })`), verify `#myBar` width becomes `> 0%` and a TOC link gains `aria-current="true"`, then click `맨 위로` and verify `window.scrollY === 0`.
- **Narrow/mobile floating TOC popover.** Resize with `preview_resize({ tabId, mode: "preset", preset: "iphone-12-pro", orientation: "portrait" })`, snapshot, verify `.toc-side` is hidden and `#post-fab button[aria-label="목차"]` is visible. Click `목차`, verify `#toc-popover:popover-open` appears with heading links, and click `수식 (KaTeX)` to confirm the popover closes and the page scrolls to the section.
- **Giscus comment container.** Scroll to `section[aria-label="댓글"]` and run read-only `preview_evaluate` to confirm `.giscus-container[data-mounted="true"]` exists, injects `https://giscus.app/client.js`, and (when online) mounts `iframe.giscus-frame`. Do **not** sign in or submit comments.
- **Proof.** Save copied desktop and mobile screenshots (including visible KaTeX/Mermaid SVG and open mobile TOC popover), `.aria.txt` snapshots, and `.state.json` (KaTeX counts, Mermaid SVG dimensions, progress bar width, Giscus mount state) into `<evidenceDir>/post-reading-and-rendering/`.

## Gotchas

- Mermaid is imported dynamically on `astro:page-load`; snapshotting before `div.mermaid[data-processed="true"] svg` exists captures raw flowchart text instead of the rendered SVG.
- In headless/restricted clipboard contexts, `navigator.clipboard.writeText` may reject if clipboard permissions are denied; check console errors from `preview_snapshot` diagnostics if `복사` does not switch to `복사됨`, and report that exact browser diagnostic rather than faking a pass.
- Seed post `hello-world.md` has no `<img>` elements and is the only post in the repo, so the article image lightbox (`Zoom image`) and adjacent `이전 글` / `다음 글` links have unmet preconditions on the current seed content; report those sub-paths as unmet unless a fixture/post with images or a second post exists.
- Giscus uses `data-loading="lazy"` and talks to external `https://giscus.app`; if running offline or behind a proxy blocking `giscus.app`, verify `.giscus-container[data-mounted="true"]` and injected `<script src="https://giscus.app/client.js">` and record external network reachability separately.
