// Lighthouse scores for the built site, with the installed Edge.
//   npm run lighthouse                 the home page and /read, as a phone on simulated mobile data
//   npm run lighthouse -- read         one page
//   npm run lighthouse -- --detail     also list everything that lost points
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { options, portFree, root, serve } from "./lib/serve.mjs";

const o = options({ port: "3200" }), port = Number(o.port), pages = (o._.length ? o._ : ["home", "read"]).map((p) => (p === "home" ? "/" : "/" + p.replace(/^\/+/, ""))), dir = root + "/shots/lighthouse";
const edge = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
mkdirSync(dir, { recursive: true });
const server = (await portFree(port)) ? await serve(port) : { url: `http://localhost:${port}`, stop() {} };
try {
  // One after the other: they would slow each other down.
  for (const page of pages) {
    const file = `${dir}/${page.replace(/\W/g, "") || "home"}.json`;
    await new Promise((ok, no) => {
      const p = spawn("npx", ["--yes", "lighthouse@12", `"${server.url}${page}"`, "--quiet", "--output=json", `"--output-path=${file}"`, '"--chrome-flags=--headless=new --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist"'], { cwd: root, shell: true, env: { ...process.env, CHROME_PATH: edge } });
      let log = "";
      p.stderr.on("data", (d) => (log += d));
      p.on("close", () => (existsSync(file) ? ok() : no(new Error(log))));
    });
    const r = JSON.parse(readFileSync(file, "utf8")), a = r.audits;
    console.log(`${page}  ` + Object.values(r.categories).map((c) => `${c.title} ${Math.round(c.score * 100)}`).join(", ") + `  |  first words ${a["first-contentful-paint"].displayValue}, main picture ${a["largest-contentful-paint"].displayValue}, blocked ${a["total-blocking-time"].displayValue}, moved ${a["cumulative-layout-shift"].displayValue}`);
    if (o.detail) for (const c of Object.values(r.categories)) for (const ref of c.auditRefs) { const x = a[ref.id]; if (x.score !== null && x.score < 0.9 && ref.weight > 0) console.log(`   ${c.title}: ${x.title} ${x.displayValue ?? ""} ${(x.details?.items ?? []).slice(0, 3).map((i) => i.node?.selector ?? i.url ?? "").filter(Boolean).join(" ; ")}`); }
  }
} finally { server.stop(); }
process.exit(0);
