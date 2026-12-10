import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { postPages, readBytes } from "../support/dist";

/** A zero-length IEND chunk with its CRC: every complete PNG ends with it. */
const IEND = Buffer.from("0000000049454e44ae426082", "hex");

const images = [
  "og.png",
  ...postPages.map(p => p.replace(/index\.html$/, "index.png")),
];

describe("OG images", () => {
  it.each(images)("%s is a complete, decodable 1200x630 PNG", async file => {
    // failOn "error" makes libvips reject truncated or corrupt IDAT/IEND data
    // instead of silently returning partial pixels.
    const bytes = readBytes(file);
    expect(bytes.subarray(-IEND.length).equals(IEND), "ends with IEND").toBe(
      true
    );
    const image = sharp(bytes, { failOn: "error" });
    const { format, width, height } = await image.metadata();
    expect({ format, width, height }).toEqual({
      format: "png",
      width: 1200,
      height: 630,
    });

    const { data, info } = await image
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect({ width: info.width, height: info.height }).toEqual({
      width: 1200,
      height: 630,
    });
    expect(data.length).toBe(1200 * 630 * info.channels);
  });
});
