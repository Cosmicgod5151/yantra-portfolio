// Makes the still picture of every station: shown before the 3D arrives, and instead of it without WebGL.
//   npm run posters              all of them (needs a build, or a server on --port)
//   npm run posters -- aircraft  only some
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, statSync } from "node:fs";
import { launch } from "./lib/browser.mjs";
import { options, portFree, root, serve } from "./lib/serve.mjs";

const o = options({ port: "3200" }), port = Number(o.port), out = root + "/public/posters", tmp = root + "/shots/posters";
mkdirSync(out, { recursive: true });
mkdirSync(tmp, { recursive: true });
const server = (await portFree(port)) ? await serve(port) : { url: `http://localhost:${port}`, stop() {} }, browser = await launch();
try {
  await Promise.all([["wide", 1600, 1000], ["tall", 780, 1688]].map(async ([name, width, height]) => {
    const scale = name === "tall" ? 2 : 1;
    const page = await browser.newPage({ viewport: { width: width / scale, height: height / scale }, deviceScaleFactor: scale });
    await page.goto(server.url + "/?shoot&quality=high", { waitUntil: "load" });
    await page.waitForFunction(() => window.__world?.settled(), null, { timeout: 45000 });
    await page.addStyleTag({ content: "main, .ui { visibility: hidden !important; } .poster { display: none; }" });
    for (const s of await page.evaluate(() => window.__world.stops.map((x) => ({ slug: x.slug, p: x.start + (x.end - x.start) * (x.posterAt ?? 0.5) })))) {
      if (o._.length && !o._.includes(s.slug)) continue;
      await page.evaluate((p) => window.__world.seek(p), s.p);
      await page.waitForFunction(() => window.__world.settled(), null, { timeout: 20000 });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
      const png = `${tmp}/${s.slug}-${name}.png`, webp = `${out}/${s.slug}-${name}.webp`;
      await page.screenshot({ path: png });
      const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", png, "-c:v", "libwebp", "-quality", "82", "-compression_level", "6", webp], { encoding: "utf8" });
      if (r.status !== 0) throw new Error(r.stderr);
      console.log(`${webp.slice(root.length + 1)} ${Math.round(statSync(webp).size / 1024)} KB`);
    }
  }));
} finally { await browser.close(); server.stop(); rmSync(tmp, { recursive: true, force: true }); }
