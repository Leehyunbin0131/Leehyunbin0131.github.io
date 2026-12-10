/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// Unit tests run through Astro's Vite config so `@/` aliases, `astro:env/client`,
// `astro:i18n` and `import.meta.glob` resolve exactly as they do in the site.
// The "dist" project (test/site/) reads the built `dist/` folder. Its folder is
// not named test/dist/ because .gitignore ignores every `dist/` directory.
export default getViteConfig({
  test: {
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["test/unit/**/*.test.ts"] },
      },
      {
        extends: true,
        test: { name: "dist", include: ["test/site/**/*.test.ts"] },
      },
    ],
  },
});
