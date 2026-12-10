import config from "@/config";
import type { UIStrings } from "./types";

export { tplStr } from "./format";

const modules = import.meta.glob<{ default: UIStrings }>("./lang/*.ts", {
  eager: true,
});

const translations: Record<string, UIStrings> = {};
for (const [path, mod] of Object.entries(modules)) {
  const locale = path.slice("./lang/".length, -".ts".length);
  translations[locale] = mod.default;
}

/**
 * Returns UI strings for the given locale (the site language by default),
 * falling back to English for a locale without a file in ./lang.
 */
export function useTranslations(locale: string = config.site.lang): UIStrings {
  return translations[locale] ?? translations["en"];
}
