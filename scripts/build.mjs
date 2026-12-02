// Baut aus src/ die auslieferbaren Dateien:
//   worker.js                    – für "wrangler deploy" (Schriften kommen aus public/)
//   dist/worker-mit-schriften.js – eine einzige Datei mit eingebetteten Schriften,
//                                  zum Einfügen im Cloudflare-Editor
// Aufruf: node scripts/build.mjs        (baut)
//         node scripts/build.mjs --check (prüft nur, ob die gebauten Dateien aktuell sind)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

function buildPage() {
  const page = read("src/page/index.html");
  return page.replace(/\/\*@include ([\w./-]+)\*\//g, (_, file) => {
    const body = read(path.join("src/page", file));
    if (/<\/script/i.test(body) || /<\/style/i.test(body))
      throw new Error(`${file} enthält ein schließendes </script> oder </style>`);
    return body;
  });
}

function buildWorker(html) {
  return "const HTML = " + JSON.stringify(html) + ";" + read("src/server.js");
}

function buildStandalone(worker) {
  const dir = path.join(ROOT, "public/fonts");
  const fonts = {},
    licenses = {};
  for (const f of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isFile()) fonts[f] = fs.readFileSync(p).toString("base64");
  }
  for (const f of fs.readdirSync(path.join(dir, "licenses")).sort())
    licenses[f] = fs.readFileSync(path.join(dir, "licenses", f), "utf8");
  const marker = "export default {\n  async fetch(req, env, ctx) {\n";
  const parts = worker.split(marker);
  if (parts.length !== 2) throw new Error('Einstiegspunkt "export default { async fetch" nicht eindeutig gefunden');
  const inject = `/* ---- Eingebettete Schriften (ersetzt den public/-Ordner) – automatisch erzeugt ---- */
const SP_FONTS = ${JSON.stringify(fonts)};
const SP_LICENSES = ${JSON.stringify(licenses)};
const SP_FONT_CACHE = {};
function spFontResponse(name) {
  const headers = { "cache-control": "public, max-age=2592000", "x-content-type-options": "nosniff" };
  if (name.startsWith("licenses/")) {
    const t = SP_LICENSES[name.slice(9)];
    return t === undefined ? null : new Response(t, { headers: { ...headers, "content-type": "text/plain; charset=utf-8" } });
  }
  const b64 = SP_FONTS[name];
  if (b64 === undefined) return null;
  let body = SP_FONT_CACHE[name];
  if (!body) {
    const bin = atob(b64);
    body = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) body[i] = bin.charCodeAt(i);
    SP_FONT_CACHE[name] = body;
  }
  const css = name.endsWith(".css");
  return new Response(css ? new TextDecoder().decode(body) : body, { headers: { ...headers, "content-type": css ? "text/css; charset=utf-8" : "font/woff" } });
}
`;
  const hook = `    if (req.method === "GET") {
      const pu = new URL(req.url);
      if (pu.pathname.startsWith("/fonts/")) {
        const fr = spFontResponse(decodeURIComponent(pu.pathname.slice(7)));
        if (fr) return fr;
      }
    }
`;
  return parts[0] + inject + marker + hook + parts[1];
}

const html = buildPage();
const worker = buildWorker(html);
const standalone = buildStandalone(worker);
const outputs = { "worker.js": worker, "dist/worker-mit-schriften.js": standalone };

if (process.argv.includes("--check")) {
  const stale = Object.entries(outputs)
    .filter(([f, c]) => !fs.existsSync(path.join(ROOT, f)) || fs.readFileSync(path.join(ROOT, f), "utf8") !== c)
    .map(([f]) => f);
  if (stale.length) {
    console.error('Nicht aktuell (bitte "npm run build" ausführen): ' + stale.join(", "));
    process.exit(1);
  }
  console.log("Gebaute Dateien sind aktuell.");
} else {
  fs.mkdirSync(path.join(ROOT, "dist"), { recursive: true });
  for (const [f, c] of Object.entries(outputs)) fs.writeFileSync(path.join(ROOT, f), c);
  console.log(
    Object.entries(outputs)
      .map(([f, c]) => `${f}: ${(Buffer.byteLength(c) / 1024).toFixed(0)} KB`)
      .join("\n"),
  );
}
