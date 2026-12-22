// Prints the resume to public/resume.pdf with the installed Edge.
//
//   npm run build && npm run resume              uses the last build, on port 3200
//   npm run resume -- --port 3214                another port, or a server that is already running there
//
// The page is src/app/read/resume, the words are in content/read/resume.mdx, the numbers in content/facts.json.
// Run it again whenever one of those changes. It stops if the result isn't a clean single page.
import { readFileSync, writeFileSync } from "node:fs";
import { launch } from "./lib/browser.mjs";
import { options, portFree, root, serve } from "./lib/serve.mjs";

const o = options({ port: "3200", out: root + "/public/resume.pdf" }), port = Number(o.port);
const server = (await portFree(port)) ? await serve(port) : { url: `http://localhost:${port}`, stop() {} };
const browser = await launch(), wrong = [];
try {
  const page = await browser.newPage(), profile = JSON.parse(readFileSync(root + "/content/profile.json", "utf8"));
  page.on("pageerror", (e) => wrong.push(e.message));
  await page.goto(server.url + "/read/resume", { waitUntil: "load" });
  await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
  const { title, text, links } = await page.evaluate(() => ({ title: document.title, text: document.querySelector("main").innerText, links: [...document.querySelectorAll("a")].map((a) => a.href) }));
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true });
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length;

  if (pages !== 1) wrong.push(`it has ${pages} pages. Shorten content/read/resume.mdx until it is one`);
  if (title !== `${profile.name}, resume`) wrong.push(`its title is "${title}"`);
  if (/\+91|\b[6-9]\d{4}[\s-]?\d{5}\b/.test(text) || links.some((l) => l.startsWith("tel:"))) wrong.push("it seems to contain a phone number");
  if (links.some((l) => /localhost|127\.0\.0\.1/.test(l))) wrong.push("a link leads to this computer");
  for (const must of [profile.name, profile.links.email, "Not a medical device and not clinically validated."]) if (!text.includes(must)) wrong.push(`"${must}" is missing`);
  if (!wrong.length) {
    writeFileSync(o.out, pdf);
    console.log(`${o.out}: ${pages} page, ${Math.round(pdf.length / 1024)} KB, ${links.length} links, "${title}"`);
  }
} finally {
  await browser.close();
  server.stop();
}
if (wrong.length) { console.error("The resume was not saved:\n  " + wrong.join("\n  ")); process.exit(1); }
process.exit(0);
