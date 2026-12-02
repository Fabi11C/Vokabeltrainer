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

// ---------- Export für GoodNotes ----------
function zipEntries(buf) {
  const out = [];
  let o = 0;
  while (buf.readUInt32LE(o) === 0x04034b50) {
    const size = buf.readUInt32LE(o + 18),
      nameLen = buf.readUInt16LE(o + 26),
      extra = buf.readUInt16LE(o + 28),
      name = buf.toString("utf8", o + 30, o + 30 + nameLen),
      start = o + 30 + nameLen + extra;
    out.push({ name, bytes: buf.subarray(start, start + size) });
    o = start + size;
  }
  return out;
}
const GN_TEXT =
  "# Titel\nErste Zeile des ersten Absatzes mit etwas mehr Text, damit sie umbricht und über zwei Zeilen geht.\n\nZweiter Absatz.\n- Punkt";
async function pngInfo(page, bytes) {
  return page.evaluate(async (b64) => {
    const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: "image/png" });
    const bmp = await createImageBitmap(blob);
    const c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    const g = c.getContext("2d");
    g.drawImage(bmp, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let ink = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 40) ink++;
    return { w: c.width, h: c.height, corner: d[3], ink };
  }, Buffer.from(bytes).toString("base64"));
}

test("GoodNotes: Zeilen einzeln als transparente PNGs", async () => {
  const page = await newPage();
  await go(page, "#text-zu-handschrift");
  await setOpt(page, { hwFont: "kalam", hwPaper: "ruled", hwGap: "1" });
  await page.fill("#hwText", GN_TEXT);
  await page.waitForTimeout(1500);
  await page.evaluate(() => (document.getElementById("hwGoodnotes").open = true));
  await page.selectOption("#hwPieceMode", "line");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#hwPieces")]);
  const files = zipEntries(fs.readFileSync(await dl.path()));
  assert(files.length >= 5, "Erwartet mind. 5 Zeilen, gefunden " + files.length);
  assert(
    files.every((f) => /-zeile-\d{3}\.png$/.test(f.name)),
    "Dateinamen: " + files.map((f) => f.name),
  );
  const infos = [];
  for (const f of files) infos.push(await pngInfo(page, f.bytes));
  assert(
    infos.every((i) => i.corner === 0),
    "Hintergrund ist nicht transparent",
  );
  assert(
    infos.every((i) => i.ink > 50),
    "Leeres Bild dabei",
  );
  assert(
    infos.every((i) => i.h < 140 && i.w <= 1400),
    "Zuschnitt zu groß: " + JSON.stringify(infos[0]),
  );
  assert(!page.errors.length, page.errors.join("; "));
  await page.context().close();
});

test("GoodNotes: Absätze einzeln und ganze Seite ohne Papier", async () => {
  const page = await newPage();
  await go(page, "#text-zu-handschrift");
  await setOpt(page, { hwFont: "kalam", hwPaper: "ruled" });
  await page.fill("#hwText", GN_TEXT);
  await page.waitForTimeout(1500);
  await page.click("#hwGoodnotes summary");
  await page.selectOption("#hwPieceMode", "para");
  let [dl] = await Promise.all([page.waitForEvent("download"), page.click("#hwPieces")]);
  const paras = zipEntries(fs.readFileSync(await dl.path()));
  assert(paras.length === 4, "Erwartet 4 Absätze (Titel, Absatz, Absatz, Punkt), gefunden " + paras.map((f) => f.name));
  const first = await pngInfo(page, paras[1].bytes);
  assert(first.h > 80, "Mehrzeiliger Absatz sollte höher sein: " + first.h);
  await page.selectOption("#hwPieceMode", "page");
  [dl] = await Promise.all([page.waitForEvent("download"), page.click("#hwPieces")]);
  const buf = fs.readFileSync(await dl.path());
  assert(dl.suggestedFilename().endsWith(".png"), "Eine Seite sollte direkt ein PNG sein: " + dl.suggestedFilename());
  const info = await pngInfo(page, buf);
  assert(info.w === 1400 && info.h === 1980 && info.corner === 0, "Seite ohne Papier: " + JSON.stringify(info));
  await page.context().close();
});

test("GoodNotes: Teilen übergibt das PDF an das Teilen-Menü", async () => {
  const page = await newPage();
  await page.addInitScript(() => {
    window.__shared = null;
    navigator.canShare = () => true;
    navigator.share = async (d) => {
      const f = d.files[0];
      window.__shared = {
        name: f.name,
        type: f.type,
        size: f.size,
        head: new TextDecoder().decode((await f.arrayBuffer()).slice(0, 5)),
      };
    };
  });
  await page.reload();
  await page.waitForSelector("#app:not([hidden])");
  await go(page, "#text-zu-handschrift");
  await page.fill("#hwText", "# Zum Teilen\nHallo GoodNotes.");
  await page.waitForTimeout(1500);
  await page.click("#hwShare");
  await page.waitForTimeout(1500);
  const shared = await page.evaluate(() => window.__shared);
  assert(
    shared && shared.type === "application/pdf" && shared.head === "%PDF-" && shared.name === "zum-teilen.pdf",
    "Geteilt: " + JSON.stringify(shared),
  );
  await page.context().close();
});

test("GoodNotes: ohne Teilen-Funktion wird das PDF gespeichert", async () => {
  const page = await newPage();
  await go(page, "#text-zu-handschrift");
  await page.fill("#hwText", "Hallo");
  await page.waitForTimeout(1500);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#hwShare")]);
  assert(dl.suggestedFilename() === "hallo.pdf", dl.suggestedFilename());
  assert(/GoodNotes/.test(await page.textContent(".toasts")), "Hinweis fehlt");
  await page.context().close();
});

test("Exportleiste enthält nur Knöpfe, keinen losen Text", async () => {
  const page = await newPage();
  await go(page, "#text-zu-handschrift");
  const stray = await page.evaluate(() =>
    [...document.querySelector(".hw-preview-bar .hw-row").childNodes]
      .filter((n) => n.nodeType === 3 && n.textContent.trim())
      .map((n) => n.textContent.trim()),
  );
  assert(!stray.length, "Loser Text in der Exportleiste: " + JSON.stringify(stray));
  await page.context().close();
});
