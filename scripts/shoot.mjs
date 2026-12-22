// Takes repeatable pictures of the night and joins them into one contact sheet.
//
//   npm run shoot -- --at 0,0.05,0.1 --size laptop,phone --name look
//   npm run shoot -- --at opening:0.5,indence:0.2 --size 1440x900 --name join --port 3210
//
// --at      progress values (0 to 1), or station:u. Add @time to force a time of night: 0@0.5 is the start at midnight
// --size    phone, tablet, laptop, wide, or 1440x900. Several, separated by commas
// --name    the sheet's name. Single pictures go to shots/<name>/, the sheet to docs/morning/<name>.jpg
// --out     another folder for the sheet
// --query   extra page settings, such as "quality=low" or "3d=off"
// --port    3200 unless you say otherwise. Uses a running server there, or starts the built site
// --words   off hides the words and controls
// --dpr     sharpness, 1 unless you say otherwise
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { launch, size } from "./lib/browser.mjs";
import { options, portFree, root, serve } from "./lib/serve.mjs";

const o = options({ at: "0,0.25,0.5,0.75,1", size: "laptop,phone", name: "night", port: "3200", out: root + "/docs/morning", query: "", words: "on", dpr: "1", path: "/" });
const port = Number(o.port), dir = `${root}/shots/${o.name}`;
mkdirSync(dir, { recursive: true });
mkdirSync(o.out, { recursive: true });
const server = (await portFree(port)) ? await serve(port) : { url: `http://localhost:${port}`, stop() {} };
const browser = await launch();
const problems = [];
try {
  const spots = String(o.at).split(","), sizes = String(o.size).split(",");
  const rows = await Promise.all(sizes.map(async (name) => {
    const viewport = size(name), page = await browser.newPage({ viewport, deviceScaleFactor: Number(o.dpr) });
    page.on("console", (m) => { if (m.type() === "error") problems.push(`${name}: ${m.text()}`); });
    page.on("pageerror", (e) => problems.push(`${name}: ${e.message}`));
    await page.goto(`${server.url}${o.path}?shoot&${o.query}`, { waitUntil: "load" });
    await page.waitForFunction(() => window.__world?.ready || document.documentElement.dataset.world === "off", null, { timeout: 45000 });
    await page.evaluate(() => document.fonts.ready);
    if (o.words === "off") await page.addStyleTag({ content: "main, .ui { visibility: hidden !important; }" });
    const shots = [];
    for (const spot of spots) {
      const p = await page.evaluate((s) => {
        const [spot, time] = s.split("@");
        window.__world.world.time = time === undefined ? null : Number(time);
        const [slug, u] = spot.split(":"), stop = window.__world.stops.find((x) => x.slug === slug);
        const to = stop ? stop.start + (stop.end - stop.start) * Number(u ?? 0) : Number(spot);
        window.__world.seek(to);
        return to;
      }, spot);
      // New stations and grains may still be loading: wait until the picture stops changing.
      await page.waitForFunction(() => window.__world.settled?.() ?? true, null, { timeout: 20000 }).catch(() => problems.push(`${name} ${spot}: never settled`));
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
      const file = `${dir}/${name}-${spot.replace(/[^\w.]+/g, "_")}.png`;
      await page.screenshot({ path: file });
      shots.push({ file, label: `${spot}${spot.includes(":") ? "" : ""} (${p.toFixed(3)})` });
    }
    await page.close();
    return { name, viewport, shots };
  }));

  // One sheet, small enough to look at over breakfast.
  const page = await browser.newPage({ viewport: { width: 1600, height: 400 } });
  const { readFileSync } = await import("node:fs");
  const html = rows.map(({ viewport, shots }) => {
    const per = viewport.width > viewport.height ? Math.min(3, shots.length) : Math.min(6, shots.length), w = Math.floor((1600 - 12 * (per + 1)) / per);
    return `<div style="display:flex;flex-wrap:wrap;gap:12px;padding:12px">${shots.map((s) => `<figure style="margin:0;width:${w}px"><img style="width:100%;display:block" src="data:image/png;base64,${readFileSync(s.file).toString("base64")}"><figcaption>${s.label}</figcaption></figure>`).join("")}</div>`;
  }).join("");
  await page.setContent(`<body style="margin:0;background:#fff;font:14px system-ui;color:#222">${html}</body>`);
  await page.waitForTimeout(150);
  let sheet, quality = 82;
  do sheet = await page.screenshot({ type: "jpeg", quality, fullPage: true }); while (sheet.length > 200_000 && (quality -= 8) > 20);
  const path = `${o.out}/${o.name}.jpg`;
  writeFileSync(path, sheet);
  console.log(`${path} (${Math.round(statSync(path).size / 1024)} KB, ${rows.reduce((n, r) => n + r.shots.length, 0)} pictures, singles in shots/${o.name})`);
} finally {
  await browser.close();
  server.stop();
}
if (problems.length) { console.error("Browser errors:\n  " + [...new Set(problems)].join("\n  ")); process.exitCode = 1; }
