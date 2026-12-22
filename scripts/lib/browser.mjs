// Launches the installed Edge with the real graphics card, even when the screen is off.
import { chromium } from "playwright-core";

export async function launch(extra = []) {
  return chromium.launch({
    channel: "msedge",
    headless: true,
    args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", ...extra],
  });
}

export const SIZES = {
  phone: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  laptop: { width: 1440, height: 900 },
  wide: { width: 2560, height: 1440 },
};

/** "1440x900" or a name from SIZES */
export function size(text) {
  if (SIZES[text]) return SIZES[text];
  const [width, height] = text.split("x").map(Number);
  if (!width || !height) throw new Error(`Unknown size "${text}". Use 1440x900 or one of ${Object.keys(SIZES).join(", ")}`);
  return { width, height };
}
