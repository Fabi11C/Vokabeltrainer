// Browser-Tests für SchulPilot.
// Startet den Worker lokal (wrangler dev, lokale D1-Datenbank), legt Testkonten an
// und prüft die wichtigsten Abläufe in Chromium.
// Aufruf: npm test           (alle Tests)
//         npm test -- noten  (nur Tests, deren Name "noten" enthält)
import { spawn, execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { USERS, tests, setBrowser, BASE } from "./helpers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG = path.join(ROOT, "tests/wrangler.test.jsonc");
const STATE = path.join(ROOT, ".wrangler/test-state");
const PORT = Number(process.env.TEST_PORT || 8799);
const FILTER = process.argv.slice(2).join(" ").toLowerCase();
const wrangler = path.join(ROOT, "node_modules/.bin/wrangler");

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return { salt: salt.toString("hex"), hash: crypto.pbkdf2Sync(pw, salt, 100000, 32, "sha256").toString("hex") };
}

function seed() {
  fs.rmSync(STATE, { recursive: true, force: true });
  let sql = fs.readFileSync(path.join(ROOT, "tests/schema.sql"), "utf8");
  for (const [name, pw] of Object.entries(USERS)) {
    const { salt, hash } = hashPassword(pw);
    sql += `\nINSERT INTO users(name,salt,hash) VALUES('${name}','${salt}','${hash}');`;
  }
  // anna ist Admin
  sql += "\nCREATE TABLE IF NOT EXISTS schoolpilot_admins(user_id INTEGER PRIMARY KEY,created_at INTEGER NOT NULL);";
  sql += "\nINSERT INTO schoolpilot_admins(user_id,created_at) VALUES(1,0);";
  const file = path.join(STATE, "seed.sql");
  fs.mkdirSync(STATE, { recursive: true });
  fs.writeFileSync(file, sql);
  execFileSync(
    wrangler,
    ["d1", "execute", "hausaufgaben-test", "--local", "-c", CONFIG, "--persist-to", STATE, "--file", file],
    { stdio: "pipe" },
  );
}

async function startServer() {
  const proc = spawn(
    wrangler,
    ["dev", "-c", CONFIG, "--port", String(PORT), "--persist-to", STATE, "--show-interactive-dev-session=false"],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  let log = "";
  proc.stdout.on("data", (d) => (log += d));
  proc.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(BASE + "/manifest.webmanifest");
      if (r.ok) return proc;
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 500));
  }
  proc.kill();
  throw new Error("wrangler dev ist nicht gestartet:\n" + log.slice(-2000));
}

// ---------- Ablauf ----------
const files = fs
  .readdirSync(path.join(ROOT, "tests"))
  .filter((f) => f.endsWith(".test.mjs"))
  .sort();
for (const f of files) await import(path.join(ROOT, "tests", f));

seed();
const server = await startServer();
const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
setBrowser(browser);
let failed = 0,
  ran = 0;
try {
  for (const t of tests) {
    if (FILTER && !t.name.toLowerCase().includes(FILTER)) continue;
    ran++;
    const t0 = Date.now();
    try {
      await t.fn();
      console.log(`✓ ${t.name} (${Date.now() - t0} ms)`);
    } catch (e) {
      failed++;
      console.log(
        `✗ ${t.name}\n    ${String((e && e.stack) || e)
          .split("\n")
          .slice(0, 4)
          .join("\n    ")}`,
      );
    }
  }
} finally {
  await browser.close();
  server.kill();
}
console.log(`\n${ran - failed} von ${ran} Tests bestanden.`);
process.exit(failed ? 1 : 0);
