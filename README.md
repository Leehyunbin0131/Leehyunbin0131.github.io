# 무엇을, 왜

[https://leehyunbin0131.github.io/](https://leehyunbin0131.github.io/)

> “No-one knows exactly what they want.”

도메인 지식으로 에이전트를 설계하고 통제하는 개발 기록 — Hyunbin Lee의 기술 블로그, built on the [AstroPaper](https://github.com/satnaing/astro-paper) theme.

## Features

- Math with KaTeX (`$inline$` and `$$block$$`)
- Mermaid diagrams in ` ```mermaid ` code blocks (rendered client-side)
- Giscus comments backed by GitHub Discussions
- Automatic deployment to GitHub Pages on push to `main`

## Development

Requires Node.js `>=22.23.4` and `pnpm` (`11.3.0`).

```bash
pnpm install
pnpm dev        # http://localhost:4321
pnpm test       # unit & markdown pipeline tests (Vitest)
pnpm build      # astro check + astro build + pagefind
pnpm test:dist  # built site contract tests against dist/
```

Posts live in `src/content/posts/`, site settings in `astro-paper.config.ts`.

## License

Theme: MIT © Sat Naing (see `LICENSE`).
