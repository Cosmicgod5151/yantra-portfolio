// Starts the built site on a port and stops it again. Never leaves a server running.
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../..", import.meta.url)).replace(/[\\/]$/, "");
const next = root + "/node_modules/next/dist/bin/next";

export const portFree = (port) => new Promise((ok) => {
  const s = createServer().once("error", () => ok(false)).once("listening", () => s.close(() => ok(true)));
  s.listen(port);
});

export function build() {
  const r = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build"], { cwd: root, encoding: "utf8", shell: true });
  if (r.status !== 0) { console.error(r.stdout + r.stderr); throw new Error("The build failed"); }
  return r.stdout;
}

export async function serve(port = 3200, mode = "start") {
  if (!(await portFree(port))) throw new Error(`Port ${port} is taken. Stop the other server, or pass --port.`);
  const child = spawn(process.execPath, [next, mode, "-p", String(port)], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  const url = `http://localhost:${port}`;
  const stop = () => { if (!child.killed) child.kill(); };
  process.once("exit", stop);
  for (let i = 0; i < 240; i++) {
    if (child.exitCode !== null) throw new Error("The server stopped:\n" + log);
    try { if ((await fetch(url)).status < 500) return { url, stop, log: () => log }; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  stop();
  throw new Error("The server didn't answer in a minute:\n" + log);
}

/** --name value, --name=value or --flag */
export function options(defaults) {
  const out = { ...defaults, _: [] }, a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith("--")) { out._.push(a[i]); continue; }
    const [k, v] = a[i].slice(2).split(/=(.*)/s);
    out[k] = v ?? (a[i + 1] !== undefined && !a[i + 1].startsWith("--") ? a[++i] : true);
  }
  return out;
}
