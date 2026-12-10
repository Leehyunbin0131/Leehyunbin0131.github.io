# Search

Search lets a reader query blog posts in Korean or English via the static Pagefind index, synchronize the query with the `?q=` URL parameter, distinguish zero matches from a broken index, clear the query, and return from an opened result back to the preserved search results.

## Sub-features

- `search-open` opens `/search/` from the header `검색` link and hydrates Pagefind without a dev warning.
- `search-match` returns matching posts for title and body terms and updates `?q=` in the URL.
- `search-empty` shows the localized zero-results message for an unmatched term.
- `search-clear` resets the input via `지우기` and removes `?q=` from the URL.
- `search-url-hydrate` runs the query automatically when landing directly on `/search/?q=<term>`.
- `search-open-and-back` opens a matched post and returns to `/search/?q=<term>` via `뒤로 가기`.

## How to get to it (user POV)

- Click the `검색` icon link in the site header on any page.
- Navigate directly to `/search/` or a shared query URL such as `/search/?q=피보나치`.

## Driving it with preview_* and verify-blog.sh

Preconditions:

- `verify-blog.sh doctor --run <run-id>` reports `healthy: true` (confirming `/pagefind/pagefind-entry.json` has `languages.ko.page_count >= 1` and `/search/` has no `DEV mode Warning!`).
- An incognito tab is open at `/` with desktop viewport (`1440x900`).
- Seed post `hello-world.md` is indexed (contains title `안녕하세요, 블로그를 시작합니다` and body terms `피보나치`, `KaTeX`, `Mermaid`).

- **Open search from header.** Snapshot `/` and click link `검색` via `preview_act({ tabId, action: "click", locator: "aria-ref=<ref>" })`. Wait for Pagefind hydration with `preview_wait_for({ tabId, selector: ".pagefind-ui__search-input" })`. Snapshot and verify heading `검색`, search input with placeholder `검색어를 입력하세요...`, and zero `DEV mode Warning!` text.
- **Query match and URL sync.** Type `피보나치` into the search input using `preview_act({ tabId, action: "type", locator: "aria-ref=<input-ref>", text: "피보나치", clear: true })`. Wait with `preview_wait_for({ tabId, selector: ".pagefind-ui__result-link" })`. Snapshot and verify result link `안녕하세요, 블로그를 시작합니다` appears, `window.location.search` equals `?q=%ED%94%BC%EB%B3%B4%EB%82%98%EC%B9%98` (decoded `?q=피보나치`), and `sessionStorage.getItem("backUrl")` begins with `/search/?q=`.
- **Open result and return via Back button.** Click result link `안녕하세요, 블로그를 시작합니다`. Wait for `/posts/hello-world/` to load, snapshot, and verify `#back-button` (`뒤로 가기`) has `href` pointing to `/search/?q=...`. Click `뒤로 가기`, wait for `.pagefind-ui__result-link`, and verify `/search/?q=...` restores the search query and result.
- **Zero-results empty state.** Type `존재하지않는검색어xyz` into the search input with `clear: true`. Wait with `preview_wait_for({ tabId, text: "검색 결과가 없습니다." })`. Snapshot and verify `"존재하지않는검색어xyz"에 대한 검색 결과가 없습니다.` is displayed and zero `.pagefind-ui__result-link` items exist.
- **Clear query.** Click the `지우기` button (`.pagefind-ui__search-clear`). Snapshot and verify the search input is empty and `window.location.search` is `""` (no `?q=` parameter left on `/search/`).
- **Direct URL hydration.** Navigate with `preview_navigate({ tabId, target: { kind: "environment-port", port: <PORT>, path: "/search/?q=KaTeX" } })`. Wait for `.pagefind-ui__result-link` and verify the input pre-fills with `KaTeX` and lists `안녕하세요, 블로그를 시작합니다`.
- **Proof.** Save copied screenshots (`before-search.png`, `matched-results.png`, `empty-state.png`, `after-back-return.png`), matching `.aria.txt` snapshots, and a `.state.json` containing URL + `sessionStorage.backUrl` into `<evidenceDir>/search/`.

## Gotchas

- Pagefind initializes inside `requestIdleCallback` (lazy async import), so immediately typing after navigation fails unless you wait for `.pagefind-ui__search-input`.
- `#pagefind-search` uses `transition:persist`; when navigating away and back through View Transitions, do not assume the form was torn down—check input value and URL query directly.
- Running against `pnpm dev` shows a `DEV mode Warning!` banner and may serve a stale `public/pagefind/` index; always test against `verify-blog.sh launch` (`astro preview`).
- Searching with `clear: true` in `preview_act` fires input events, but Pagefind debounces result updates; always wait with `preview_wait_for` for `.pagefind-ui__result-link` or `검색 결과가 없습니다.` instead of a fixed sleep.
