// Konto-Sicherheit: Sperre nach Fehlversuchen, Passwort ändern, Passwort vergessen
import { test, assert, newPage, go, api, USERS } from "./helpers.mjs";

test("Sperre nach 5 falschen Passwörtern", async () => {
  const page = await newPage({ user: null });
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await api(page, "login", "POST", { name: "ben", pw: "falsch-" + i })).status);
  assert(
    codes.slice(0, 5).every((c) => c === 401),
    "Erste 5 Versuche: " + codes,
  );
  assert(codes[5] === 429, "6. Versuch sollte gesperrt sein: " + codes);
  // auch das richtige Passwort wird während der Sperre abgelehnt
  const r = await api(page, "login", "POST", { name: "ben", pw: USERS.ben });
  assert(r.status === 429 && /Minute/.test(r.body.error), "Richtiges Passwort während Sperre: " + r.status);
  await page.context().close();
});

test("Passwort ändern in den Einstellungen", async () => {
  const page = await newPage();
  await go(page, "#einstellungen");
  await page.fill("#pwOld", "falsch-falsch");
  await page.fill("#pwNew", "neues-passwort-9");
  await page.fill("#pwNew2", "neues-passwort-9");
  await page.click('#pwChangeForm button[type="submit"]');
  await page.waitForTimeout(800);
  assert(/stimmt nicht/.test(await page.textContent("#pwChangeForm")), "Falsches altes Passwort nicht erkannt");
  await page.fill("#pwOld", USERS.anna);
  await page.click('#pwChangeForm button[type="submit"]');
  await page.waitForTimeout(1200);
  assert(/Passwort geändert/.test(await page.textContent("#pwChangeForm")), await page.textContent("#pwChangeForm"));
  // bleibt angemeldet; neues Passwort funktioniert
  assert((await api(page, "me")).status === 200, "Nach Änderung abgemeldet");
  assert(
    (await api(page, "login", "POST", { name: "anna", pw: "neues-passwort-9" })).status === 200,
    "Neues Passwort geht nicht",
  );
  // zurücksetzen für andere Tests
  assert((await api(page, "account/password", "POST", { old: "neues-passwort-9", pw: USERS.anna })).status === 200);
  await page.context().close();
});

test("Passwort vergessen mit Rücksetz-Code vom Admin", async () => {
  const admin = await newPage();
  const users = (await api(admin, "admin/users")).body.users;
  const ben = users.find((u) => u.name === "ben");
  const r = await api(admin, "admin/users/" + ben.id + "/reset-code", "POST", {});
  assert(r.status === 200 && /^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(r.body.code), "Code: " + JSON.stringify(r.body));
  await admin.context().close();

  const page = await newPage({ user: null });
  await page.click("#forgotLink");
  assert(await page.isVisible("#resetForm"), "Rücksetzformular nicht sichtbar");
  // falscher Code
  await page.fill("#resetName", "anna");
  await page.fill("#resetCode", "AAAA-BBBB");
  await page.fill("#resetPw", "ganz-neu-123");
  await page.click('#resetForm button[type="submit"]');
  await page.waitForTimeout(800);
  assert(/stimmt nicht/.test(await page.textContent("#resetForm")), "Falscher Code nicht abgelehnt");
  await page.context().close();
});

test("Rücksetz-Code setzt Passwort, meldet an und ist danach verbraucht", async () => {
  // ben ist seit dem ersten Test gesperrt, daher hier mit anna
  const admin = await newPage();
  const users = (await api(admin, "admin/users")).body.users;
  const anna = users.find((u) => u.name === "anna");
  const { code } = (await api(admin, "admin/users/" + anna.id + "/reset-code", "POST", {})).body;
  await admin.context().close();

  const page = await newPage({ user: null });
  await page.click("#forgotLink");
  await page.fill("#resetName", "anna");
  await page.fill("#resetCode", code.toLowerCase().replace("-", " "));
  await page.fill("#resetPw", "zurueckgesetzt-1");
  await page.click('#resetForm button[type="submit"]');
  await page.waitForSelector("#app:not([hidden])", { timeout: 8000 });
  // Code ist danach verbraucht
  const again = await api(page, "password-reset", "POST", { name: "anna", code, pw: "noch-einmal-12" });
  assert(again.status === 400, "Code zweimal verwendbar: " + again.status);
  // ohne Anmeldung kein Code
  const anon = await newPage({ user: null });
  assert((await api(anon, "admin/users/1/reset-code", "POST", {})).status === 401, "Ohne Anmeldung möglich");
  await anon.context().close();
  // Passwort für andere Tests zurücksetzen
  assert((await api(page, "account/password", "POST", { old: "zurueckgesetzt-1", pw: USERS.anna })).status === 200);
  await page.context().close();
});
