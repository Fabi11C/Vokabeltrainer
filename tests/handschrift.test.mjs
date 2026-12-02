// Text zu Handschrift: neue Optionen, eigene Handschrift, Export
import fs from "node:fs";
import { test, assert, newPage, go } from "./helpers.mjs";

const OUT = "test-results";
const TEXT =
  "# Fotosynthese\nPflanzen wandeln Lichtenergie, Wasser und Kohlenstoffdioxid in Traubenzucker und Sauerstoff um. Das geschieht in den Chloroplasten.\n- Ausgangsstoffe: Wasser\n- Produkte: Glucose";

async function setOpt(page, opts) {
  await page.evaluate((o) => {
    for (const [id, v] of Object.entries(o)) {
      const e = document.getElementById(id);
      if (e.type === "checkbox") e.checked = v;
      else e.value = v;
      e.dispatchEvent(new Event(e.type === "range" ? "input" : "change", { bubbles: true }));
    }
  }, opts);
  await page.waitForTimeout(1600);
}
async function snapshot(page, name) {
  fs.mkdirSync(OUT, { recursive: true });
  const d = await page.evaluate(() => document.querySelector("#hwStage canvas:not([hidden])").toDataURL());
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(d.split(",")[1], "base64"));
}

test("Handschrift: Grundschul-Lineatur, jede 2. Linie, Papierstruktur, Silbentrennung", async () => {
  const page = await newPage();
  await go(page, "#text-zu-handschrift");
  await page.fill("#hwText", TEXT);
  await setOpt(page, { hwFont: "kalam", hwPaper: "school" });
  assert((await page.textContent("#hwStatus")).includes("DIN-A4"), "Grundschul-Lineatur");
  await snapshot(page, "hw-school");
  await setOpt(page, { hwPaper: "ruled", hwGap: "2", hwTexture: true, hwHyphen: true });
  assert((await page.textContent("#hwSizeOut")).includes("jede 2. Linie"), "Zeilenabstand wird nicht angezeigt");
  await snapshot(page, "hw-gap2-texture");
  assert(!page.errors.length, page.errors.join("; "));
  await page.context().close();
});

test("Handschrift: mehrere Seiten als ZIP", async () => {
  const page = await newPage();
  await go(page, "#text-zu-handschrift");
  await setOpt(page, { hwFont: "patrick", hwPaper: "ruled", hwGap: "1" });
  await page.fill("#hwText", Array(45).fill("Eine Zeile mit etwas Text für mehrere Seiten.").join("\n"));
  await page.waitForTimeout(1800);
  assert(
    /von 2/.test(await page.textContent("#hwPageInfo")),
    "Erwartet 2 Seiten: " + (await page.textContent("#hwPageInfo")),
  );
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#hwPng")]);
  const buf = fs.readFileSync(await dl.path());
  assert(dl.suggestedFilename().endsWith(".zip"), "Dateiname " + dl.suggestedFilename());
  assert(buf.readUInt32LE(0) === 0x04034b50, "Kein ZIP");
  assert(buf.includes(Buffer.from("-seite-02.png")), "Seite 2 fehlt im ZIP");
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}/hw-pages.zip`, buf);
  await page.context().close();
});

test("Eigene Handschrift: Zeichnen, Speichern, verbundene Buchstaben", async () => {
  const page = await newPage();
  await go(page, "#text-zu-handschrift");
  await page.click("#hwTabOwn");
  const box = await page.locator("#hwPad").boundingBox();
  const P = (x, y) => [box.x + x * box.width, box.y + y * box.height];
  const stroke = async (pts) => {
    await page.mouse.move(...P(...pts[0]));
    await page.mouse.down();
    for (const q of pts.slice(1)) await page.mouse.move(...P(...q), { steps: 3 });
    await page.mouse.up();
  };
  const circle = (cx, cy, rx, ry) =>
    Array.from({ length: 22 }, (_, i) => [cx + rx * Math.cos(i * 0.3), cy + ry * Math.sin(i * 0.3)]);
  const shapes = {
    n: [
      [
        [0.44, 0.45],
        [0.44, 0.72],
      ],
      [
        [0.44, 0.5],
        [0.5, 0.44],
        [0.56, 0.5],
        [0.56, 0.72],
      ],
    ],
    o: [circle(0.5, 0.58, 0.06, 0.14)],
    e: [
      [
        [0.45, 0.58],
        [0.56, 0.57],
        [0.55, 0.48],
        [0.5, 0.44],
        [0.45, 0.5],
        [0.44, 0.6],
        [0.48, 0.7],
        [0.56, 0.7],
      ],
    ],
  };
  for (const [ch, sts] of Object.entries(shapes)) {
    await page
      .locator(".hw-char", { hasText: new RegExp("^" + ch + "$") })
      .first()
      .click();
    for (const st of sts) await stroke(st);
    await page.click("#hwPadSave");
    await page.waitForTimeout(700);
  }
  assert(/gespeichert/.test(await page.textContent("#hwOwnStatus")), await page.textContent("#hwOwnStatus"));
  await page.click("#hwTabGen");
  await setOpt(page, { hwFont: "personal", hwPaper: "ruled", hwConnect: true });
  await page.fill("#hwText", "neon one eon\nnonne");
  await page.waitForTimeout(1800);
  assert(/deine Handschrift/.test(await page.textContent("#hwStatus")), await page.textContent("#hwStatus"));
  await snapshot(page, "hw-own-connected");
  assert(!page.errors.length, page.errors.join("; "));
  await page.context().close();
});
