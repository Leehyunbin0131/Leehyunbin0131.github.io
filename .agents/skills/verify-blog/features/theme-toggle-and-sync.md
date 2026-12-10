# Theme toggle and sync

Theme toggle and sync lets a reader switch between light and dark themes, preserves the chosen theme across reloads and Astro View Transitions, follows OS `prefers-color-scheme` changes when no explicit override is set, updates `<meta name="theme-color">`, and re-renders Mermaid diagrams and Giscus comments to match the active theme.

## Sub-features

- `theme-manual-toggle` switches between `light` and `dark` when clicking `테마 전환` (`#theme-btn`).
- `theme-persist-reload` preserves `localStorage.theme` and `data-theme` across full page reloads without FOUC.
- `theme-persist-navigation` preserves the selected theme and `meta[name="theme-color"]` across View Transitions.
- `theme-os-sync` follows OS color-scheme changes (`prefers-color-scheme`) in real time.
- `theme-mermaid-redraw` redraws rendered Mermaid `<svg>` diagrams with the new theme's palette when `data-theme` changes.

## How to get to it (user POV)

- Click the `테마 전환` button (moon/sun icon) in the top-right header on any page.
- Change the OS/browser color scheme preference (`prefers-color-scheme: dark` or `light`).

## Driving it with preview_* and verify-blog.sh

Preconditions:

- `verify-blog.sh doctor --run <run-id>` reports `healthy: true`.
- An incognito tab is open at `/posts/hello-world/` with desktop viewport (`1440x900`) and `preview_set_appearance({ tabId, colorScheme: "light" })` so initial state is clean `light`.

- **Verify initial light state.** Wait for `div.mermaid[data-processed="true"] svg`, snapshot (`save: true`), and read initial state with `preview_evaluate`: `document.documentElement.dataset.theme === "light"`, `document.documentElement.classList.contains("dark") === false`, `#theme-btn` has `aria-pressed === "false"`, `localStorage.getItem("theme") === null`, and record `meta[name="theme-color"]` content + Mermaid `<svg>` `id` (`mermaid-diagram-1`).
- **Toggle to dark theme.** Click button `테마 전환` via `preview_act({ tabId, action: "click", locator: "aria-ref=<theme-btn-ref>" })`. Wait briefly for Mermaid to redraw (`mermaid-diagram-2` or updated `id`), snapshot (`save: true`), and read state with `preview_evaluate`: `dataset.theme === "dark"`, `.dark` class present, `aria-pressed === "true"`, `localStorage.getItem("theme") === "dark"`, `meta[name="theme-color"]` changed to the dark background color, and Mermaid `<svg>` re-rendered with a new `id` and dark styling.
- **Persist across View Transitions.** Click header link `글` (`/posts/`), snapshot, and verify `dataset.theme === "dark"` and `#theme-btn` keeps `aria-pressed === "true"`.
- **Persist across full reload.** Reload via `preview_navigate({ tabId, target: { kind: "environment-port", port: <PORT>, path: "/posts/hello-world/" } })`, wait for Mermaid SVG, and verify `dataset.theme === "dark"`, `localStorage.getItem("theme") === "dark"`, and `aria-pressed === "true"`.
- **OS color-scheme sync.** Call `preview_set_appearance({ tabId, colorScheme: "light" })`, then `preview_set_appearance({ tabId, colorScheme: "dark" })`, checking `dataset.theme` and `localStorage.getItem("theme")` after each change (`src/scripts/theme.ts` listens to `matchMedia("(prefers-color-scheme: dark)").addEventListener("change", ...)` and persists the new OS value). Restore `preview_set_appearance({ tabId, colorScheme: "system" })` at the end.
- **Proof.** Save copied `light-before.png`, `dark-after.png`, matching `.aria.txt` snapshots, and `theme-transitions.state.json` (showing before/after `data-theme`, `localStorage.theme`, `aria-pressed`, `meta[name="theme-color"]`, and Mermaid SVG `id` before/after) into `<evidenceDir>/theme-toggle-and-sync/`.

## Gotchas

- Never use the user's `default` browser profile; previously stored `localStorage.theme` will skew cold-start checks. Always open the tab with `profileId: "incognito"`.
- `MermaidRenderer.astro` serializes redraws on a queue (`renderQueue`) via `MutationObserver` on `data-theme`; verify that the `<svg>` `id` increments (`mermaid-diagram-1` -> `mermaid-diagram-2`) rather than asserting synchronously in the same tick as the click.
- If `Giscus` iframe is mounted from `https://giscus.app`, toggling theme posts `{ giscus: { setConfig: { theme } } }` cross-origin; because cross-origin iframe DOM cannot be inspected directly, confirm no console error occurs and verify the post page's `data-theme` transition.
