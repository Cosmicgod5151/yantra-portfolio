// Opens the built site the way people will: four screen sizes, keyboard only, reduced motion,
// no WebGL, and a slowed-down computer. Fails on the first thing a visitor would notice.
//
//   npm run check:site                 build, serve on 3200, check everything
//   npm run check:site -- --port 3210  another port, for parallel copies of the code
//   npm run check:site -- --no-build   use the last build
//   npm run check:site -- --no-fps     skip the frame rate (when other work is running)
import { launch, SIZES } from "./lib/browser.mjs";
import { readPage, weigh } from "./lib/legible.mjs";
import { build, options, serve } from "./lib/serve.mjs";

const o = options({ port: "3200" }), t0 = Date.now();
if (!o["no-build"]) build();
const server = await serve(Number(o.port)), browser = await launch();
const failed = [], passed = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** A page that remembers everything that went wrong on it. */
async function open(name, path, { viewport, init, ...context }) {
  const c = await browser.newContext({ viewport, ...context }), page = await c.newPage(), errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  if (init) await page.addInitScript(init);
  await page.goto(server.url + path, { waitUntil: "load" });
  return { page, errors, close: () => c.close() };
}
const check = async (name, fn) => {
  const from = Date.now();
  try { const note = await fn(); passed.push(`${name}${note ? `: ${note}` : ""} (${((Date.now() - from) / 1000).toFixed(1)} s)`); }
  catch (e) { failed.push(`${name}: ${e.message.split("\n").slice(0, 13).join("\n      ")}`); }
};
const must = (ok, message) => { if (!ok) throw new Error(message); };
const ready = (page) => page.waitForFunction(() => window.__world?.ready, null, { timeout: 40000 });
const noErrors = (errors) => must(!errors.length, `browser errors:\n${[...new Set(errors)].slice(0, 5).join("\n")}`);
const fits = async (page, where) => {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  must(over <= 0, `the page is ${over}px too wide ${where}`);
};

// Every size, top to bottom, forwards and backwards.
const sizes = Object.entries(SIZES).map(([name, viewport]) => check(`${viewport.width} px wide`, async () => {
  const { page, errors, close } = await open(name, "/?test", { viewport });
  await ready(page);
  for (const p of [0, 0.08, 0.16, 0.25, 0.34, 0.42, 0.5, 0.58, 0.66, 0.75, 0.84, 0.92, 1, 0.6, 0.2, 0]) {
    await page.evaluate((x) => window.__world.seek(x), p);
    await sleep(140);
    const at = await page.evaluate(() => window.__world.progress);
    must(Math.abs(at - p) < 0.02, `asked for ${p} but the world is at ${at.toFixed(3)}`);
  }
  await fits(page, "at the top");
  must(await page.evaluate(() => document.documentElement.dataset.world === "on"), "the 3D never arrived");
  noErrors(errors);
  await close();
}));

const plain = ["/read", "/making-of"].flatMap((path) => [SIZES.phone, SIZES.laptop].map((viewport) => [path, viewport])).map(([path, viewport]) => check(`${path} at ${viewport.width}`, async () => {
  const { page, errors, close } = await open("read", path, { viewport });
  must((await page.locator("h1").count()) === 1, "it needs exactly one main heading");
  await fits(page, "");
  noErrors(errors);
  await close();
}));

// Everything that can be pressed must be reachable with Tab, visible when it is, and in the order of the page.
const keyboard = [["/?test", "keyboard only, home"], ["/read", "keyboard only, /read"], ["/making-of", "keyboard only, /making-of"]].map(([path, name]) => check(name, async () => {
  const { page, errors, close } = await open("keys", path, { viewport: SIZES.laptop });
  if (path.startsWith("/?")) await ready(page);
  const want = await page.evaluate(() => {
    const seen = (el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.visibility !== "hidden" && s.display !== "none" && r.width > 0 && r.height > 0 && !el.closest("[inert]") && !el.closest("[popover]:not(:popover-open)"); };
    const all = [...document.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]")].filter((el) => el.tabIndex >= 0 && !el.disabled && seen(el));
    const groups = new Set();
    return all.filter((el) => { // one Tab stop per radio group
      if (el.type !== "radio") return true;
      if (groups.has(el.name)) return false;
      groups.add(el.name);
      return true;
    }).map((el, i) => { el.dataset.tab = i; return `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || [...(el.labels ?? [])].map((l) => l.textContent).join(" ") || el.textContent || "").trim().slice(0, 40)}"`; });
  });
  const got = new Set(), faint = new Set(), nameless = want.filter((w) => w.endsWith('""'));
  for (let i = 0; i < want.length + 40 && got.size < want.length; i++) {
    await page.keyboard.press("Tab");
    const f = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el), radio = el.type === "radio" ? document.querySelector(`input[type=radio][name="${el.name}"][data-tab]`) : null;
      const ring = (e) => { const c = getComputedStyle(e); return (c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== "none"; };
      return { tab: (radio ?? el).dataset.tab, ring: ring(el) || (el.nextElementSibling && ring(el.nextElementSibling)) || (el.closest("label") && ring(el.closest("label"))) || s.outlineStyle !== "none" };
    });
    if (f?.tab !== undefined) { got.add(Number(f.tab)); if (!f.ring) faint.add(want[f.tab]); }
  }
  const lost = want.filter((_, i) => !got.has(i));
  must(!lost.length, `can't be reached with Tab: ${lost.slice(0, 6).join(", ")}${lost.length > 6 ? ` and ${lost.length - 6} more` : ""}`);
  must(!faint.size, `no visible focus: ${[...faint].slice(0, 6).join(", ")}`);
  must(!nameless.length, `${nameless.length} controls have no name`);
  noErrors(errors);
  await close();
  return `${want.length} controls`;
}));

const calm = check("reduced motion", async () => {
  const { page, errors, close } = await open("calm", "/?test", { viewport: SIZES.laptop, reducedMotion: "reduce" });
  await ready(page);
  const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), seen = new Set();
  for (let i = 0; i <= 12; i++) {
    await page.evaluate((y) => scrollTo(0, y), (end * i) / 12);
    await sleep(420);
    const a = await page.evaluate(() => window.__world.progress);
    await sleep(60);
    must(a === (await page.evaluate(() => window.__world.progress)), "the world keeps moving after the page has stopped");
    seen.add(a.toFixed(4));
  }
  noErrors(errors);
  await close();
  return `${seen.size} still frames`;
});

const noWebGL = [SIZES.laptop, SIZES.phone].map((viewport) => check(`no WebGL at ${viewport.width}`, async () => {
  const { page, errors, close } = await open("flat", "/?test", { viewport, init: () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return /webgl/.test(kind) ? null : get.call(this, kind, ...a); }; } });
  await page.waitForFunction(() => document.documentElement.dataset.world === "off", null, { timeout: 10000 });
  const s = await page.evaluate(async () => {
    const out = [];
    for (const section of document.querySelectorAll("main > section")) {
      section.scrollIntoView({ block: "start" });
      await new Promise((r) => setTimeout(r, 220));
      const img = section.querySelector(".poster img");
      if (img) await img.decode().catch(() => {});
      out.push({ id: section.id, picture: !!img && img.naturalWidth > 0, words: section.innerText.trim().length });
    }
    return out;
  });
  const bare = s.filter((x) => !x.picture || x.words < 40);
  must(!bare.length, `nothing to see at: ${bare.map((x) => `${x.id} (picture ${x.picture}, ${x.words} letters)`).join(", ")}`);
  noErrors(errors);
  await close();
  return `${s.length} stations with picture and words`;
}));

// Words against whatever is really behind them, at every block of words, and red only on what can be pressed.
const small = check("nothing cut off on a small phone, 360x640", async () => {
  const { page, errors, close } = await open("small", "/?shoot", { viewport: { width: 360, height: 640 } });
  await page.waitForFunction(() => window.__world?.settled(), null, { timeout: 40000 });
  await page.addStyleTag({ content: '[data-light="out"], .unseen { visibility: hidden !important; }' });
  const cut = new Set(), stops = await page.evaluate(() => window.__world.stops.flatMap((s) => [...document.querySelectorAll(`#${s.slug} [data-from]`)].map((b) => s.start + (s.end - s.start) * (b.dataset.from * 0.5 + b.dataset.to * 0.5))));
  for (const p of stops) {
    await page.evaluate((x) => window.__world.seek(x), p);
    await page.waitForFunction(() => window.__world.settled(), null, { timeout: 20000 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    for (const t of await page.evaluate(() => [...document.querySelectorAll(".beat-stay :is(h1, h2, h3, p, a, button, legend, li)")].filter((e) => { const r = e.getBoundingClientRect(); return getComputedStyle(e).visibility !== "hidden" && !e.closest(".hotspot, [popover]") && r.width > 2 && r.height > 2 && (r.left < -1 || r.right > innerWidth + 1); }).map((e) => (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 44)))) cut.add(t);
  }
  must(!cut.size, `off the side of the screen: ${[...cut].slice(0, 5).map((t) => `"${t}"`).join(", ")}`);
  noErrors(errors);
  await close();
  return `${stops.length} blocks of words`;
});
const legible = [[SIZES.phone, "/?shoot"], [SIZES.laptop, "/?shoot"], [SIZES.laptop, "/read"], [SIZES.laptop, "/making-of"], [SIZES.phone, "/making-of"]].map(([viewport, path]) => check(`legible words, ${!path.startsWith("/?") ? `${path} at ${viewport.width}` : `home at ${viewport.width}`}`, async () => {
  const { page, close } = await open("words", path, { viewport }), helper = await browser.newPage(), faults = new Map();
  let stops = [null], count = 0;
  if (path.startsWith("/?")) {
    await page.waitForFunction(() => window.__world?.settled(), null, { timeout: 40000 });
    // Words that aren't lit are cut away to nothing, but they still have a place on the screen.
    await page.addStyleTag({ content: '[data-light="out"], .unseen { visibility: hidden !important; }' });
    stops = await page.evaluate(() => window.__world.stops.flatMap((s) => [...document.querySelectorAll(`#${s.slug} [data-from]`)].map((b) => s.start + (s.end - s.start) * (Number(b.dataset.from) * 0.5 + Number(b.dataset.to) * 0.5))));
  }
  for (const p of stops) {
    if (p !== null) {
      await page.evaluate((x) => window.__world.seek(x), p);
      await page.waitForFunction(() => window.__world.settled(), null, { timeout: 20000 });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    }
    const { texts, red } = await page.evaluate(readPage);
    count += texts.length;
    const style = await page.addStyleTag({ content: "* { color: transparent !important; text-decoration-color: transparent !important; caret-color: transparent !important; }" });
    const png = (await page.screenshot()).toString("base64");
    await style.evaluate((el) => el.remove());
    for (const f of await helper.evaluate(weigh, { png, texts })) faults.set(`"${f.text}" has contrast ${f.contrast}, needs ${f.need}${p === null ? "" : ` (at ${p.toFixed(3)})`}`, 1);
    for (const t of texts) if (t.size < 15.9) faults.set(`"${t.text}" is only ${t.size}px`, 1);
    for (const r of red) faults.set(`red on something that can't be pressed: ${r}`, 1);
  }
  await helper.close();
  await close();
  must(!faults.size, `${faults.size} faults:\n${[...faults.keys()].slice(0, 12).join("\n")}`);
  return `${count} lines of text`;
}));

await Promise.all([...sizes, ...plain, ...keyboard, calm, small, ...noWebGL, ...legible]);

// Frame rate last and alone, with the processor slowed 4 times, playing the whole night.
if (!o["no-fps"]) for (const [name, viewport, dpr, touch] of [["phone", SIZES.phone, 2, true], ["laptop", SIZES.laptop, 1, false]]) await check(`frame rate, ${name}, 4x slower processor`, async () => {
  const { page, errors, close } = await open("fps", "/?test", { viewport, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch });
  await ready(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const run = await page.evaluate(async () => {
    const w = window.__world, stops = w.stops, seconds = Math.max(6, stops.length * 1.4), out = stops.map(() => ({ frames: 0, time: 0, worst: 0, calls: 0, triangles: 0 }));
    await new Promise((done) => {
      let start = 0, last = 0;
      const tick = (t) => {
        start ||= t; last ||= t;
        const p = (t - start) / 1000 / seconds, dt = t - last;
        last = t;
        if (p >= 1) return done();
        scrollTo(0, w.scrollFor(p));
        const s = out[Math.max(0, stops.findIndex((x) => w.progress < x.end))], g = w.stats?.() ?? { calls: 0, triangles: 0 };
        if (dt > 0) { s.frames++; s.time += dt; s.worst = Math.max(s.worst, dt); s.calls = Math.max(s.calls, g.calls); s.triangles = Math.max(s.triangles, g.triangles); }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    return { rows: stops.map((s, i) => ({ slug: s.slug, fps: out[i].time ? (out[i].frames * 1000) / out[i].time : 0, ...out[i] })), quality: w.quality?.() };
  });
  const line = run.rows.map((r) => `${r.slug} ${Math.round(r.fps)}`).join(", ");
  const slow = run.rows.filter((r) => r.frames && r.fps < 30), heavy = run.rows.filter((r) => r.calls > 150 || r.triangles > 300000);
  must(!slow.length, `under 30 frames a second: ${line}`);
  must(!heavy.length, `too much to draw: ${heavy.map((r) => `${r.slug} ${r.calls} calls, ${r.triangles} triangles`).join("; ")}`);
  noErrors(errors);
  await close();
  return `${line}. Most: ${Math.max(...run.rows.map((r) => r.calls))} draw calls, ${Math.max(...run.rows.map((r) => r.triangles)).toLocaleString("en")} triangles. Quality ${run.quality}`;
});

await browser.close();
server.stop();
console.log(passed.map((p) => `  ok    ${p}`).join("\n"));
if (failed.length) { console.error(failed.map((f) => `  FAIL  ${f}`).join("\n") + `\ncheck:site failed: ${failed.length} of ${failed.length + passed.length}`); process.exit(1); }
console.log(`check:site passed: ${passed.length} checks in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(0);
