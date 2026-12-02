(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const root = $("vT");
  if (!root || root.dataset.hwReady) return;
  root.dataset.hwReady = "1";

  /* ---------- Stammdaten ---------- */
  const CHARS = [..."abcdefghijklmnopqrstuvwxyzäöüßABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789.,!?-:;()\"'/+=%"];
  const BASE = [..."abcdefghijklmnopqrstuvwxyzäöüß"];
  const PAD_ASPECT = 900 / 420,
    PAD_BASE = 0.72,
    PAD_MID = 0.43,
    PAD_TOP = 0.16;
  // connected: Schreibschrift, Wörter werden am Stück geschrieben, damit Verbindungen erhalten bleiben
  const FONTS = [
    { id: "personal", name: "Meine eigene Handschrift", family: "", group: "Deine Handschrift" },
    {
      id: "edu-tas",
      name: "Schreibschrift",
      family: "Edu TAS Beginner",
      group: "Natürlich & schulisch",
      connected: true,
    },
    { id: "kalam", name: "Natürlich", family: "Kalam", group: "Natürlich & schulisch" },
    { id: "patrick", name: "Schulschrift", family: "Patrick Hand", group: "Natürlich & schulisch" },
    { id: "edu-nsw", name: "Grundschrift", family: "Edu NSW ACT Foundation", group: "Natürlich & schulisch" },
    { id: "edu-sa", name: "Lernschrift", family: "Edu SA Beginner", group: "Natürlich & schulisch" },
    { id: "schoolbell", name: "Schulheft", family: "Schoolbell", group: "Natürlich & schulisch" },
    { id: "coming", name: "Einfach", family: "Coming Soon", group: "Natürlich & schulisch" },
    { id: "handlee", name: "Sauber", family: "Handlee", group: "Natürlich & schulisch" },
    { id: "shortstack", name: "Runde Schulschrift", family: "Short Stack", group: "Natürlich & schulisch" },
    { id: "patricksc", name: "Druckbuchstaben", family: "Patrick Hand SC", group: "Natürlich & schulisch" },
    { id: "caveat", name: "Locker", family: "Caveat", group: "Locker & verspielt" },
    { id: "indie", name: "Verspielt", family: "Indie Flower", group: "Locker & verspielt" },
    { id: "gloria", name: "Fröhlich", family: "Gloria Hallelujah", group: "Locker & verspielt" },
    { id: "architects", name: "Skizzenhaft", family: "Architects Daughter", group: "Locker & verspielt" },
    { id: "shadows", name: "Leicht", family: "Shadows Into Light", group: "Locker & verspielt" },
    { id: "shadows2", name: "Leicht II", family: "Shadows Into Light Two", group: "Locker & verspielt" },
    { id: "gochi", name: "Rund", family: "Gochi Hand", group: "Locker & verspielt" },
    { id: "neucha", name: "Markant", family: "Neucha", group: "Locker & verspielt" },
    { id: "comic", name: "Comic", family: "Comic Neue", group: "Locker & verspielt" },
    { id: "caveatbrush", name: "Pinsel", family: "Caveat Brush", group: "Locker & verspielt" },
    { id: "nanum", name: "Füllerstrich", family: "Nanum Pen Script", group: "Locker & verspielt" },
    { id: "justanother", name: "Schmale Notizschrift", family: "Just Another Hand", group: "Locker & verspielt" },
    { id: "reenie", name: "Schmal", family: "Reenie Beanie", group: "Locker & verspielt" },
    { id: "rocksalt", name: "Kräftig", family: "Rock Salt", group: "Locker & verspielt" },
    { id: "sedgwick", name: "Unregelmäßig", family: "Sedgwick Ave", group: "Locker & verspielt" },
    { id: "homemade", name: "Persönlich", family: "Homemade Apple", group: "Schwungvoll & elegant", connected: true },
    { id: "nothing", name: "Fein", family: "Nothing You Could Do", group: "Schwungvoll & elegant", connected: true },
    { id: "marck", name: "Elegant", family: "Marck Script", group: "Schwungvoll & elegant", connected: true },
    {
      id: "labelle",
      name: "Feine Schreibschrift",
      family: "La Belle Aurore",
      group: "Schwungvoll & elegant",
      connected: true,
    },
    { id: "zeyada", name: "Schwungvoll", family: "Zeyada", group: "Schwungvoll & elegant", connected: true },
  ];
  const FONT = Object.fromEntries(FONTS.map((f) => [f.id, f]));
  const PENS = [
    { id: "fueller", name: "Füller", sub: "Königsblau", color: "#1f3fa3", alpha: 0.93, grain: 0.04 },
    { id: "kuli", name: "Kugelschreiber", sub: "Blau", color: "#1c2f7a", alpha: 0.97, grain: 0.12 },
    { id: "schwarz", name: "Fineliner", sub: "Schwarz", color: "#1b1b1f", alpha: 0.96, grain: 0.03 },
    { id: "bleistift", name: "Bleistift", sub: "HB", color: "#4b4b52", alpha: 0.82, grain: 0.38 },
    { id: "rot", name: "Korrektur", sub: "Rot", color: "#b42318", alpha: 0.95, grain: 0.05 },
    { id: "gruen", name: "Fineliner", sub: "Grün", color: "#17663f", alpha: 0.95, grain: 0.04 },
  ];
  const PEN = Object.fromEntries(PENS.map((p) => [p.id, p]));
  // DIN A4 bei 1400 px Breite: 6,667 px pro mm
  const W = 1400,
    H = 1980,
    MM = W / 210;
  const PAPERS = {
    ruled: { pitch: 8 * MM, lines: true },
    wide: { pitch: 10 * MM, lines: true },
    grid: { pitch: 10 * MM, grid: 5 * MM },
    dots: { pitch: 10 * MM, grid: 5 * MM },
    blank: { pitch: 9 * MM },
    // Grundschul-Lineatur: Ober-, Mittel-, Grund- und Unterlinie, Mittelband 4 mm
    school: { pitch: 17 * MM, band: 4 * MM },
  };

  /* ---------- Zustand ---------- */
  const SKEY = "sp-hw-settings-v2";
  const S = {
    text: "",
    font: "edu-tas",
    size: 100,
    weight: 1,
    slant: 0,
    pen: "fueller",
    paper: "ruled",
    margin: true,
    date: false,
    mess: 45,
    gap: 1,
    hyphen: false,
    texture: false,
    connect: true,
    seed: 1 + Math.floor(Math.random() * 1e6),
  };
  try {
    Object.assign(S, JSON.parse(localStorage.getItem(SKEY) || "{}"));
  } catch (e) {}
  if (!FONT[S.font]) S.font = "edu-tas";
  if (!PEN[S.pen]) S.pen = "fueller";
  if (!PAPERS[S.paper]) S.paper = "ruled";
  const persist = () => {
    try {
      localStorage.setItem(SKEY, JSON.stringify(S));
    } catch (e) {}
  };
  let pages = [],
    pageIndex = 0;
  const samples = () =>
    typeof spvHandwriting !== "undefined" && spvHandwriting && typeof spvHandwriting === "object" ? spvHandwriting : {};
  const favorites = () =>
    typeof spvhAccountFontFavorites !== "undefined" && Array.isArray(spvhAccountFontFavorites)
      ? spvhAccountFontFavorites
      : [];

  /* ---------- Hilfsfunktionen ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const jit = (r, amt) => (r() - 0.5) * 2 * amt;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function saveBlob(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(a.href);
    }, 4000);
  }
  function notify(msg, type) {
    if (typeof window.spToast === "function") window.spToast(msg, type);
  }
  function variantsOf(ch) {
    const st = samples()[ch];
    if (!st || typeof st !== "object") return [];
    const list = Array.isArray(st.variants) ? st.variants : Array.isArray(st.paths) ? [st] : [];
    return list.filter((v) => v && Array.isArray(v.paths) && v.paths.some((p) => Array.isArray(p) && p.length > 1));
  }
  // Versehentliche Tipper (winzige Punkte) würden einen Buchstaben verbreitern und als Punkt neben ihm erscheinen.
  // Nur Zeichen mit echten Punkten oder Strichen (i, j, ä, ö, ü, ! ? : ; . , usw.) behalten kleine Striche.
  const DOTTED = new Set([..."ijäöüÄÖÜ!?:;.,\"'=%()/+-"]);
  function mainPaths(ch, paths, asp) {
    if (DOTTED.has(ch) || !Array.isArray(paths)) return paths;
    const size = (p) => {
      if (!Array.isArray(p) || !p.length) return 0;
      let a = 1 / 0,
        b = -1 / 0,
        c = 1 / 0,
        d = -1 / 0;
      for (const q of p) {
        if (!Array.isArray(q)) continue;
        a = Math.min(a, q[0]);
        b = Math.max(b, q[0]);
        c = Math.min(c, q[1]);
        d = Math.max(d, q[1]);
      }
      return Math.hypot((b - a) * asp, d - c);
    };
    const keep = paths.filter((p) => size(p) >= 0.05);
    return keep.length ? keep : paths;
  }
  async function persistAccount() {
    // Speichert alle Lerndaten vollständig, damit nichts (z. B. Favoriten) verloren geht.
    if (typeof spvEnsure === "function") spvEnsure();
    await api("learning-data", "PUT", {
      notes: sp2Notes,
      exams: sp2Exams,
      cards: sp2Cards,
      decks: spvDecks,
      folders: spvFolders,
      studySessions: spvSessions,
      handwriting: samples(),
      handwritingFavorites: favorites(),
    });
  }
  function normalizeText(t) {
    return String(t || "")
      .replace(/\r/g, "")
      .replace(/[‘’‚′]/g, "'")
      .replace(/[“”„«»″]/g, '"')
      .replace(/[–—−]/g, "-")
      .replace(/…/g, "...")
      .replace(/[  \t]/g, " ")
      .replace(/[​﻿]/g, "");
  }

  /* ---------- Schrift-Metriken ---------- */
  const metricCache = {};
  const mctx = document.createElement("canvas").getContext("2d");
  function fontMetrics(family) {
    if (metricCache[family]) return metricCache[family];
    mctx.font = '100px "' + family + '"';
    const x = mctx.measureText("x"),
      H_ = mctx.measureText("H");
    const m = {
      xh: Math.max(20, x.actualBoundingBoxAscent || 50),
      cap: Math.max(30, H_.actualBoundingBoxAscent || 70),
    };
    if (!document.fonts || document.fonts.check('100px "' + family + '"')) metricCache[family] = m;
    return m;
  }
  const FONT_CSS = "/fonts/handwriting.css";
  let cssReady = null;
  function loadFontCss() {
    if (cssReady) return cssReady;
    cssReady = new Promise((res) => {
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = FONT_CSS;
      l.id = "hwFontsCss";
      l.onload = () => res();
      l.onerror = () => res();
      document.head.append(l);
      setTimeout(res, 4000);
    });
    return cssReady;
  }
  // Prüfen, ob eine Schrift ein Zeichen wirklich enthält (sonst springt der Browser auf eine Ersatzschrift)
  const glyphCacheFont = {};
  function hasGlyph(family, ch) {
    const k = family + "\u0000" + ch;
    if (k in glyphCacheFont) return glyphCacheFont[k];
    mctx.font = '40px "' + family + '",monospace';
    const a = mctx.measureText(ch).width;
    mctx.font = '40px "' + family + '",serif';
    const b = mctx.measureText(ch).width;
    const ok = Math.abs(a - b) < 0.01;
    if (!document.fonts || document.fonts.check('40px "' + family + '"')) glyphCacheFont[k] = ok;
    return ok;
  }
  const UMLAUT = { ä: "a", ö: "o", ü: "u", Ä: "A", Ö: "O", Ü: "U" };
  function mapChars(family, word) {
    return [...word].map((ch) => {
      if (!ch.trim() || hasGlyph(family, ch)) return { t: ch };
      const base = UMLAUT[ch];
      if (base && hasGlyph(family, base)) return { t: base, dots: true };
      if (ch === "ß" && hasGlyph(family, "s")) return { t: ch, fb: true };
      return { t: ch, fb: true };
    });
  }
  async function ensureFont(family) {
    if (!family || !document.fonts) return;
    await loadFontCss();
    try {
      await document.fonts.load('64px "' + family + '"');
    } catch (e) {}
  }

  /* ---------- Layout ---------- */
  // Große Schrift: auf Linienpapier jede 2. bzw. 3. Linie nutzen, damit nichts über mehrere Linien läuft
  const lineMult = () =>
    S.paper === "blank" || S.paper === "school" ? 1 : Math.max(Number(S.gap) || 1, Math.ceil(S.size / 140));
  // Schriftgröße; auf der Grundschul-Lineatur passt sich die Schrift den Linien an
  const sizeFactor = () => (S.paper === "school" ? 1 : S.size / 100);
  function geometry() {
    const paper = PAPERS[S.paper],
      pitch = S.paper === "blank" ? (paper.pitch * S.size) / 100 : paper.pitch;
    const left = S.margin ? Math.round(25 * MM) : Math.round(15 * MM),
      right = Math.round(12 * MM);
    // Grundlinien so legen, dass sie auf Papierlinien liegen
    const first =
      S.paper === "grid" || S.paper === "dots"
        ? paper.grid * Math.ceil((22 * MM) / paper.grid) + paper.grid * 1
        : Math.round(22 * MM);
    const mult = lineMult(),
      rules = [];
    for (let y = first; y < H - 15 * MM; y += pitch) rules.push(y);
    const baselines = rules.filter((y, i) => i % mult === 0);
    // x-Höhe (Höhe von a, e, n …) und maximale Großbuchstabenhöhe
    const xh = paper.band ? paper.band : pitch * 0.3,
      capMax = paper.band ? paper.band * 2.05 : pitch * 0.74;
    return { pitch, left, right, baselines, rules, mult, xh, capMax, school: !!paper.band, avail: W - left - right };
  }
  function parseBlocks(text) {
    const out = [];
    for (const raw of normalizeText(text).split("\n")) {
      let line = raw.replace(/\s+$/, "");
      let kind = "p",
        indent = 0;
      if (/^\s*#{1,3}\s+/.test(line)) {
        kind = "h";
        line = line.replace(/^\s*#{1,3}\s+/, "");
      } else if (/^\s*[-*•]\s+/.test(line)) {
        kind = "li";
        line = line.replace(/^\s*[-*•]\s+/, "");
      } else if (/^\s*\d{1,3}[.)]\s+/.test(line)) {
        kind = "ol";
        indent = 0;
      }
      out.push({ kind, text: line.trim() });
    }
    return out;
  }

  /* Schreibwerkzeug: liefert Funktionen zum Messen und Zeichnen eines Wortes */
  function makeWriter(g) {
    const font = FONT[S.font];
    const size = sizeFactor();
    if (font.id !== "personal") {
      const m = fontMetrics(font.family);
      // x-Höhe auf ~30 % des Linienabstands normieren, Großbuchstaben dürfen 72 % nicht überschreiten
      let fs = (100 * (g.xh * size)) / m.xh;
      fs = Math.min(fs, (100 * (g.capMax * Math.max(1, size))) / m.cap);
      mctx.font = fs + 'px "' + font.family + '"';
      const sp = mctx.measureText(" ").width;
      const fbm = fontMetrics("Kalam"),
        fbFs = fs * (m.xh / fbm.xh);
      // Schreibschrift: Wortbreite am Stück (Verbindungen); Druckschrift: Summe der Einzelbuchstaben (ohne Ligaturen)
      const measure = (w, scale = 1) => {
        const items = mapChars(font.family, w);
        if (font.connected && !items.some((i) => i.fb)) {
          mctx.font = fs * scale + 'px "' + font.family + '"';
          return mctx.measureText(items.map((i) => i.t).join("")).width;
        }
        let x = 0;
        for (const it of items) {
          mctx.font = it.fb ? fbFs * scale + 'px "Kalam"' : fs * scale + 'px "' + font.family + '"';
          x += mctx.measureText(it.t).width;
        }
        return x;
      };
      return { kind: "font", font, fs, fbFs, measure, space: Math.max(sp * (font.connected ? 1.35 : 1.15), fs * 0.26) };
    }
    // eigene Handschrift: Einheit = Höhe der Schreibfläche
    const unit = (g.xh * size) / (PAD_BASE - PAD_MID);
    const fbFamily = "Kalam",
      fm = fontMetrics(fbFamily),
      fbFs = (100 * (g.xh * size)) / fm.xh;
    const glyphCache = {};
    function glyphs(ch) {
      if (glyphCache[ch]) return glyphCache[ch];
      const vs = variantsOf(ch)
        .map((v) => {
          const asp = Number(v.aspect) || PAD_ASPECT;
          const paths = mainPaths(ch, v.paths, asp);
          const pts = paths.flat().filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
          if (!pts.length) return null;
          const minX = Math.min(...pts.map((p) => p[0])),
            maxX = Math.max(...pts.map((p) => p[0]));
          return {
            paths,
            minX,
            width: Math.max(0.006, maxX - minX) * asp * unit,
            asp,
            baseline: Number.isFinite(v.baseline) ? v.baseline : PAD_BASE,
            sw: Number(v.strokeWidth) || 3,
          };
        })
        .filter(Boolean);
      return (glyphCache[ch] = vs);
    }
    const gap = unit * 0.045;
    return {
      kind: "own",
      unit,
      glyphs,
      fbFamily,
      fbFs,
      gap,
      space: unit * 0.2,
      measure: (w, scale = 1) => {
        let x = 0;
        for (const ch of w) {
          const v = glyphs(ch);
          if (v.length) {
            x += (v.reduce((s, g) => s + g.width, 0) / v.length) * scale + gap;
          } else {
            mctx.font = fbFs * scale + 'px "' + fbFamily + '"';
            x += mctx.measureText(ch).width;
          }
        }
        return x;
      },
    };
  }

  /* Einfache deutsche Silbentrennung nach Lautregeln – ohne Wörterbuch, daher bei
     zusammengesetzten Wörtern nicht immer richtig (deshalb standardmäßig aus).
     - Doppellaute (ei, au, eu, äu, ie, ai) und ch, ck, sch, ph, qu bleiben zusammen
     - zwischen Vokalen: vor dem letzten Konsonanten trennen (Ta-fel, Kin-der, Zu-cker),
       erlaubte Silbenanfänge bleiben zusammen (Ta-blet, Mi-kro, Sauer-stoff)
     - bekannte Vorsilben werden abgetrennt (aus-, auf-, ver-, über- …)
     Liefert Trennstellen (Zeichenindex) mit mindestens 2 Zeichen links und 3 rechts. */
  const ONSETS2 = new Set(["bl", "br", "pl", "pr", "kl", "kr", "gl", "gr", "fl", "fr", "tr", "dr", "kn", "zw"]);
  const ONSETS3 = new Set(["str", "spr", "spl"]);
  const PREFIXES = [
    "haus",
    "aus",
    "auf",
    "ein",
    "über",
    "unter",
    "durch",
    "rück",
    "vor",
    "ver",
    "zer",
    "ent",
    "nach",
    "bei",
    "weg",
  ];
  function hyphenPoints(word) {
    const m = word.match(/^([^A-Za-zÄÖÜäöüß]*)([A-Za-zÄÖÜäöüß]{5,})([^A-Za-zÄÖÜäöüß]*)$/);
    if (!m) return [];
    const pre = m[1].length,
      lw = m[2].toLowerCase();
    const isV = (c) => "aeiouäöüy".includes(c);
    const units = [];
    for (let i = 0; i < lw.length; ) {
      const three = lw.slice(i, i + 3),
        two = lw.slice(i, i + 2);
      if (three === "sch") (units.push({ v: false, i, t: three }), (i += 3));
      else if (["ch", "ck", "ph", "th", "qu"].includes(two)) (units.push({ v: false, i, t: two }), (i += 2));
      else if (["ei", "au", "eu", "äu", "ie", "ai"].includes(two)) (units.push({ v: true, i, t: two }), (i += 2));
      else (units.push({ v: isV(lw[i]), i, t: lw[i] }), i++);
    }
    const pts = new Set();
    // Vorsilben
    let prefixEnd = 0;
    for (const p of PREFIXES)
      if (lw.startsWith(p) && lw.length - p.length >= 4) {
        pts.add(p.length);
        prefixEnd = p.length;
        break;
      }
    for (let k = 1; k < units.length; k++) {
      if (!units[k - 1].v || units[k].v) continue;
      let j = k;
      while (j < units.length && !units[j].v) j++;
      if (j >= units.length) break;
      const cons = units.slice(k, j);
      // Silbenanfang so lang wie erlaubt
      let take = 1;
      const tail = (n) =>
        cons
          .slice(-n)
          .map((u) => u.t)
          .join("");
      if (cons.length >= 3 && ONSETS3.has(tail(3))) take = 3;
      else if (cons.length >= 3 && tail(2) === "st") take = 2;
      else if (cons.length >= 2 && ONSETS2.has(tail(2))) take = 2;
      const at = cons[cons.length - take].i;
      // nicht innerhalb oder direkt neben einer erkannten Vorsilbe trennen
      if (prefixEnd && Math.abs(at - prefixEnd) <= 1) continue;
      if (at >= 2 && lw.length - at >= 3) pts.add(at);
    }
    return [...pts].sort((a, b) => a - b).map((i) => pre + i);
  }
  function layout(blocks, g, wr) {
    const lines = []; // {words:[string], indent, kind, bulletFirst, para}
    const space = wr.space;
    let para = 0;
    for (const b of blocks) {
      if (!b.text) {
        lines.push({ words: [], kind: "blank" });
        continue;
      }
      para++;
      const scale = b.kind === "h" ? 1.12 : 1;
      const indent = b.kind === "li" ? wr.measure("– ") + space * 0.6 : 0;
      let cur = [],
        curW = 0,
        first = true;
      const avail = () => g.avail - indent;
      const push = () => {
        lines.push({ words: cur, kind: b.kind, indent, bullet: b.kind === "li" && first, scale, para });
        cur = [];
        curW = 0;
        first = false;
      };
      for (let word of b.text.split(/ +/).filter(Boolean)) {
        let w = wr.measure(word, scale);
        while (w > avail()) {
          // sehr lange Wörter trennen
          let cut = word.length - 1;
          while (cut > 1 && wr.measure(word.slice(0, cut) + "-", scale) > avail() - (cur.length ? curW + space : 0))
            cut--;
          if (cur.length && cut <= 2) {
            push();
            continue;
          }
          cur.push(word.slice(0, cut) + "-");
          curW += wr.measure(word.slice(0, cut) + "-", scale);
          push();
          word = word.slice(cut);
          w = wr.measure(word, scale);
        }
        // Silbentrennung, wenn sonst eine große Lücke am Zeilenende bliebe
        while (S.hyphen && cur.length && curW + space + w > avail()) {
          const rest = avail() - curW - space;
          if (rest < avail() * 0.12) break;
          const cut = hyphenPoints(word)
            .reverse()
            .find((i) => wr.measure(word.slice(0, i) + "-", scale) <= rest);
          if (!cut) break;
          cur.push(word.slice(0, cut) + "-");
          push();
          word = word.slice(cut);
          w = wr.measure(word, scale);
        }
        if (cur.length && curW + space + w > avail()) push();
        curW += (cur.length ? space : 0) + w;
        cur.push(word);
      }
      if (cur.length) push();
    }
    while (lines.length && lines[lines.length - 1].kind === "blank") lines.pop();
    return lines;
  }

  /* ---------- Zeichnen ---------- */
  function drawPaper(c, g) {
    c.fillStyle = "#fffefa";
    c.fillRect(0, 0, W, H);
    c.save();
    c.lineWidth = 1.4;
    if (S.texture) {
      // leichte Papierstruktur
      if (!paperPattern) {
        const n = document.createElement("canvas");
        n.width = n.height = 200;
        const pg = n.getContext("2d"),
          img = pg.createImageData(200, 200),
          rr = rng(7);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = 120 + rr() * 80;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = rr() * 16;
        }
        pg.putImageData(img, 0, 0);
        paperPattern = c.createPattern(n, "repeat");
      }
      c.save();
      c.fillStyle = paperPattern;
      c.fillRect(0, 0, W, H);
      c.restore();
    }
    if (g.school) {
      const band = PAPERS.school.band;
      for (const y of g.rules) {
        // Mittelband leicht farbig, Grundlinie kräftiger
        c.fillStyle = "rgba(120,160,210,.08)";
        c.fillRect(0, y - band, W, band);
        [
          [y - 2 * band, "#c3d3e6", 1.1],
          [y - band, "#c3d3e6", 1.1],
          [y, "#8fb0d6", 1.6],
          [y + band, "#c3d3e6", 1.1],
        ].forEach(([ly, col, lw]) => {
          c.strokeStyle = col;
          c.lineWidth = lw;
          c.beginPath();
          c.moveTo(0, ly);
          c.lineTo(W, ly);
          c.stroke();
        });
      }
    }
    if (S.paper === "ruled" || S.paper === "wide") {
      c.strokeStyle = "#b9cbe0";
      for (const y of g.rules) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(W, y);
        c.stroke();
      }
    }
    if (S.paper === "grid") {
      c.strokeStyle = "#c9d7e6";
      c.lineWidth = 1.1;
      const p = PAPERS.grid.grid;
      for (let x = (W % p) / 2; x < W; x += p) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, H);
        c.stroke();
      }
      for (let y = 0; y < H; y += p) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(W, y);
        c.stroke();
      }
    }
    if (S.paper === "dots") {
      c.fillStyle = "#b5c3d3";
      const p = PAPERS.dots.grid;
      for (let y = p; y < H; y += p)
        for (let x = (W % p) / 2; x < W; x += p) {
          c.beginPath();
          c.arc(x, y, 1.7, 0, Math.PI * 2);
          c.fill();
        }
    }
    if (S.margin) {
      c.strokeStyle = "#e29a9a";
      c.lineWidth = 1.6;
      const x = g.left - 4 * MM;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }
    c.restore();
  }
  function inkStyle(c, pen, alpha) {
    c.fillStyle = pen.color;
    c.strokeStyle = pen.color;
    c.globalAlpha = alpha;
    c.lineCap = "round";
    c.lineJoin = "round";
  }

  function drawWordFont(c, wr, word, x, y, r, mess, pen, scale) {
    const f = wr.font,
      k = scale * (1 + jit(r, 0.035 * mess)),
      fs = wr.fs * k,
      fbFs = wr.fbFs * k;
    const weight = [0, 0.012, 0.028, 0.045, 0.065][S.weight] * fs;
    const items = mapChars(f.family, word),
      hasFb = items.some((i) => i.fb);
    const setFont = (fb) => {
      c.font = (fb ? fbFs : fs) + 'px "' + (fb ? "Kalam" : f.family) + '"';
    };
    c.textBaseline = "alphabetic";
    const slant = -Math.tan(((S.slant + jit(r, 1.6 * mess)) * Math.PI) / 180);
    const fill = (t, tx, ty) => {
      c.fillText(t, tx, ty);
      if (weight > 0) {
        c.lineWidth = weight;
        c.strokeText(t, tx, ty);
      }
    };
    const xh = (fontMetrics(f.family).xh / 100) * fs;
    const dots = (cx, w) => {
      const rr = Math.max(1.6, fs * 0.032 + weight * 0.4);
      [-1, 1].forEach((sg) => {
        c.beginPath();
        c.arc(cx + w / 2 + sg * w * 0.2, -xh - fs * 0.13, rr, 0, Math.PI * 2);
        c.fill();
      });
    };
    c.save();
    c.translate(x, y + jit(r, 0.035 * mess * wr.fs));
    c.rotate(jit(r, 0.012 * mess));
    c.transform(1, 0, slant, 1, 0, 0);
    if (f.connected && !hasFb) {
      // Schreibschrift am Stück, damit die Verbindungen erhalten bleiben
      setFont(false);
      const txt = items.map((i) => i.t).join("");
      fill(txt, 0, 0);
      let pre = "";
      for (const it of items) {
        if (it.dots) {
          const px = c.measureText(pre).width,
            w = c.measureText(it.t).width;
          dots(px, w);
        }
        pre += it.t;
      }
    } else {
      // Buchstaben einzeln setzen, Unterschneidung über Präfixbreiten erhalten
      // Einzelbreiten addieren – so entstehen keine Überlappungen durch Ligaturen (z. B. „ff“)
      let pos = 0;
      for (const it of items) {
        setFont(it.fb);
        const w = c.measureText(it.t).width;
        c.save();
        c.translate(pos, jit(r, 0.03 * mess * fs));
        c.rotate(jit(r, 0.045 * mess));
        const sc = 1 + jit(r, 0.045 * mess);
        c.scale(sc, sc);
        c.globalAlpha = pen.alpha * (1 - r() * 0.12 * mess);
        fill(it.t, 0, 0);
        if (it.dots) dots(0, w);
        c.restore();
        pos += w + jit(r, 0.018 * mess * fs);
      }
    }
    c.restore();
  }
  const CONNECTABLE = /^[a-zäöüß]$/;
  function drawWordOwn(c, wr, word, x, y, r, mess, pen, scale, last) {
    let cx = x;
    const slantBase = (S.slant * Math.PI) / 180,
      tanS = Math.tan(slantBase);
    let prevExit = null,
      prevCh = "";
    for (const ch of word) {
      const vs = wr.glyphs(ch);
      if (!vs.length) {
        prevExit = null;
        // Ersatzschrift für fehlende Zeichen
        const fs = wr.fbFs * scale;
        c.save();
        c.font = fs + 'px "' + wr.fbFamily + '"';
        c.textBaseline = "alphabetic";
        c.translate(cx, y);
        c.transform(1, 0, -Math.tan(slantBase), 1, 0, 0);
        c.fillText(ch, 0, 0);
        c.restore();
        mctx.font = fs + 'px "' + wr.fbFamily + '"';
        cx += mctx.measureText(ch).width;
        continue;
      }
      let k = Math.floor(r() * vs.length);
      if (vs.length > 1 && last[ch] === k) k = (k + 1) % vs.length;
      last[ch] = k;
      const g = vs[k],
        u = wr.unit * scale * (1 + jit(r, 0.05 * mess)),
        wf = 1 + jit(r, 0.04 * mess),
        gy = y + jit(r, 0.025 * mess * wr.unit);
      // Verbindungsstrich vom Ende des vorigen zum Anfang dieses Buchstabens (wie Schreibschrift)
      const xhPx = (PAD_BASE - PAD_MID) * u;
      const pts = g.paths.flat().map((p) => [(p[0] - g.minX) * g.asp * wf * u, (p[1] - g.baseline) * u]);
      const low = pts.filter((p) => p[1] >= -xhPx * 0.75);
      const abs = (p) => [cx + p[0] - tanS * p[1], gy + p[1]];
      const entry = low.length ? abs(low.reduce((a, b) => (b[0] < a[0] ? b : a))) : null;
      if (S.connect && prevExit && entry && CONNECTABLE.test(prevCh) && CONNECTABLE.test(ch)) {
        c.save();
        c.lineCap = "round";
        c.lineWidth = (1.9 + S.weight * 0.75) * 0.85 * Math.pow(S.size / 100, S.size > 100 ? 0.65 : 0.5);
        c.beginPath();
        c.moveTo(prevExit[0], prevExit[1]);
        const mx = (prevExit[0] + entry[0]) / 2,
          my = Math.max(prevExit[1], entry[1]) + xhPx * 0.12;
        c.quadraticCurveTo(mx, my, entry[0], entry[1]);
        c.stroke();
        c.restore();
      }
      prevExit = low.length ? abs(low.reduce((a, b) => (b[0] > a[0] ? b : a))) : null;
      prevCh = ch;
      c.save();
      c.translate(cx, gy);
      c.rotate(jit(r, 0.05 * mess));
      c.transform(1, 0, -Math.tan(slantBase), 1, 0, 0);
      // Punkte in Pixel umrechnen, damit die Strichstärke unverzerrt bleibt
      // realistische Stiftbreite (~0,35–0,8 mm), leicht abhängig von der beim Zeichnen gewählten Dicke
      c.lineWidth =
        (1.9 + S.weight * 0.75) *
        Math.pow(clamp(g.sw / 3, 0.4, 2.6), 0.35) *
        (1 + jit(r, 0.1 * mess)) *
        Math.pow(S.size / 100, S.size > 100 ? 0.65 : 0.5);
      for (const path of g.paths) {
        if (!Array.isArray(path) || path.length < 2) continue;
        c.beginPath();
        const P = path.map((p) => [(p[0] - g.minX) * g.asp * wf * u, (p[1] - g.baseline) * u]);
        c.moveTo(P[0][0], P[0][1]);
        for (let i = 1; i < P.length - 1; i++) {
          const mx = (P[i][0] + P[i + 1][0]) / 2,
            my = (P[i][1] + P[i + 1][1]) / 2;
          c.quadraticCurveTo(P[i][0], P[i][1], mx, my);
        }
        c.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
        c.stroke();
      }
      c.restore();
      cx += g.width * scale * wf + wr.gap * (1 + jit(r, 0.35 * mess));
    }
  }
  let grainPattern = null,
    paperPattern = null;
  function grain(c, amount) {
    if (amount <= 0) return;
    if (!grainPattern) {
      const n = document.createElement("canvas");
      n.width = n.height = 160;
      const g = n.getContext("2d"),
        img = g.createImageData(160, 160),
        rr = rng(42);
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i + 3] = Math.pow(rr(), 2.2) * 255;
      }
      g.putImageData(img, 0, 0);
      grainPattern = c.createPattern(n, "repeat");
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "destination-out";
    c.globalAlpha = amount;
    c.fillStyle = grainPattern;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.restore();
  }
  // Rechteck um alle sichtbaren Pixel (für saubere Einzelbilder ohne Leerrand)
  function trimCanvas(src, pad = 6) {
    const w = src.width,
      h = src.height,
      d = src.getContext("2d").getImageData(0, 0, w, h).data;
    let x0 = w,
      y0 = h,
      x1 = -1,
      y1 = -1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (d[(y * w + x) * 4 + 3] > 8) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 < 0) return null;
    x0 = Math.max(0, x0 - pad);
    y0 = Math.max(0, y0 - pad);
    x1 = Math.min(w - 1, x1 + pad);
    y1 = Math.min(h - 1, y1 + pad);
    const out = document.createElement("canvas");
    out.width = x1 - x0 + 1;
    out.height = y1 - y0 + 1;
    out.getContext("2d").drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return { canvas: out, x: x0, y: y0 };
  }

  // collect = true: liefert statt der Vorschau die einzelnen Zeilen und Seiten ohne Papier (für den Export)
  async function render(collect = false) {
    const text = $("hwText").value;
    updateCount();
    const stage = $("hwStage");
    if (!text.trim()) {
      pages = [];
      pageIndex = 0;
      stage.querySelectorAll("canvas").forEach((x) => x.remove());
      $("hwEmpty").hidden = false;
      updatePager();
      setStatus("");
      return false;
    }
    const font = FONT[S.font];
    await ensureFont(font.id === "personal" ? "Kalam" : font.family);
    const g = geometry(),
      wr = makeWriter(g),
      pen = PEN[S.pen],
      mess = S.mess / 100;
    const blocks = parseBlocks(text);
    if (S.date) {
      const d = new Date().toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
      blocks.unshift({ kind: "date", text: d }, { kind: "p", text: "" });
    }
    const lines = layout(blocks, g, wr);
    const per = Math.max(1, g.baselines.length),
      count = Math.min(60, Math.max(1, Math.ceil(lines.length / per)));
    const r = rng(S.seed),
      last = {},
      sz = Math.max(1, S.size / 100);
    let missing = new Set();
    if (font.id === "personal")
      for (const ch of normalizeText(text)) if (ch.trim() && !variantsOf(ch).length) missing.add(ch);
    const out = [],
      pieces = [],
      inks = [];
    // Jede Zeile wird auf einer eigenen, transparenten Leinwand gezeichnet und dann auf die Seite gesetzt.
    // So lassen sich Zeilen einzeln exportieren, ohne dass Nachbarzeilen hineinragen.
    const lineUp = Math.ceil(Math.max(g.capMax * Math.max(1, sizeFactor()) * 1.45, g.pitch * 0.9)),
      lineDown = Math.ceil(g.xh * sizeFactor() * 1.3 + g.pitch * 0.25),
      lineCanvas = document.createElement("canvas");
    lineCanvas.width = W;
    lineCanvas.height = lineUp + lineDown + 1;
    const lc = lineCanvas.getContext("2d");
    for (let p = 0; p < count; p++) {
      const page = document.createElement("canvas");
      page.width = W;
      page.height = H;
      const pc = page.getContext("2d");
      drawPaper(pc, g);
      const ink = document.createElement("canvas");
      ink.width = W;
      ink.height = H;
      const inkCtx = ink.getContext("2d");
      const c = lc;
      const slice = lines.slice(p * per, (p + 1) * per);
      slice.forEach((ln, i) => {
        const base = g.baselines[i];
        if (!ln.words.length) return;
        // ganzzahlige Verschiebung, damit das Bild beim Aufsetzen auf die Seite nicht unscharf wird
        const oy = Math.floor(base - lineUp);
        lc.setTransform(1, 0, 0, 1, 0, 0);
        lc.clearRect(0, 0, lineCanvas.width, lineCanvas.height);
        lc.setTransform(1, 0, 0, 1, 0, -oy);
        inkStyle(lc, pen, pen.alpha);
        const lineDy = jit(r, 0.04 * mess * g.pitch),
          slope = jit(r, 0.006 * mess);
        let x = g.left + ln.indent + jit(r, 1.2 * MM * mess);
        const scale = ln.scale || 1;
        if (ln.kind === "date") {
          x = W - g.right - wr.measure(ln.words.join(" "));
        }
        if (ln.bullet) {
          c.save();
          c.globalAlpha = pen.alpha;
          const bx = g.left + jit(r, 0.8 * MM * mess);
          if (wr.kind === "font") drawWordFont(c, wr, "–", bx, base + lineDy, r, mess, pen, 1);
          else {
            c.lineWidth = 2.6 * Math.sqrt(sz);
            c.beginPath();
            c.moveTo(bx, base - g.pitch * 0.17 * sz);
            c.lineTo(bx + g.pitch * 0.28 * sz, base - g.pitch * 0.18 * sz + jit(r, 2));
            c.stroke();
          }
          c.restore();
        }
        const startX = x;
        ln.words.forEach((w, wi) => {
          const y = base + lineDy + (x - g.left) * slope;
          c.globalAlpha = pen.alpha * (1 - r() * 0.1 * mess);
          if (wr.kind === "font") drawWordFont(c, wr, w, x, y, r, mess, pen, scale);
          else drawWordOwn(c, wr, w, x, y, r, mess, pen, scale, last);
          x += wr.measure(w, scale) + wr.space * (1 + jit(r, 0.25 * mess));
        });
        if (ln.kind === "h") {
          // Überschrift unterstreichen – leicht wellig wie mit Lineal-freier Hand
          c.save();
          c.globalAlpha = pen.alpha * 0.9;
          c.lineWidth = 2.2 + S.weight * 0.6;
          c.beginPath();
          const uy = base + g.pitch * 0.14 * sz;
          c.moveTo(startX - 4, uy + jit(r, 1.5));
          const steps = 6;
          for (let s = 1; s <= steps; s++) {
            const xx = startX - 4 + ((x - startX) * s) / steps;
            c.lineTo(xx, uy + (xx - startX) * slope + jit(r, 1.2 * mess + 0.3));
          }
          c.stroke();
          c.restore();
        }
        grain(lc, pen.grain);
        inkCtx.drawImage(lineCanvas, 0, oy);
        if (collect) {
          const t = trimCanvas(lineCanvas);
          if (t) pieces.push({ page: p, para: ln.para, kind: ln.kind, canvas: t.canvas, x: t.x, y: t.y + oy });
        }
      });
      pc.globalCompositeOperation = "multiply";
      pc.drawImage(ink, 0, 0);
      pc.globalCompositeOperation = "source-over";
      if (collect) inks.push(ink);
      page.setAttribute("aria-label", "DIN-A4-Seite " + (p + 1));
      page.className = "hw-page";
      out.push(page);
    }
    if (collect) return { pieces, inks, pageCount: count };
    pages = out;
    pageIndex = Math.min(pageIndex, pages.length - 1);
    stage.querySelectorAll("canvas").forEach((x) => x.remove());
    $("hwEmpty").hidden = true;
    pages.forEach((pg, i) => {
      pg.hidden = i !== pageIndex;
      stage.append(pg);
    });
    updatePager();
    let msg =
      count +
      " DIN-A4-Seite" +
      (count === 1 ? "" : "n") +
      " · " +
      (font.id === "personal" ? "deine Handschrift" : font.family) +
      " · " +
      pen.name +
      " (" +
      pen.sub +
      ")";
    if (missing.size)
      msg += ". Ersatzschrift für: " + [...missing].slice(0, 24).join(" ") + (missing.size > 24 ? " …" : "");
    setStatus(msg);
    return true;
  }
  function setStatus(t) {
    $("hwStatus").textContent = t;
  }
  function updatePager() {
    const n = pages.length;
    $("hwPageInfo").textContent = n ? "Seite " + (pageIndex + 1) + " von " + n : "Keine Seite";
    $("hwPrev").disabled = pageIndex <= 0;
    $("hwNext").disabled = pageIndex >= n - 1;
    ["hwPng", "hwPdf", "hwPrint", "hwShare", "hwPieces"].forEach((id) => ($(id).disabled = !n));
  }
  function showPage(i) {
    if (!pages.length) return;
    pageIndex = clamp(i, 0, pages.length - 1);
    pages.forEach((p, k) => (p.hidden = k !== pageIndex));
    updatePager();
  }
  let timer = 0;
  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      render().catch((e) => setStatus("Vorschau konnte nicht erstellt werden: " + ((e && e.message) || e)));
    }, delay ?? 280);
  }
  function updateCount() {
    const t = $("hwText").value;
    const words = (t.match(/\S+/g) || []).length;
    $("hwCount").textContent = t.length.toLocaleString("de-DE") + " Zeichen · " + words + " Wörter";
  }

  /* ---------- Export ---------- */
  function buildPdf(list) {
    const enc = new TextEncoder(),
      chunks = [],
      offs = [];
    let len = 0;
    const push = (u) => {
        chunks.push(u);
        len += u.length;
      },
      str = (s) => push(enc.encode(s));
    str("%PDF-1.4\n");
    push(new Uint8Array([37, 226, 227, 207, 211, 10]));
    const n = list.length,
      kids = [];
    for (let i = 0; i < n; i++) kids.push(3 + 3 * i + " 0 R");
    const obj = (id, body) => {
      offs[id] = len;
      str(id + " 0 obj\n" + body + "\nendobj\n");
    };
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + n + " >>");
    list.forEach((p, i) => {
      const pid = 3 + 3 * i,
        cid = 4 + 3 * i,
        iid = 5 + 3 * i,
        PW = 595.28,
        PH = 841.89,
        content = "q " + PW + " 0 0 " + PH + " 0 0 cm /Im0 Do Q";
      obj(
        pid,
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " +
          PW +
          " " +
          PH +
          "] /Resources << /XObject << /Im0 " +
          iid +
          " 0 R >> >> /Contents " +
          cid +
          " 0 R >>",
      );
      obj(cid, "<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream");
      offs[iid] = len;
      str(
        iid +
          " 0 obj\n<< /Type /XObject /Subtype /Image /Width " +
          p.w +
          " /Height " +
          p.h +
          " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
          p.bytes.length +
          " >>\nstream\n",
      );
      push(p.bytes);
      str("\nendstream\nendobj\n");
    });
    const xref = len,
      total = 3 + 3 * n;
    let x = "xref\n0 " + total + "\n0000000000 65535 f \n";
    for (let id = 1; id < total; id++) x += String(offs[id]).padStart(10, "0") + " 00000 n \n";
    str(x + "trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
    const out = new Uint8Array(len);
    let o = 0;
    chunks.forEach((c) => {
      out.set(c, o);
      o += c.length;
    });
    return out;
  }
  const fileBase = () => {
    const first =
      normalizeText($("hwText").value)
        .split("\n")
        .find((l) => l.trim()) || "";
    return spSafeFileName(first.replace(/^#+\s*/, ""), "handschrift").toLowerCase();
  };
  async function ready() {
    await render();
    if (!pages.length) {
      notify("Gib zuerst einen Text ein.", "warn");
      return false;
    }
    return true;
  }
  // Minimales ZIP (ohne Kompression – PNG ist bereits komprimiert)
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function buildZip(files) {
    const enc = new TextEncoder(),
      parts = [],
      central = [];
    let offset = 0;
    const le = (n, b) => {
      const a = new Uint8Array(b);
      for (let i = 0; i < b; i++) a[i] = (n >>> (8 * i)) & 0xff;
      return a;
    };
    const d = new Date(),
      time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const f of files) {
      const name = enc.encode(f.name),
        crc = crc32(f.bytes),
        size = f.bytes.length;
      const common = [
        le(20, 2),
        le(0x0800, 2),
        le(0, 2),
        le(time, 2),
        le(date, 2),
        le(crc, 4),
        le(size, 4),
        le(size, 4),
        le(name.length, 2),
      ];
      const local = [le(0x04034b50, 4), ...common, le(0, 2), name, f.bytes];
      central.push([
        le(0x02014b50, 4),
        le(20, 2),
        ...common,
        le(0, 2),
        le(0, 2),
        le(0, 2),
        le(0, 2),
        le(0, 4),
        le(offset, 4),
        name,
      ]);
      local.forEach((p) => parts.push(p));
      offset += local.reduce((s, p) => s + p.length, 0);
    }
    const cdStart = offset;
    let cdSize = 0;
    central.flat().forEach((p) => {
      parts.push(p);
      cdSize += p.length;
    });
    parts.push(
      le(0x06054b50, 4),
      le(0, 2),
      le(0, 2),
      le(files.length, 2),
      le(files.length, 2),
      le(cdSize, 4),
      le(cdStart, 4),
      le(0, 2),
    );
    return new Blob(parts, { type: "application/zip" });
  }
  $("hwPng").onclick = async () => {
    if (!(await ready())) return;
    if (pages.length === 1) {
      saveBlob(await new Promise((r) => pages[0].toBlob(r, "image/png")), fileBase() + ".png");
    } else {
      const files = [];
      for (let i = 0; i < pages.length; i++) {
        const b = await new Promise((r) => pages[i].toBlob(r, "image/png"));
        files.push({
          name: fileBase() + "-seite-" + String(i + 1).padStart(2, "0") + ".png",
          bytes: new Uint8Array(await b.arrayBuffer()),
        });
      }
      saveBlob(buildZip(files), fileBase() + ".zip");
    }
    notify(pages.length + " Bild" + (pages.length === 1 ? "" : "er") + " gespeichert.", "ok");
  };
  async function makePdf() {
    const list = [];
    for (const c of pages) {
      const b = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.92));
      list.push({ bytes: new Uint8Array(await b.arrayBuffer()), w: c.width, h: c.height });
    }
    return { blob: new Blob([buildPdf(list)], { type: "application/pdf" }), count: list.length };
  }
  $("hwPdf").onclick = async () => {
    try {
      if (!(await ready())) return;
      const { blob, count } = await makePdf();
      saveBlob(blob, fileBase() + ".pdf");
      notify("PDF mit " + count + " Seite" + (count === 1 ? "" : "n") + " gespeichert.", "ok");
    } catch (e) {
      notify("PDF-Export fehlgeschlagen: " + (e.message || e), "error");
    }
  };

  /* ---------- Export für GoodNotes & andere Notiz-Apps ---------- */
  // Teilen-Menü (iPad/iPhone/Android): PDF direkt an GoodNotes, Dateien o. Ä. übergeben
  $("hwShare").onclick = async () => {
    try {
      if (!(await ready())) return;
      const { blob, count } = await makePdf(),
        name = fileBase() + ".pdf",
        file = new File([blob], name, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: name });
          return;
        } catch (e) {
          if (e && e.name === "AbortError") return;
        }
      }
      saveBlob(blob, name);
      notify(
        "Dieser Browser kann nicht direkt teilen. Das PDF (" +
          count +
          " Seite" +
          (count === 1 ? "" : "n") +
          ") wurde gespeichert – in GoodNotes über „+“ → „Importieren“ öffnen.",
        "info",
        { duration: 9000 },
      );
    } catch (e) {
      notify("Teilen fehlgeschlagen: " + (e.message || e), "error");
    }
  };
  const canvasPng = (c) => new Promise((r) => c.toBlob(r, "image/png"));
  const pad3 = (n) => String(n).padStart(3, "0");
  // Transparente PNGs: ganze Seiten ohne Papier, Absätze oder einzelne Zeilen (jeweils zugeschnitten)
  $("hwPieces").onclick = async () => {
    const btn = $("hwPieces"),
      mode = $("hwPieceMode").value;
    btn.disabled = true;
    try {
      await ready();
      if (!pages.length) return;
      const res = await render(true);
      if (!res || !res.pieces) throw new Error("Es gibt noch nichts zu exportieren.");
      if (res.pageCount > 20) throw new Error("Der Text ist für diesen Export zu lang (mehr als 20 Seiten).");
      const base = fileBase(),
        files = [];
      const add = async (name, canvas) =>
        files.push({ name, bytes: new Uint8Array(await (await canvasPng(canvas)).arrayBuffer()) });
      if (mode === "page") {
        for (let i = 0; i < res.inks.length; i++) await add(base + "-seite-" + pad3(i + 1) + ".png", res.inks[i]);
      } else if (mode === "line") {
        for (let i = 0; i < res.pieces.length; i++)
          await add(base + "-zeile-" + pad3(i + 1) + ".png", res.pieces[i].canvas);
      } else {
        const groups = new Map();
        res.pieces.forEach((p) => {
          const key = p.page + ":" + p.para;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(p);
        });
        let n = 0;
        for (const list of groups.values()) {
          const x0 = Math.min(...list.map((p) => p.x)),
            y0 = Math.min(...list.map((p) => p.y)),
            x1 = Math.max(...list.map((p) => p.x + p.canvas.width)),
            y1 = Math.max(...list.map((p) => p.y + p.canvas.height));
          const c = document.createElement("canvas");
          c.width = x1 - x0;
          c.height = y1 - y0;
          const cx = c.getContext("2d");
          list.forEach((p) => cx.drawImage(p.canvas, p.x - x0, p.y - y0));
          await add(base + "-absatz-" + pad3(++n) + ".png", c);
        }
      }
      if (!files.length) throw new Error("Es wurden keine Teile gefunden.");
      saveBlob(
        files.length === 1 ? new Blob([files[0].bytes], { type: "image/png" }) : buildZip(files),
        files.length === 1 ? files[0].name : base + "-teile.zip",
      );
      notify(files.length + " transparente" + (files.length === 1 ? "s Bild" : " Bilder") + " gespeichert.", "ok");
    } catch (e) {
      notify("Export fehlgeschlagen: " + (e.message || e), "error");
    } finally {
      btn.disabled = false;
    }
  };
  $("hwPrint").onclick = async () => {
    if (!(await ready())) return;
    let area = $("hwPrintArea");
    if (!area) {
      area = document.createElement("div");
      area.id = "hwPrintArea";
      document.body.append(area);
    }
    area.replaceChildren(
      ...pages.map((p) => {
        const i = new Image();
        i.src = p.toDataURL("image/jpeg", 0.92);
        i.alt = "";
        return i;
      }),
    );
    document.body.classList.add("hw-printing");
    const done = () => {
      document.body.classList.remove("hw-printing");
      area.replaceChildren();
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    await Promise.all([...area.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
    window.print();
    setTimeout(done, 1500);
  };
  $("hwPrev").onclick = () => showPage(pageIndex - 1);
  $("hwNext").onclick = () => showPage(pageIndex + 1);

  /* ---------- Bedienelemente Generator ---------- */
  const fontSel = $("hwFont");
  function fillFontSelect() {
    const favs = favorites(),
      cur = S.font;
    fontSel.replaceChildren();
    const add = (label, list) => {
      if (!list.length) return;
      const og = document.createElement("optgroup");
      og.label = label;
      list.forEach((f) => {
        const o = document.createElement("option");
        o.value = f.id;
        o.textContent = (favs.includes(f.id) ? "★ " : "") + (f.family ? f.name + " – " + f.family : f.name);
        og.append(o);
      });
      fontSel.append(og);
    };
    add(
      "Favoriten",
      FONTS.filter((f) => favs.includes(f.id)),
    );
    [...new Set(FONTS.map((f) => f.group))].forEach((gr) =>
      add(
        gr,
        FONTS.filter((f) => f.group === gr && !favs.includes(f.id)),
      ),
    );
    fontSel.value = cur;
    updateFav();
  }
  function updateFav() {
    const on = favorites().includes(S.font);
    const b = $("hwFav");
    b.textContent = on ? "★" : "☆";
    b.setAttribute("aria-pressed", String(on));
    b.title = on ? "Aus Favoriten entfernen" : "Zu Favoriten hinzufügen";
  }
  async function toggleFav(id) {
    const list = favorites().slice();
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1);
    else list.push(id);
    spvhAccountFontFavorites = list;
    fillFontSelect();
    renderFonts();
    try {
      await persistAccount();
      notify(i >= 0 ? "Aus Favoriten entfernt." : "Als Favorit gespeichert.", "ok");
    } catch (e) {
      notify("Favorit konnte nicht gespeichert werden: " + e.message, "error");
    }
  }
  $("hwFav").onclick = () => toggleFav(S.font);
  fontSel.onchange = () => {
    S.font = fontSel.value;
    persist();
    updateFav();
    schedule(0);
  };
  const pensRoot = $("hwPens");
  PENS.forEach((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "hw-pen";
    b.setAttribute("role", "radio");
    b.dataset.pen = p.id;
    b.innerHTML = '<span class="hw-pen-dot"></span><span><strong></strong><small></small></span>';
    b.querySelector(".hw-pen-dot").style.background = p.color;
    b.querySelector("strong").textContent = p.name;
    b.querySelector("small").textContent = p.sub;
    b.onclick = () => {
      S.pen = p.id;
      persist();
      syncPens();
      schedule(0);
    };
    pensRoot.append(b);
  });
  function syncPens() {
    pensRoot
      .querySelectorAll(".hw-pen")
      .forEach((b) => b.setAttribute("aria-checked", String(b.dataset.pen === S.pen)));
  }
  const WEIGHTS = ["fein", "normal", "kräftig", "fett", "sehr fett"];
  function messLabel(v) {
    return v < 10 ? "aus" : v < 30 ? "gering" : v < 60 ? "mittel" : v < 85 ? "stark" : "sehr stark";
  }
  const ranges = {
    hwSize: ["size", (v) => v + " %" + (lineMult() > 1 ? " · jede " + lineMult() + ". Linie" : "")],
    hwWeight: ["weight", (v) => WEIGHTS[v]],
    hwSlant: ["slant", (v) => (v > 0 ? "+" : "") + v + "°"],
    hwMess: ["mess", messLabel],
  };
  Object.entries(ranges).forEach(([id, [key, fmt]]) => {
    const el = $(id);
    el.value = S[key];
    $(id + "Out").textContent = fmt(Number(el.value));
    el.oninput = () => {
      S[key] = Number(el.value);
      $(id + "Out").textContent = fmt(S[key]);
      persist();
      schedule(120);
    };
  });
  $("hwPaper").value = S.paper;
  $("hwPaper").onchange = (e) => {
    S.paper = e.target.value;
    persist();
    $("hwSizeOut").textContent = ranges.hwSize[1](S.size);
    schedule(0);
  };
  $("hwMargin").checked = S.margin;
  $("hwMargin").onchange = (e) => {
    S.margin = e.target.checked;
    persist();
    schedule(0);
  };
  [
    ["hwHyphen", "hyphen"],
    ["hwTexture", "texture"],
    ["hwConnect", "connect"],
  ].forEach(([id, key]) => {
    $(id).checked = !!S[key];
    $(id).onchange = (e) => {
      S[key] = e.target.checked;
      persist();
      schedule(0);
    };
  });
  $("hwGap").value = String(S.gap || 1);
  $("hwGap").onchange = (e) => {
    S.gap = Number(e.target.value) || 1;
    persist();
    $("hwSizeOut").textContent = ranges.hwSize[1](S.size);
    schedule(0);
  };
  $("hwDate").checked = S.date;
  $("hwDate").onchange = (e) => {
    S.date = e.target.checked;
    persist();
    schedule(0);
  };
  $("hwShuffle").onclick = () => {
    S.seed = 1 + Math.floor(Math.random() * 1e6);
    persist();
    schedule(0);
  };
  const ta = $("hwText");
  ta.value = S.text || "";
  ta.addEventListener("input", () => {
    S.text = ta.value.slice(0, 12000);
    persist();
    updateCount();
    schedule();
  });
  $("hwClearText").onclick = () => {
    if (ta.value && !confirm("Text wirklich leeren?")) return;
    ta.value = "";
    S.text = "";
    persist();
    schedule(0);
    ta.focus();
  };
  $("hwImport").onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > 500000) {
      notify("Die Datei ist größer als 500 KB.", "error");
      return;
    }
    ta.value = (await f.text()).slice(0, 12000);
    S.text = ta.value;
    persist();
    schedule(0);
    notify("„" + f.name + "“ geladen.", "ok");
  };
  const noteSel = $("hwFromNote");
  function fillNotes() {
    const list = typeof sp2Notes !== "undefined" && Array.isArray(sp2Notes) ? sp2Notes : [];
    noteSel.replaceChildren(new Option(list.length ? "Aus dem Schulheft …" : "Schulheft ist leer", ""));
    list
      .slice()
      .sort((a, b) => (b.created || 0) - (a.created || 0))
      .slice(0, 80)
      .forEach((n) =>
        noteSel.append(new Option((n.subject ? n.subject + " · " : "") + (n.title || "Ohne Titel"), n.id)),
      );
  }
  noteSel.onfocus = fillNotes;
  noteSel.onpointerdown = fillNotes;
  noteSel.onchange = () => {
    const list = typeof sp2Notes !== "undefined" && Array.isArray(sp2Notes) ? sp2Notes : [];
    const n = list.find((x) => x.id === noteSel.value);
    noteSel.value = "";
    if (!n) return;
    if (ta.value.trim() && !confirm("Aktuellen Text durch den Hefteintrag ersetzen?")) return;
    ta.value = ("# " + (n.title || "Hefteintrag") + "\n" + (n.body || "")).slice(0, 12000);
    S.text = ta.value;
    persist();
    schedule(0);
  };

  /* ---------- Tabs ---------- */
  const tabs = { hwTabGen: "hwPaneGen", hwTabFonts: "hwPaneFonts", hwTabOwn: "hwPaneOwn" };
  function showTab(id) {
    Object.entries(tabs).forEach(([t, p]) => {
      $(t).setAttribute("aria-selected", String(t === id));
      $(p).hidden = t !== id;
    });
    if (id === "hwTabFonts") renderFonts();
    if (id === "hwTabOwn") {
      renderChars();
      redrawPad();
    }
    if (id === "hwTabGen") schedule(0);
  }
  Object.keys(tabs).forEach((t) => {
    $(t).onclick = () => showTab(t);
  });
  $("vT").addEventListener("keydown", (e) => {
    const keys = Object.keys(tabs),
      i = keys.indexOf(e.target.id);
    if (i < 0) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const n = keys[(i + (e.key === "ArrowRight" ? 1 : keys.length - 1)) % keys.length];
      $(n).focus();
      showTab(n);
    }
  });

  /* ---------- Schriften entdecken ---------- */
  const groupSel = $("hwFontGroup");
  [...new Set(FONTS.map((f) => f.group))].forEach((g) => groupSel.append(new Option(g, g)));
  function renderFonts() {
    const q = $("hwFontSearch").value.trim().toLowerCase(),
      gr = groupSel.value,
      favOnly = $("hwFavOnly").checked,
      favs = favorites(),
      sample = $("hwFontSample").value || "Lernen macht Spaß!";
    const list = FONTS.filter(
      (f) =>
        f.id !== "personal" &&
        (!gr || f.group === gr) &&
        (!favOnly || favs.includes(f.id)) &&
        (!q || (f.name + " " + f.family + " " + f.group).toLowerCase().includes(q)),
    );
    $("hwFontCount").textContent = list.length + " Handschrift" + (list.length === 1 ? "" : "en");
    const grid = $("hwFontGrid");
    grid.replaceChildren();
    if (!list.length) {
      const p = document.createElement("p");
      p.className = "hw-hint";
      p.textContent = "Keine passenden Schriften gefunden.";
      grid.append(p);
      return;
    }
    list.forEach((f) => {
      const card = document.createElement("article");
      card.className = "hw-font-card" + (f.id === S.font ? " is-active" : "");
      const head = document.createElement("div");
      head.className = "hw-font-head";
      const t = document.createElement("div");
      t.innerHTML = "<strong></strong><small></small>";
      t.querySelector("strong").textContent = f.name;
      t.querySelector("small").textContent = f.family + (f.connected ? " · verbunden" : "");
      const star = document.createElement("button");
      star.type = "button";
      star.className = "hw-star";
      const on = favs.includes(f.id);
      star.textContent = on ? "★" : "☆";
      star.setAttribute("aria-pressed", String(on));
      star.setAttribute("aria-label", (on ? "Aus Favoriten entfernen: " : "Zu Favoriten: ") + f.name);
      star.onclick = () => toggleFav(f.id);
      head.append(t, star);
      const s = document.createElement("p");
      s.className = "hw-font-sample";
      s.style.fontFamily = '"' + f.family + '",cursive';
      s.textContent = sample;
      const use = document.createElement("button");
      use.type = "button";
      use.className = "btn " + (f.id === S.font ? "" : "ghost ") + "sm";
      use.textContent = f.id === S.font ? "Ausgewählt" : "Verwenden";
      use.onclick = () => {
        S.font = f.id;
        persist();
        fillFontSelect();
        showTab("hwTabGen");
      };
      card.append(head, s, use);
      grid.append(card);
    });
  }
  ["hwFontSearch", "hwFontSample"].forEach((id) => $(id).addEventListener("input", renderFonts));
  ["hwFontGroup", "hwFavOnly"].forEach((id) => $(id).addEventListener("change", renderFonts));

  /* ---------- Eigene Handschrift aufnehmen ---------- */
  const pad = $("hwPad"),
    pctx = pad.getContext("2d");
  let cur = CHARS.find((ch) => !variantsOf(ch).length) || "a",
    strokes = [],
    active = null;
  function redrawPad() {
    const w = pad.width,
      h = pad.height;
    pctx.clearRect(0, 0, w, h);
    pctx.fillStyle = "#fff";
    pctx.fillRect(0, 0, w, h);
    pctx.save();
    pctx.lineWidth = 2;
    pctx.strokeStyle = "#dbe4ef";
    pctx.beginPath();
    pctx.moveTo(0, h * PAD_TOP);
    pctx.lineTo(w, h * PAD_TOP);
    pctx.stroke();
    pctx.setLineDash([10, 8]);
    pctx.beginPath();
    pctx.moveTo(0, h * PAD_MID);
    pctx.lineTo(w, h * PAD_MID);
    pctx.stroke();
    pctx.setLineDash([]);
    pctx.strokeStyle = "#3b82d6";
    pctx.lineWidth = 3;
    pctx.beginPath();
    pctx.moveTo(0, h * PAD_BASE);
    pctx.lineTo(w, h * PAD_BASE);
    pctx.stroke();
    if ($("hwGhost").checked) {
      const fm = fontMetrics("Kalam"),
        fs = (100 * (h * (PAD_BASE - PAD_MID))) / fm.xh;
      pctx.font = fs + 'px "Kalam"';
      pctx.fillStyle = "#e3e8ef";
      pctx.textAlign = "center";
      pctx.fillText(cur, w / 2, h * PAD_BASE);
    }
    pctx.restore();
    pctx.strokeStyle = "#17171c";
    pctx.fillStyle = "#17171c";
    pctx.lineWidth = Number($("hwPen").value) * 2.5;
    pctx.lineCap = "round";
    pctx.lineJoin = "round";
    for (const st of strokes) {
      if (st.length < 2) {
        pctx.beginPath();
        pctx.arc(st[0][0] * w, st[0][1] * h, pctx.lineWidth / 2, 0, Math.PI * 2);
        pctx.fill();
        continue;
      }
      pctx.beginPath();
      pctx.moveTo(st[0][0] * w, st[0][1] * h);
      for (let i = 1; i < st.length; i++) pctx.lineTo(st[i][0] * w, st[i][1] * h);
      pctx.stroke();
    }
    $("hwCurChar").textContent = cur;
    $("hwVarCount").textContent = variantsOf(cur).length + "/3 Varianten";
  }
  const ppos = (e) => {
    const r = pad.getBoundingClientRect();
    return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)];
  };
  // Nur ein Zeiger zeichnet. Sobald ein Stift (z. B. Apple Pencil) benutzt wurde,
  // werden Fingerberührungen ignoriert – so stört die aufliegende Hand nicht.
  let activeId = null,
    penSeen = false;
  pad.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "pen") penSeen = true;
    if ((penSeen && e.pointerType === "touch") || activeId !== null) return;
    e.preventDefault();
    activeId = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    active = [ppos(e)];
    strokes.push(active);
    redrawPad();
  });
  pad.addEventListener("pointermove", (e) => {
    if (!active || e.pointerId !== activeId) return;
    const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    ev.forEach((x) => active.push(ppos(x)));
    redrawPad();
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((t) =>
    pad.addEventListener(t, (e) => {
      if (e.pointerId !== activeId) return;
      active = null;
      activeId = null;
    }),
  );
  $("hwUndo").onclick = () => {
    strokes.pop();
    redrawPad();
  };
  $("hwPadClear").onclick = () => {
    strokes = [];
    redrawPad();
  };
  $("hwGhost").onchange = redrawPad;
  $("hwPen").oninput = () => {
    $("hwPenOut").textContent = $("hwPen").value + " px";
    redrawPad();
  };
  function simplify(sts) {
    const D = 0.012;
    return sts
      .map((st) => {
        const q = (p) => [+p[0].toFixed(4), +p[1].toFixed(4)];
        if (st.length === 1) {
          const p = st[0];
          return [q(p), q([Math.min(1, p[0] + 0.004), p[1]])];
        }
        const o = [st[0]];
        for (let i = 1; i < st.length - 1; i++) {
          const l = o[o.length - 1];
          if (Math.hypot((st[i][0] - l[0]) * PAD_ASPECT, st[i][1] - l[1]) >= D) o.push(st[i]);
        }
        o.push(st[st.length - 1]);
        return o.slice(0, 500).map(q);
      })
      .slice(0, 80);
  }
  function ownStatus(t) {
    $("hwOwnStatus").textContent = t;
  }
  $("hwPadSave").onclick = async () => {
    if (!strokes.length) {
      ownStatus("Schreibe das Zeichen zuerst in das Feld.");
      return;
    }
    const all = samples();
    const vs = variantsOf(cur).map((v) => ({
      paths: v.paths,
      baseline: v.baseline ?? PAD_BASE,
      strokeWidth: v.strokeWidth || 3,
      aspect: v.aspect || PAD_ASPECT,
    }));
    vs.push({
      paths: mainPaths(cur, simplify(strokes), PAD_ASPECT),
      baseline: PAD_BASE,
      strokeWidth: Number($("hwPen").value),
      aspect: PAD_ASPECT,
    });
    while (vs.length > 3) vs.shift();
    all[cur] = { ...vs[0], variants: vs };
    spvHandwriting = all;
    const btn = $("hwPadSave");
    btn.disabled = true;
    ownStatus("Speichere …");
    try {
      await persistAccount();
      ownStatus("„" + cur + "“ gespeichert (" + vs.length + "/3 Varianten).");
      strokes = [];
      if (vs.length >= 1) {
        const next = CHARS.find((ch) => !variantsOf(ch).length);
        if (next) cur = next;
      }
    } catch (e) {
      ownStatus("Speichern fehlgeschlagen: " + e.message);
    } finally {
      btn.disabled = false;
    }
    redrawPad();
    renderChars();
  };
  $("hwCharDelete").onclick = async () => {
    if (!variantsOf(cur).length) return;
    if (!confirm("Alle Varianten von „" + cur + "“ löschen?")) return;
    const all = samples();
    delete all[cur];
    spvHandwriting = all;
    try {
      await persistAccount();
      ownStatus("„" + cur + "“ gelöscht.");
    } catch (e) {
      ownStatus("Löschen fehlgeschlagen: " + e.message);
    }
    redrawPad();
    renderChars();
  };
  $("hwDeleteAll").onclick = async () => {
    if (!confirm("Wirklich ALLE gespeicherten Schriftproben löschen? Das kann nicht rückgängig gemacht werden."))
      return;
    spvHandwriting = {};
    try {
      await persistAccount();
      ownStatus("Alle Schriftproben wurden gelöscht.");
    } catch (e) {
      ownStatus("Löschen fehlgeschlagen: " + e.message);
    }
    strokes = [];
    cur = "a";
    redrawPad();
    renderChars();
  };
  function renderChars() {
    const box = $("hwChars");
    box.replaceChildren();
    CHARS.forEach((ch) => {
      const n = variantsOf(ch).length,
        b = document.createElement("button");
      b.type = "button";
      b.className = "hw-char" + (n ? " has" : "") + (ch === cur ? " is-cur" : "");
      b.textContent = ch;
      b.title = ch + ": " + n + "/3 Varianten";
      if (n > 1) {
        const s = document.createElement("sup");
        s.textContent = n;
        b.append(s);
      }
      b.onclick = () => {
        cur = ch;
        strokes = [];
        redrawPad();
        renderChars();
      };
      box.append(b);
    });
    const base = BASE.filter((ch) => variantsOf(ch).length).length,
      total = CHARS.filter((ch) => variantsOf(ch).length).length;
    $("hwOwnCount").textContent = total + " von " + CHARS.length + " Zeichen";
    $("hwOwnMeter").style.width = Math.round((base / BASE.length) * 100) + "%";
    $("hwOwnBadge").textContent = base + "/30";
  }
  window.addEventListener("hashchange", () => {
    if (location.hash === "#text-zu-handschrift") {
      fillFontSelect();
      renderChars();
      schedule(0);
    }
  });

  /* ---------- Start ---------- */
  fillFontSelect();
  syncPens();
  updateCount();
  renderChars();
  redrawPad();
  const warm = () => {
    if (location.hash === "#text-zu-handschrift")
      loadFontCss()
        .then(() => ensureFont("Kalam"))
        .then(() => {
          Object.keys(metricCache).forEach((k) => delete metricCache[k]);
          redrawPad();
        });
  };
  warm();
  window.addEventListener("hashchange", warm);
  if (location.hash === "#text-zu-handschrift") schedule(400);
  // Kontodaten (Favoriten, Schriftproben) kommen asynchron – danach Auswahl aktualisieren
  setTimeout(() => {
    fillFontSelect();
    renderChars();
  }, 2500);
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(() => {
      Object.keys(metricCache).forEach((k) => delete metricCache[k]);
      redrawPad();
    });
  window.spHandwriting = { render: () => schedule(0) };
})();
