// Lernen: Notenverlauf, Vokabel-Lernmodi
import { test, assert, newPage, go, api } from "./helpers.mjs";

test("Notenverlauf zeigt Punkte und Schnitt", async () => {
  const page = await newPage();
  for (const [s, g, w, d] of [
    ["Mathe", 3, 1, "2026-09-10"],
    ["Mathe", 2, 2, "2026-10-01"],
    ["Mathe", 1.7, 1, "2026-11-05"],
    ["Deutsch", 2.3, 1, "2026-10-20"],
  ])
    assert(
      (await api(page, "grades", "POST", { subject: s, grade: g, kind: "Test", weight: w, date: d, note: "" }))
        .status === 200,
    );
  await page.reload();
  await page.waitForTimeout(1200);
  await go(page, "#noten");
  await page.waitForTimeout(300);
  assert(await page.isVisible("#gradeChartCard"), "Diagramm fehlt");
  await page.selectOption("#gradeChartSubject", "Mathe");
  assert((await page.locator("#gradeChart .gc-dot").count()) === 3, "Erwartet 3 Punkte für Mathe");
  // (3*1 + 2*2 + 1.7*1) / 4 = 2,175 → „2,18“
  assert(/2,18/.test(await page.textContent("#gradeChartSub")), await page.textContent("#gradeChartSub"));
  await page.locator("#gradeChart .gc-pt").first().hover();
  assert(/Mathe: 3/.test(await page.textContent(".gc-tip")), "Tooltip fehlt");
  assert(!page.errors.length, page.errors.join("; "));
  await page.context().close();
});

test("Vokabeltrainer bietet Hören, Fehler wiederholen und gemischte Abfrage", async () => {
  const page = await newPage();
  await go(page, "#lernkarten");
  const opts = await page.$$eval("#spvMode option", (o) => o.map((x) => x.value));
  for (const v of ["listen", "errors", "mixed", "cards", "multiple"]) assert(opts.includes(v), "Modus fehlt: " + v);
  assert(
    await page.evaluate(() => typeof spvSpeak === "function" && spvLangFor({ deckId: "x" }) === "en-GB"),
    "Sprachausgabe fehlt",
  );
  await page.context().close();
});

test("Lernplan-Erinnerung lässt sich einstellen", async () => {
  const page = await newPage();
  await go(page, "#einstellungen");
  assert(await page.isVisible("#studyReminder"), "Schalter fehlt");
  await page.context().close();
});
