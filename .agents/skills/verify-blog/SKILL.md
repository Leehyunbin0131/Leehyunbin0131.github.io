---
name: verify-blog
description: "Drive and verify Hyunbin's Tech Blog (leehyunbin0131-blog, Astro 7 + AstroPaper Korean static web UI) end to end: build and launch an isolated astro preview instance, inspect health, exercise real user flows (navigation, Pagefind search, post reading with KaTeX/Mermaid/TOC/Giscus, light/dark theme toggle, RSS/sitemap/OG endpoints) in an incognito preview browser, capture durable evidence, and tear down cleanly."
---

# Verify Hyunbin's Tech Blog (`leehyunbin0131-blog`)

Use this skill to prove real user-facing behavior of **Hyunbin's Tech Blog** (`https://leehyunbin0131.github.io/`, Korean locale `lang="ko"`). Read [`features/README.md`](./features/README.md) before driving a feature, then follow the matching feature recipe.

- **Primary surface:** Static Astro web UI built to `dist/` and served via `astro preview` on `127.0.0.1`.
- **Secondary surfaces:** Static machine-readable endpoints and generated assets (`/rss.xml`, `/sitemap-index.xml`, `/sitemap-0.xml`, `/robots.txt`, `/og.png`, `/posts/<slug>/index.png`, `/pagefind/pagefind-entry.json`) and Vitest suites (`pnpm test`, `pnpm test:dist`).
- **Browser harness:** `t3-code` MCP `preview_*` tools (`preview_open`, `preview_navigate`, `preview_snapshot`, `preview_act`, `preview_resize`, `preview_set_appearance`, `preview_wait_for`, `preview_evaluate`, `t3_preview_close`), always using `profileId: "incognito"` and `reuseExistingTab: false` so `localStorage`, `sessionStorage`, and viewport never collide with the user's session.
- **Outside T3 Code:** The helper script's `launch`, `doctor`, `check-http`, and `cleanup` commands work with zero extra dependencies (`node`, `pnpm`, `curl`, `jq`) and expose `http://127.0.0.1:<PORT>` for any external Playwright/CDP browser. No local Chromium binary is installed on this host by default.

## Isolation rules

- **Concurrent preview servers:** Safe. Each `launch` passes `--ignore-lock` to `astro preview` (disabling Astro 7's shared preview lock file and agent-inferred background daemonization), picks an ephemeral loopback port on `127.0.0.1`, stores its own PID and metadata in `/tmp/verify-blog-run-<run-id>/state.json`, and writes proof artifacts to `/tmp/verify-blog-evidence/<run-id>/`.
- **Concurrent builds:** **NOT safe** in the same checkout. `pnpm build` writes to shared `dist/` and `public/pagefind/`. Serialize builds, or pass `--skip-build` on a second run only when `dist/` is already built for the current git revision.
- **Never drive `pnpm dev` (`localhost:4321`):** `astro dev` injects a `DEV mode Warning!` banner on `/search/`, relies on previously copied `public/pagefind/`, and may belong to the user. Always launch an isolated `astro preview` instance through the helper script.

## Launch

Build the site (including `astro check`, `astro build`, `pagefind --site dist`, and `copy-pagefind.mjs`) and start an isolated `astro preview` server on an ephemeral loopback port:

```bash
./.agents/skills/verify-blog/scripts/verify-blog.sh launch --run <run-id>
```

Options:
- `--run <run-id>`: Explicit run identifier (recommended; if omitted, defaults to `<timestamp>-<pid>`).
- `--port <port>`: Bind a specific loopback port instead of an ephemeral free port.
- `--skip-build`: Reuse an existing `dist/` and `dist/pagefind/` without running `pnpm build`. Fails fast if `dist/index.html` or `dist/pagefind/pagefind-entry.json` is missing.

**Ready criteria (enforced before `launch` returns):**
1. The spawned `astro preview` PID is alive.
2. `GET /` returns HTTP `200` and includes `Hyunbin's Tech Blog`.
3. `GET /search/` returns HTTP `200`, contains `id="pagefind-search"`, and does **not** contain `DEV mode Warning!`.
4. `GET /pagefind/pagefind-entry.json` returns HTTP `200` with valid JSON where `.languages.ko.page_count >= 1`.

`launch` prints JSON with `runId`, `pid`, `port`, `baseUrl`, `evidenceDir`, `gitHead`, and `pagefindPages`. Record `runId`, `port`, and `evidenceDir` for the rest of the run. Always pair every `launch` (even failed attempts) with [Cleanup](#cleanup).

## Doctor

Run this read-only check before driving a feature and whenever anything looks off:

```bash
./.agents/skills/verify-blog/scripts/verify-blog.sh doctor --run <run-id>
```

`doctor` exits `0` only when all six checks pass:
- `processOwned`: The recorded PID is alive and its command line is `astro ... preview ... --port <port>`.
- `revisionMatch`: Current `git rev-parse HEAD` matches the revision recorded at `launch` and `dist/index.html` exists.
- `homeOk`: `GET /` returns `200` with the site title.
- `searchOk`: `GET /search/` returns `200` with `#pagefind-search` and no DEV warning.
- `pagefindOk`: `/pagefind/pagefind-entry.json` reports `languages.ko.page_count` equal to the built post page count under `dist/posts/` (excluding `posts/index.html` and pagination `posts/<n>/index.html`).
- `evidenceDirWritable`: `/tmp/verify-blog-evidence/<run-id>/` exists and is writable.

Also check browser readiness via `t3-code` MCP `tool_call`:
- Call `preview_status({})` and confirm `available: true` and the `incognito` profile is listed.
- Note: `preview_status` can report `available: true` even if host OS shared libraries required by Chromium (`libatk-1.0.so.0`, `libatk-bridge-2.0.so.0`, `libXdamage.so.1`, `libasound.so.2`, `libatspi.so.0`) are missing. If `preview_open` fails with that missing-libraries error, stop and ask the user to run the reported `sudo ... t3 browser setup` command on the host rather than bypassing it.

## Drive

### 1. Open an isolated browser tab

Discover `preview_*` tools via `t3-code` MCP `tool_search` if not loaded, then open a dedicated incognito tab against the `port` returned by `launch`:

```json
{
  "name": "preview_open",
  "arguments": {
    "target": { "kind": "environment-port", "port": 41234, "path": "/" },
    "profileId": "incognito",
    "open": false,
    "reuseExistingTab": false
  }
}
```

Save the returned `tabId` and pass it to every subsequent `preview_*` call.

### 2. Inspect, act, and wait using stable repo handles

Prefer accessible roles and names from `preview_snapshot` (`locator: "aria-ref=<ref>"`) over CSS selectors or coordinates. Refresh `preview_snapshot` after every navigation or DOM-replacing interaction because `aria-ref` handles invalidate on swap/navigation.

Real accessible names and stable handles in this codebase:
- **Header navigation (`src/components/Header.astro`, `src/i18n/lang/ko.ts`):**
  - Brand link: `Hyunbin's Tech Blog`
  - Links: `글` (`/posts/`), `태그` (`/tags/`), `소개` (`/about/`), `아카이브` (`/archives/`), `검색` (`/search/`)
  - Theme toggle button: `#theme-btn`, accessible name `테마 전환`, state via `aria-pressed="true"|"false"` and `<html data-theme="light"|"dark">`
  - Mobile menu button (`< 640px`): `#menu-btn`, accessible name `메뉴 열기` / `메뉴 닫기`, `aria-expanded`
  - Skip link: `#skip-to-content`, accessible name `본문으로 건너뛰기`
- **Search (`src/pages/search.astro`):**
  - Container: `#pagefind-search[data-locale="ko"]`
  - Search input: `.pagefind-ui__search-input` (placeholder `검색어를 입력하세요...`, label `블로그 검색`)
  - Clear button: `.pagefind-ui__search-clear` (text `지우기`)
  - Result links: `.pagefind-ui__result-link` / `.pagefind-ui__result-title a`
  - Empty message: `"<term>"에 대한 검색 결과가 없습니다.`
- **Post page (`src/pages/posts/[...slug]/index.astro`, seed post `/posts/hello-world/`):**
  - Back button: `#back-button` (text `뒤로 가기`, `href` synced from `sessionStorage.backUrl`)
  - Code copy buttons: `button.copy-code` (text `복사` -> `복사됨`)
  - KaTeX math: `.katex` (inline), `.katex-display` (block)
  - Mermaid diagram: `div.mermaid[data-processed="true"] > svg` (no `data-error`)
  - Desktop side TOC (`width >= 1280px` / `80rem`): `.toc-side nav[data-toc-nav]`, heading `목차`, button `맨 위로`
  - Narrow/mobile floating TOC (`width < 1280px`): `#post-fab button[aria-label="목차"]` opening `#toc-popover:popover-open`
  - Giscus comments: `section[aria-label="댓글"] .giscus-container[data-mounted="true"]` and `iframe.giscus-frame`

Common driving calls:
- **Screenshot then ARIA snapshot:** Call `preview_snapshot({ tabId, save: true })` **first** to write a PNG (`screenshotPath`), then call `preview_snapshot({ tabId })` **second** to read `accessibilityTree`, `visibleText`, diagnostics, and live `aria-ref=<ref>` handles. Calling `save: true` returns only `{ url, screenshotPath }` and replaces prior `aria-ref` handles.
- **Click / type / press / scroll:** `preview_act({ tabId, action: "click", locator: "aria-ref=<ref>" })`, `preview_act({ tabId, action: "type", locator: "aria-ref=<ref>", text: "피보나치", clear: true })`, `preview_act({ tabId, action: "scroll", deltaY: 800 })`.
- **Viewport switch:** `preview_resize({ tabId, mode: "freeform", width: 1440, height: 900 })` (desktop side TOC) or `preview_resize({ tabId, mode: "preset", preset: "iphone-12-pro", orientation: "portrait" })` (mobile menu & floating TOC popover).
- **OS color scheme:** `preview_set_appearance({ tabId, colorScheme: "dark" | "light" | "system" })`.
- **Wait for async hydration (Pagefind / Mermaid) or URL transitions:** `preview_wait_for({ tabId, selector: ".pagefind-ui__search-input" })`, `preview_wait_for({ tabId, selector: 'div.mermaid[data-processed="true"] svg' })`, or `preview_wait_for({ tabId, urlIncludes: "/posts/hello-world/", selector: "#back-button" })`.
- **Read-only DOM/storage verification:** `preview_evaluate({ tabId, expression: "..." })` to inspect `document.documentElement.dataset.theme`, `localStorage.getItem("theme")`, `sessionStorage.getItem("backUrl")`, `<meta name="theme-color">`, Mermaid SVG bounding box, or KaTeX node count. Never use `preview_evaluate` to bypass user actions.

### 3. Drive HTTP, feed, OG, and dist contracts

```bash
./.agents/skills/verify-blog/scripts/verify-blog.sh check-http --run <run-id>
pnpm test:dist
```

## Evidence

All durable proof artifacts MUST be saved under the persistent evidence directory (created outside the scratch run dir):

```bash
EVIDENCE_DIR="$(./.agents/skills/verify-blog/scripts/verify-blog.sh evidence-dir --run <run-id> --feature <feature-slug>)"
```

Path format: `/tmp/verify-blog-evidence/<run-id>/<feature-slug>/`.

**Proof standards:**
1. **Exercise the real user path:** Click real links/buttons and type into real inputs; never trigger state by calling internal setters or mutating `localStorage` directly unless testing cold-start hydration.
2. **Capture action and resulting state:** Save both the action/before evidence and the post-action resulting state (not just a final screenshot). Copy every `screenshotPath` returned by `preview_snapshot(save: true)` into `$EVIDENCE_DIR` (do not leave screenshots only in transient tool output paths), and save the corresponding `accessibilityTree` as `<step>.aria.txt` plus any `preview_evaluate` state proof as `<step>.state.json`.
3. **Verify side effects alongside visuals:** Check URL query (`?q=`), `localStorage.theme`, `sessionStorage.backUrl`, `aria-pressed`, `aria-current`, rendered Mermaid `<svg>` dimensions, KaTeX DOM nodes, and PNG magic bytes for OG images.
4. **Respect external production boundaries:** Giscus (`https://giscus.app/client.js`) connects to live GitHub Discussions (`Leehyunbin0131/Leehyunbin0131.github.io`). Verify that `.giscus-container[data-mounted="true"]` injects the script, mounts `iframe.giscus-frame` (when online), and syncs theme via `postMessage` — **never** authenticate or submit live comments to GitHub Discussions during verification. Similarly, never click external `Edit page` or social share links to publish external mutations; assert their `href` attributes instead.
5. **Do not weaken unmet preconditions:** If seed content lacks a required precondition (for example, pagination requires `> 6` posts, adjacent prev/next post links require `>= 2` posts, and lightbox zoom requires an `<img>` inside `#article`), report the journey as blocked/unmet with the exact reason rather than faking a pass.

## Cleanup

Always close the browser tab you opened and stop the `astro preview` process started by your run — even after a failed attempt:

1. Close the preview tab via `t3-code` MCP `tool_call`:
   ```json
   { "name": "t3_preview_close", "arguments": { "tabId": "<tabId>" } }
   ```
2. Terminate the run's exact PID and remove `/tmp/verify-blog-run-<run-id>/`:
   ```bash
   ./.agents/skills/verify-blog/scripts/verify-blog.sh cleanup --run <run-id>
   ```

**Cleanup guarantees:**
- Never kills by process name (`pkill`/`killall` are never used). It verifies `ps -p <pid> -o args=` still matches `astro ... preview ... --port <port>` before sending `SIGTERM` (then `SIGKILL` fallback).
- Deletes only `/tmp/verify-blog-run-<run-id>/`.
- **Never deletes `/tmp/verify-blog-evidence/<run-id>/`** and reports `evidencePreserved: true` along with `evidenceFileCount` so you can confirm proof survived teardown.

## Helpers

| Command | Purpose |
| --- | --- |
| `./.agents/skills/verify-blog/scripts/verify-blog.sh launch [--run <id>] [--port <port>] [--skip-build]` | Build (`pnpm build` unless `--skip-build`), launch isolated `astro preview`, wait until `/`, `/search/`, and Pagefind index are usable, print state JSON. |
| `./.agents/skills/verify-blog/scripts/verify-blog.sh doctor [--run <id>]` | Read-only health check: PID ownership, git revision match, `/`, `/search/`, Pagefind post count, evidence dir writability. |
| `./.agents/skills/verify-blog/scripts/verify-blog.sh check-http [--run <id>] [--feature <name>]` | Verify HTTP status/content-type/content across pages, `/rss.xml`, sitemaps, `/robots.txt`, `/og.png`, post OG PNG, Pagefind JSON, and `/404`; writes `<evidence>/<feature>/http-checks.json`. |
| `./.agents/skills/verify-blog/scripts/verify-blog.sh evidence-dir [--run <id>] [--feature <name>]` | Ensure and print `/tmp/verify-blog-evidence/<run-id>[/<feature>]`. |
| `./.agents/skills/verify-blog/scripts/verify-blog.sh cleanup [--run <id>]` | Stop only the PID started by `<run-id>`, remove `/tmp/verify-blog-run-<run-id>/`, confirm evidence dir is preserved. |

## Feature map

See [`features/README.md`](./features/README.md) for the index of mapped user-facing features and individual driving recipes.
