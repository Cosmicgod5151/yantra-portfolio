// Records a stretch of the night as the visitor would hear it, and measures it with earshot.
//   npm run listen                                  the whole night
//   npm run listen -- --from 0 --to 20 --name open  seconds of the run
//   npm run listen -- --scrub                       somebody scrolling wildly up and down
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./lib/browser.mjs";
import { options, portFree, root, serve } from "./lib/serve.mjs";

const o = options({ port: "3200", from: "0", to: "", name: "night" }), port = Number(o.port), dir = root + "/shots/sound";
mkdirSync(dir, { recursive: true });
const server = (await portFree(port)) ? await serve(port) : { url: `http://localhost:${port}`, stop() {} }, browser = await launch();
const file = `${dir}/${o.name}.wav`;
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  page.on("console", (m) => { if (m.type() === "error") console.error("console:", m.text()); });
  await page.goto(server.url + "/?shoot&quality=low", { waitUntil: "load" });
  await page.waitForFunction(() => window.__world?.settled(), null, { timeout: 45000 });
  const done = page.waitForEvent("download", { timeout: 170000 });
  await page.evaluate(async ({ from, to, scrub }) => {
    const script = scrub ? (t) => 0.5 + 0.5 * Math.sin(t * 0.9) * Math.sin(t * 2.3 + 1) * Math.cos(t * 0.31) : undefined;
    const buf = await window.__world.record({ from, to: to ?? undefined, script }), a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([buf])); a.download = "x.wav"; document.body.append(a); a.click();
  }, { from: Number(o.from), to: o.scrub ? 30 : o.to ? Number(o.to) : null, scrub: !!o.scrub });
  await (await done).saveAs(file);
} finally { await browser.close(); server.stop(); }
const m = spawnSync("earshot", ["measure", file], { encoding: "utf8" });
console.log(file + "\n" + (m.stdout || m.stderr));
