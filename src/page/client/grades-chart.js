// Notenverlauf: einzelne Noten als Punkte, gewichteter Schnitt als Linie (1 oben, 6 unten)
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const card = $("gradeChartCard"),
    root = $("gradeChart"),
    sel = $("gradeChartSubject");
  if (!card || typeof drawGrades !== "function") return;
  const NS = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs = {}) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const fmt = (n) => n.toLocaleString("de-DE", { maximumFractionDigits: 2 });
  const dateLabel = (d) => new Date(d + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" });

  function render() {
    const all = (typeof grades !== "undefined" && Array.isArray(grades) ? grades : []).filter((g) => g.grade_date);
    card.hidden = all.length < 2;
    if (card.hidden) return;
    const subjects = [...new Set(all.map((g) => g.subject))].sort((a, b) => a.localeCompare(b, "de"));
    const cur = sel.value;
    sel.replaceChildren(new Option("Alle Fächer", ""), ...subjects.map((s) => new Option(s, s)));
    sel.value = subjects.includes(cur) ? cur : "";
    const list = all
      .filter((g) => !sel.value || g.subject === sel.value)
      .sort((a, b) => a.grade_date.localeCompare(b.grade_date) || a.id - b.id);
    root.replaceChildren();
    if (!list.length) return;
    // laufender gewichteter Schnitt
    let sw = 0,
      sg = 0;
    const pts = list.map((g) => {
      const w = Number(g.weight) || 1;
      sw += w;
      sg += Number(g.grade) * w;
      return { g, avg: sg / sw };
    });
    const last = pts[pts.length - 1].avg;
    $("gradeChartSub").textContent =
      (sel.value || "Alle Fächer") +
      " · " +
      list.length +
      " Note" +
      (list.length === 1 ? "" : "n") +
      " · aktueller Schnitt " +
      fmt(last) +
      " · Punkte = einzelne Noten, Linie = Schnitt";

    const W = Math.max(320, root.clientWidth || 640),
      H = 240,
      m = { l: 34, r: 56, t: 14, b: 28 };
    const t0 = new Date(list[0].grade_date).getTime(),
      t1 = new Date(list[list.length - 1].grade_date).getTime();
    // gleiche Tage nebeneinander statt übereinander: Position nach Reihenfolge, wenn alles am selben Tag liegt
    const x = (i, g) =>
      m.l +
      (t1 > t0
        ? ((new Date(g.grade_date).getTime() - t0) / (t1 - t0)) * (W - m.l - m.r)
        : (i / Math.max(1, list.length - 1)) * (W - m.l - m.r));
    const y = (v) => m.t + ((v - 1) / 5) * (H - m.t - m.b);
    const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", height: H, role: "img" });
    s.setAttribute("aria-label", "Notenverlauf " + (sel.value || "alle Fächer") + ", aktueller Schnitt " + fmt(last));
    // Raster und Achse (1 oben = beste Note)
    for (let v = 1; v <= 6; v++) {
      s.append(svg("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: "gc-grid" }));
      const t = svg("text", { x: m.l - 10, y: y(v) + 4, class: "gc-axis", "text-anchor": "end" });
      t.textContent = v;
      s.append(t);
    }
    [0, pts.length - 1]
      .filter((v, i, a) => a.indexOf(v) === i)
      .forEach((i) => {
        const t = svg("text", { x: x(i, pts[i].g), y: H - 8, class: "gc-axis", "text-anchor": i ? "end" : "start" });
        t.textContent = dateLabel(pts[i].g.grade_date);
        s.append(t);
      });
    // Schnitt-Linie
    if (pts.length > 1)
      s.append(svg("polyline", { points: pts.map((p, i) => x(i, p.g) + "," + y(p.avg)).join(" "), class: "gc-line" }));
    // Beschriftung am Linienende
    const lx = x(pts.length - 1, pts[pts.length - 1].g),
      label = svg("text", { x: lx + 8, y: y(last) + 4, class: "gc-label" });
    label.textContent = "Ø " + fmt(last);
    s.append(label);
    // Einzelne Noten mit Tooltip
    const tip = document.createElement("div");
    tip.className = "gc-tip";
    tip.hidden = true;
    pts.forEach((p, i) => {
      const cx = x(i, p.g),
        cy = y(Number(p.g.grade));
      const gEl = svg("g", { class: "gc-pt", tabindex: "0" });
      gEl.append(svg("circle", { cx, cy, r: 14, class: "gc-hit" }), svg("circle", { cx, cy, r: 5, class: "gc-dot" }));
      const text =
        p.g.subject +
        ": " +
        fmt(Number(p.g.grade)) +
        " (" +
        (p.g.kind || "Note") +
        (Number(p.g.weight) > 1 ? ", " + p.g.weight + "-fach" : "") +
        ") · " +
        dateLabel(p.g.grade_date) +
        " · Schnitt danach " +
        fmt(p.avg);
      gEl.setAttribute("aria-label", text);
      const show = () => {
        tip.textContent = text;
        tip.hidden = false;
        const r = root.getBoundingClientRect(),
          scale = r.width / W;
        tip.style.left = Math.min(r.width - 10, Math.max(10, cx * scale)) + "px";
        tip.style.top = cy * scale - 10 + "px";
      };
      gEl.addEventListener("mouseenter", show);
      gEl.addEventListener("focus", show);
      gEl.addEventListener("mouseleave", () => (tip.hidden = true));
      gEl.addEventListener("blur", () => (tip.hidden = true));
      s.append(gEl);
    });
    root.append(s, tip);
  }
  const orig = drawGrades;
  drawGrades = function () {
    const r = orig.apply(this, arguments);
    try {
      render();
    } catch (e) {
      console.error(e);
    }
    return r;
  };
  sel.addEventListener("change", render);
  window.addEventListener("resize", () => {
    if (!card.hidden) render();
  });
  window.addEventListener("hashchange", () => {
    if (location.hash === "#noten") setTimeout(render, 50);
  });
  render();
})();
