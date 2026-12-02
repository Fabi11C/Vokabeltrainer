// Gemeinsame Hilfsfunktionen für die Browser-Tests (siehe run.mjs)
export const PORT = Number(process.env.TEST_PORT || 8799);
export const BASE = `http://localhost:${PORT}`;
export const USERS = { anna: "anna-passwort-1", ben: "ben-passwort-22" };

// ---------- kleine Testumgebung ----------
export const tests = [];
export const test = (name, fn) => tests.push({ name, fn });
export function assert(cond, msg) {
  if (!cond) throw new Error(msg || "Bedingung nicht erfüllt");
}

let browser;
export const setBrowser = (b) => (browser = b);
export async function newPage({ user = "anna", viewport = { width: 1280, height: 900 }, mobile = false } = {}) {
  const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, acceptDownloads: true });
  // Nur die eigene Seite zulassen – Tests sollen ohne Internet laufen
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.goto(BASE + "/");
  if (user) {
    const res = await page.evaluate(
      ([n, p]) =>
        fetch("/api/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: n, pw: p }),
        }).then((r) => r.status),
      [user, USERS[user]],
    );
    assert(res === 200, "Login fehlgeschlagen: " + res);
    await page.reload();
    await page.waitForSelector("#app:not([hidden])");
    await page.waitForTimeout(600);
  }
  return page;
}
export async function go(page, hash) {
  await page.evaluate((h) => (location.hash = h), hash);
  await page.waitForTimeout(400);
}
export const api = (page, p, m, b) =>
  page.evaluate(
    async ([p, m, b]) => {
      const r = await fetch("/api/" + p, {
        method: m || "GET",
        headers: b ? { "content-type": "application/json" } : {},
        body: b ? JSON.stringify(b) : undefined,
      });
      return { status: r.status, body: await r.json().catch(() => null) };
    },
    [p, m, b],
  );
