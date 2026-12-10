import satori from "satori";
import sharp from "sharp";
import { loadOgFonts, OG_FONT_FAMILY } from "@/utils/loadOgFonts";

/**
 * Renders a 1200×630 OG image as a PNG response. `content` is the satori node
 * list placed inside the shared double-bordered card frame.
 */
export async function renderOgPng(
  content: unknown[],
  baseUrl: URL
): Promise<Response> {
  const fonts = await loadOgFonts(baseUrl);

  const svg = await satori(
    {
      key: null,
      type: "div",
      props: {
        style: {
          background: "#faf8f5",
          color: "#29231e",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: OG_FONT_FAMILY,
        },
        children: [
          {
            type: "div",
            props: {
              style: {
                position: "absolute",
                top: "-1px",
                right: "-1px",
                boxSizing: "border-box",
                border: "4px solid #29231e",
                background: "#f2ede6",
                opacity: "0.9",
                borderRadius: "4px",
                display: "flex",
                justifyContent: "center",
                margin: "2.5rem",
                width: "88%",
                height: "80%",
              },
            },
          },
          {
            type: "div",
            props: {
              style: {
                position: "relative",
                boxSizing: "border-box",
                border: "4px solid #29231e",
                background: "#faf8f5",
                borderRadius: "4px",
                display: "flex",
                justifyContent: "center",
                margin: "2rem",
                width: "88%",
                height: "80%",
              },
              children: {
                type: "div",
                props: {
                  style: {
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    margin: "20px",
                    width: "90%",
                    height: "90%",
                  },
                  children: content,
                },
              },
            },
          },
        ],
      },
    },
    {
      width: 1200,
      height: 630,
      embedFont: true,
      fonts,
    }
  );

  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();

  return new Response(new Uint8Array(pngBuffer), {
    headers: { "Content-Type": "image/png" },
  });
}
