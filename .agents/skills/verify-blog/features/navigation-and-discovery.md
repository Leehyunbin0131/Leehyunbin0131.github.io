# Navigation and discovery

Navigation and discovery lets a reader browse Hyunbin's Tech Blog across the home page, all posts list, tag index and tag filter pages, chronological archives, the about page, mobile drawer menu, skip-to-content link, and 404 recovery page.

## Sub-features

- `nav-desktop` navigates via the top bar (`글`, `태그`, `소개`, `아카이브`, `Hyunbin's Tech Blog`) with active-page indication.
- `nav-mobile-drawer` opens and closes the responsive mobile menu (`메뉴 열기` / `메뉴 닫기`) on narrow viewports.
- `nav-skip-link` moves focus directly to `#main-content` when activating `본문으로 건너뛰기`.
- `nav-tags` filters posts by clicking a tag from `/tags/` (for example, `astro`).
- `nav-archives` groups published posts by year and Korean month on `/archives/`.
- `nav-404` renders the 404 screen for unknown routes and returns home via `홈으로 돌아가기`.

## How to get to it (user POV)

- Land on `/` and follow header links (`글`, `태그`, `소개`, `아카이브`) or the home CTA `모든 글 보기`.
- On viewports narrower than `640px`, tap the `메뉴 열기` button to reveal navigation links, then tap `메뉴 닫기` to collapse.
- Press `Tab` from the top of any page to reveal and activate `본문으로 건너뛰기`.
- Open `/tags/` and choose a tag link (`#astro` / `#blog`), or click a tag pill inside a post header.
- Open `/archives/` from the header icon/link to browse posts grouped by year and month.
- Visit an unknown path (such as `/missing-page-check/`) and choose `홈으로 돌아가기`.

## Driving it with preview_* and verify-blog.sh

Preconditions:

- `verify-blog.sh doctor --run <run-id>` reports `healthy: true`.
- An incognito tab is open at `/` with desktop viewport (`1440x900`).
- At least one featured post (`안녕하세요, 블로그를 시작합니다`, tags `blog`, `astro`) exists in `src/content/posts/`.

- **Home baseline.** Call `preview_resize({ tabId, mode: "freeform", width: 1440, height: 900 })` and `preview_snapshot({ tabId, save: true })`. Heading `Hyunbin's Tech Blog`, section `추천 글`, post link `안녕하세요, 블로그를 시작합니다`, and `모든 글 보기` are present.
- **Desktop header navigation.** Click `글`, then `태그`, then `소개`, then `아카이브` via `preview_act({ tabId, action: "click", locator: "aria-ref=<ref>" })`, refreshing `preview_snapshot` after each transition. Each destination URL (`/posts/`, `/tags/`, `/about/`, `/archives/`) renders its matching Korean `h1` (`글`, `태그`, `소개`, `아카이브`) and sets `aria-current="page"` on the active nav link.
- **Tag filtering.** From `/tags/`, click the `astro` tag link via `preview_act`. URL changes to `/tags/astro/`, heading reads `태그: astro`, and `안녕하세요, 블로그를 시작합니다` appears in the filtered list.
- **Archives grouping.** Navigate to `/archives/` via header link `아카이브`. Year `2026`, Korean month heading (`12월`), and `안녕하세요, 블로그를 시작합니다` appear.
- **Mobile drawer menu.** Resize with `preview_resize({ tabId, mode: "preset", preset: "iphone-12-pro", orientation: "portrait" })`, snapshot, and click button `메뉴 열기`. Button label changes to `메뉴 닫기`, `aria-expanded` becomes `"true"`, and nav links become visible; click `메뉴 닫기` to confirm `aria-expanded` returns to `"false"`.
- **Skip-to-content accessibility.** On `/` at desktop width, focus `#skip-to-content` and press `Enter` (or click its `aria-ref` after focusing). Read-only `preview_evaluate` confirms `document.activeElement?.id === "main-content"`.
- **404 recovery.** Navigate with `preview_navigate({ tabId, target: { kind: "environment-port", port: <PORT>, path: "/does-not-exist-verify/" } })`, snapshot, confirm `404` and `요청하신 페이지를 찾을 수 없습니다.`, then click `홈으로 돌아가기` and confirm URL returns to `/`.
- **Proof.** Copy desktop home/tag screenshots and mobile open-drawer screenshot from `preview_snapshot(save: true)` into `<evidenceDir>/navigation-and-discovery/`, alongside corresponding `.aria.txt` snapshots.

## Gotchas

- `ClientRouter` (Astro View Transitions) swaps the DOM on link clicks, so every `aria-ref` from before the click becomes invalid—always take a fresh `preview_snapshot` before acting again.
- With only one seed post (`hello-world.md`), the home page's `최근 글` section is omitted because `hello-world.md` has `featured: true`; pagination (`이전`/`다음`) only appears once published posts exceed `posts.perPage` (`6`). Report pagination as unmet when `<= 6` posts exist rather than forcing a pass.
- Clicking `아카이브` on desktop displays an icon-only link with accessible name `아카이브` (`sm:sr-only`), while mobile displays the visible label text inside the drawer.
