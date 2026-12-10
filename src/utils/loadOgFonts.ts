import { fontData, experimental_getFontFileURL } from "astro:assets";
import { getFontPathByWeight } from "./getFontPathByWeight";

export const OG_FONT_FAMILY = "Pretendard";

type OgFont = {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: "normal";
};

/**
 * Loads the build-time Pretendard TTFs (Hangul-capable) for satori.
 * `--font-pretendard-og` is registered in astro.config.ts but never rendered
 * into HTML, so it only ships as OG image glyphs.
 */
export async function loadOgFonts(baseUrl: URL): Promise<OgFont[]> {
  const fonts = fontData["--font-pretendard-og"];
  if (!fonts || fonts.length === 0) {
    throw new Error(
      'OG fonts: no font data for "--font-pretendard-og". Check the fonts entry in astro.config.ts.'
    );
  }

  const weights = [400, 700] as const;

  return Promise.all(
    weights.map(async weight => {
      const path = getFontPathByWeight(fonts, weight);
      if (path === undefined) {
        const available = fonts.map(f => `${f.weight}/${f.style}`).join(", ");
        throw new Error(
          `OG fonts: Pretendard weight ${weight} not found (available: ${available}).`
        );
      }
      const res = await fetch(experimental_getFontFileURL(path, baseUrl));
      if (!res.ok) {
        throw new Error(
          `OG fonts: failed to fetch Pretendard ${weight} (${res.status}).`
        );
      }
      return {
        name: OG_FONT_FAMILY,
        data: await res.arrayBuffer(),
        weight,
        style: "normal" as const,
      };
    })
  );
}
