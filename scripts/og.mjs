// Makes public/og.jpg, the picture people see when the link is shared. Run it after the opening changes.
//   npm run og
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { launch } from "./lib/browser.mjs";
import { options, portFree, root, serve } from "./lib/serve.mjs";

const o = options({ port: "3200" }), port = Number(o.port), server = (await portFree(port)) ? await serve(port) : { url: `http://localhost:${port}`, stop() {} }, browser = await launch(), png = root + "/shots/og.png";
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await page.goto(server.url + "/?shoot");
  await page.waitForFunction(() => window.__world?.settled(), null, { timeout: 40000 });
  await page.addStyleTag({ content: ".ui, .opening-press { display: none !important; } .opening-words a { text-decoration: none !important; }" });
  await page.waitForTimeout(400);
  await page.screenshot({ path: png });
} finally { await browser.close(); server.stop(); }
spawnSync("ffmpeg", ["-v", "error", "-y", "-i", png, "-vf", "scale=1200:-1:flags=lanczos", "-q:v", "3", root + "/public/og.jpg"]);
rmSync(png);
process.exit(0);
