// Grundfunktionen: Anmeldung, Navigation, Hausaufgaben, Noten, Lernplan, Fortschritt, Schriften
import { test, assert, newPage, go, api, BASE } from "./helpers.mjs";

const VIEWS = {
  "#hausaufgaben": "vH",
  "#kalender": "vK",
  "#stundenplan": "vS",
  "#noten": "vN",
  "#arbeiten": "vR",
  "#lernen": "vA",
  "#lernplan": "vP",
  "#lernkarten": "vL",
  "#schulheft": "vB",
  "#fortschritt": "vX",
  "#text-zu-handschrift": "vT",
  "#bildgenerator": "vI",
  "#freunde": "vF",
  "#klasse": "vC",
  "#einstellungen": "vE",
  "#admin": "vM",
};

test("Anmeldeseite lädt ohne Fehler", async () => {
  const page = await newPage({ user: null });
  assert(await page.isVisible("#authForm"), "Anmeldeformular fehlt");
  assert(!page.errors.length, page.errors.join("; "));
  await page.context().close();
});

test("Falsches Passwort wird abgelehnt", async () => {
  const page = await newPage({ user: null });
  const r = await api(page, "login", "POST", { name: "anna", pw: "falsch-falsch" });
  assert(r.status === 401, "Status " + r.status);
  await page.context().close();
});

test("Alle Bereiche sind erreichbar", async () => {
  const page = await newPage();
  for (const [hash, id] of Object.entries(VIEWS)) {
    await go(page, hash);
    const visible = await page.evaluate((id) => !document.getElementById(id).hidden, id);
    assert(visible, `${hash} zeigt nicht #${id}`);
  }
  assert(!page.errors.length, page.errors.join("; "));
  await page.context().close();
});

test("Hausaufgabe anlegen, abhaken und nach dem Neuladen sehen", async () => {
  const page = await newPage();
  await page.click("#toggleTaskForm");
  await page.fill("#subj", "Mathe");
  await page.fill("#task", "Seite 12 Nummer 4");
  await page.fill("#due", new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  await page.click('#form button[type="submit"]');
  await page.waitForTimeout(800);
  await page.reload();
  await page.waitForTimeout(1200);
  assert((await page.textContent("#list")).includes("Seite 12 Nummer 4"), "Aufgabe fehlt nach Neuladen");
  await page.context().close();
});

test("Noten bleiben nach dem Neuladen sichtbar", async () => {
  const page = await newPage();
  const r = await api(page, "grades", "POST", {
    subject: "Englisch",
    grade: 2,
    kind: "Test",
    weight: 1,
    date: "2026-11-20",
    note: "",
  });
  assert(r.status === 200, "Note speichern: " + r.status);
  await page.reload();
  await page.waitForTimeout(1200);
  await go(page, "#noten");
  assert((await page.textContent("#gradeList")).includes("Englisch"), "Note fehlt nach Neuladen");
  await page.context().close();
});

test("Lernplan und Fortschritt werden berechnet", async () => {
  const page = await newPage();
  await go(page, "#lernplan");
  await page.waitForTimeout(1800);
  const plan = await page.textContent("#sp2PlanSummary");
  assert(!/ausgewertet/.test(plan), "Lernplan bleibt bei „wird ausgewertet“: " + plan);
  await go(page, "#fortschritt");
  await page.waitForTimeout(1800);
  assert(await page.isVisible(".stat-grid"), "Fortschritt-Kacheln fehlen");
  await page.context().close();
});

test("Schriften werden selbst ausgeliefert", async () => {
  for (const f of ["inter.css", "handwriting.css", "Kalam-Regular.woff"]) {
    const r = await fetch(BASE + "/fonts/" + f);
    assert(r.ok, f + ": " + r.status);
  }
});

test("Text zu Handschrift erzeugt eine A4-Seite", async () => {
  const page = await newPage();
  await go(page, "#text-zu-handschrift");
  await page.fill("#hwText", "# Test\nHallo Welt, das ist ein Test mit Umlauten: ä ö ü ß.");
  await page.waitForTimeout(1800);
  assert((await page.textContent("#hwStatus")).includes("DIN-A4"), "Keine Seite erzeugt");
  assert((await page.locator("#hwStage canvas").count()) >= 1, "Kein Canvas");
  assert(!page.errors.length, page.errors.join("; "));
  await page.context().close();
});

test("Handy-Ansicht ohne waagrechtes Scrollen", async () => {
  const page = await newPage({ viewport: { width: 390, height: 844 }, mobile: true });
  for (const hash of ["#hausaufgaben", "#text-zu-handschrift", "#noten", "#einstellungen"]) {
    await go(page, hash);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert(w <= 391, `${hash}: Seite ist ${w}px breit`);
  }
  await page.context().close();
});
