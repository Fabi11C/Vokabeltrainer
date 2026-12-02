// Hausaufgaben bearbeiten, wiederholen, Löschen rückgängig machen; Kalender-Export
import fs from "node:fs";
import { test, assert, newPage, go, api } from "./helpers.mjs";

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
async function addTask(page, data) {
  const r = await api(page, "tasks", "POST", { photos: [], ...data });
  assert(r.status === 200, "Anlegen: " + r.status);
  await page.reload();
  await page.waitForTimeout(1200);
}
const findTask = async (page, text) => (await api(page, "tasks")).body.find((t) => t.task === text);

test("Hausaufgabe bearbeiten", async () => {
  const p = await newPage();
  await addTask(p, { subj: "Bio", task: "Arbeitsblatt Zelle", due: inDays(2) });
  const li = p.locator("#list li", { hasText: "Arbeitsblatt Zelle" });
  await li.locator(".edit-btn").click();
  const form = p.locator("#list .task-edit");
  await form.locator("input").nth(2).fill("Arbeitsblatt Zelle und Mitose");
  await form.locator("select").selectOption("7");
  await form.locator('button[type="submit"]').click();
  await p.waitForTimeout(800);
  const t = await findTask(p, "Arbeitsblatt Zelle und Mitose");
  assert(t && t.repeat === 7, "Änderung nicht gespeichert: " + JSON.stringify(t));
  assert((await p.textContent("#list")).includes("↻ wöchentlich"), "Wiederholungs-Hinweis fehlt");
  await p.context().close();
});

test("Wiederkehrende Aufgabe erzeugt beim Abhaken die nächste", async () => {
  const page = await newPage();
  await addTask(page, { subj: "Latein", task: "Vokabeln Lektion 5", due: inDays(1), repeat: 7 });
  const li = page.locator("#list li", { hasText: "Vokabeln Lektion 5" }).first();
  await li.locator('input[type="checkbox"]').check();
  await page.waitForTimeout(1200);
  const all = (await api(page, "tasks")).body.filter((t) => t.task === "Vokabeln Lektion 5");
  assert(all.length === 2, "Erwartet 2 Einträge, gefunden " + all.length);
  const next = all.find((t) => !t.done);
  assert(next && next.due === inDays(8) && next.repeat === 7, "Nächste Aufgabe falsch: " + JSON.stringify(next));
  assert(all.find((t) => t.done).repeat === 0, "Erledigte Aufgabe sollte nicht mehr wiederholen");
  // erneutes Ab- und Anhaken erzeugt keine weitere Kopie
  await li
    .locator('input[type="checkbox"]')
    .uncheck()
    .catch(() => {});
  await page.waitForTimeout(600);
  assert(
    (await api(page, "tasks")).body.filter((t) => t.task === "Vokabeln Lektion 5").length === 2,
    "Doppelte Wiederholung",
  );
  await page.context().close();
});

test("Löschen lässt sich rückgängig machen", async () => {
  const page = await newPage();
  await addTask(page, { subj: "Kunst", task: "Skizze Baum", due: inDays(3) });
  page.on("dialog", (d) => d.accept());
  await page.locator("#list li", { hasText: "Skizze Baum" }).locator(".del").click();
  await page.waitForTimeout(600);
  assert(!(await findTask(page, "Skizze Baum")), "Nicht gelöscht");
  await page.click(".toast-action");
  await page.waitForTimeout(1000);
  assert(await findTask(page, "Skizze Baum"), "Nicht wiederhergestellt");
  assert((await page.textContent("#list")).includes("Skizze Baum"), "Nicht in der Liste");
  await page.context().close();
});

test("Kalenderdatei (.ics) wird erzeugt", async () => {
  const page = await newPage();
  await api(page, "schedule", "POST", { day: 1, period: 1, subject: "Mathe", teacher: "Frau Kurz", room: "A12" });
  await addTask(page, { subj: "Physik; Teil 1", task: "Versuch, Protokoll schreiben", due: inDays(4) });
  await go(page, "#kalender");
  await page.check("#icsSchedule");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#icsDownload")]);
  const text = fs.readFileSync(await dl.path(), "utf8");
  assert(text.startsWith("BEGIN:VCALENDAR\r\n") && text.trim().endsWith("END:VCALENDAR"), "Kein gültiger Kalender");
  assert(
    /SUMMARY:HA Physik\\; Teil 1: Versuch\\, Protokoll schreiben/.test(text.replace(/\r\n /g, "")),
    "Hausaufgabe fehlt oder falsch maskiert",
  );
  assert(
    text.split("\r\n").every((l) => l.length <= 75),
    "Zeilen nicht gefaltet",
  );
  const schedule = (await api(page, "schedule")).body;
  if (Array.isArray(schedule) && schedule.length) assert(/RRULE:FREQ=WEEKLY;UNTIL=/.test(text), "Stundenplan fehlt");
  await page.context().close();
});
