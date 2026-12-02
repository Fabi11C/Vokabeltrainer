// Offline: App startet ohne Netz mit dem zuletzt geladenen Stand
import { test, assert, newPage, api } from "./helpers.mjs";

test("Offline: Startseite und letzter Stand der Hausaufgaben bleiben verfügbar", async () => {
  const page = await newPage();
  await api(page, "tasks", "POST", {
    subj: "Chemie",
    task: "Offline lesbar",
    due: new Date(Date.now() + 864e5).toISOString().slice(0, 10),
    photos: [],
  });
  await page.reload();
  await page.waitForTimeout(1500);
  // warten, bis der Service Worker aktiv ist und die Seite kontrolliert
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForTimeout(1500);
  assert(await page.evaluate(() => !!navigator.serviceWorker.controller), "Service Worker nicht aktiv");
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForTimeout(2000);
  assert(await page.isVisible("#app"), "App wird offline nicht angezeigt");
  assert((await page.textContent("#list")).includes("Offline lesbar"), "Hausaufgaben fehlen offline");
  assert(/Offline/.test(await page.textContent(".toasts")), "Offline-Hinweis fehlt");
  await page.context().setOffline(false);
  await page.context().close();
});
