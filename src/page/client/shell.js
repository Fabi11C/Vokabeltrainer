(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const h = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {}
    },
  };
  const ymdLocal = (d) =>
    d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  /* ---------- Toasts (ersetzen blockierende alert()-Fenster) ---------- */
  const toastRoot = h("div", "toasts");
  toastRoot.setAttribute("role", "status");
  toastRoot.setAttribute("aria-live", "polite");
  document.body.append(toastRoot);
  // opts.action = { label, run } zeigt einen Knopf (z. B. „Rückgängig“)
  function toast(msg, type, opts = {}) {
    msg = String(msg ?? "");
    if (!msg) return;
    if (!type) type = /fehl|fehler|nicht |ungültig|zu groß|bitte/i.test(msg) ? "warn" : "info";
    const t = h("div", "toast toast-" + type);
    t.append(h("span", "toast-dot"), h("span", "toast-msg", msg));
    if (opts.action) {
      const a = h("button", "toast-action", opts.action.label);
      a.type = "button";
      a.onclick = () => {
        close();
        opts.action.run();
      };
      t.append(a);
    }
    const x = h("button", "toast-x", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Hinweis schließen");
    x.onclick = () => close();
    t.append(x);
    toastRoot.append(t);
    requestAnimationFrame(() => t.classList.add("in"));
    const close = () => {
      t.classList.remove("in");
      setTimeout(() => t.remove(), 220);
    };
    setTimeout(close, opts.duration || Math.min(9000, 3200 + msg.length * 45));
  }
  window.spToast = toast;
  window.alert = (m) => toast(m);

  /* ---------- Erscheinungsbild ---------- */
  function applyTheme(v) {
    if (v === "light" || v === "dark") document.documentElement.dataset.theme = v;
    else delete document.documentElement.dataset.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#f5f5f2";
  }
  applyTheme(store.get("sp-theme", "system"));
  (function addThemeSetting() {
    const grid = document.querySelector("#vE .preferences-grid");
    if (!grid || $("themeSelect")) return;
    const box = h("div");
    const l = h("label", null, "Erscheinungsbild");
    l.htmlFor = "themeSelect";
    const s = h("select");
    s.id = "themeSelect";
    [
      ["system", "Wie das Gerät"],
      ["light", "Hell"],
      ["dark", "Dunkel"],
    ].forEach(([v, t]) => s.append(new Option(t, v)));
    s.value = store.get("sp-theme", "system");
    s.onchange = () => {
      store.set("sp-theme", s.value);
      applyTheme(s.value);
      toast("Erscheinungsbild gespeichert.", "ok");
    };
    box.append(l, s);
    grid.prepend(box);
  })();

  /* ---------- Navigation ---------- */
  const sidebar = $("sidebar"),
    scrim = $("navScrim"),
    openBtn = $("navOpen");
  function setDrawer(open) {
    document.body.classList.toggle("nav-open", open);
    if (scrim) scrim.hidden = !open;
    if (openBtn) openBtn.setAttribute("aria-expanded", String(open));
    if (open) {
      const a = sidebar.querySelector('[aria-current="page"]') || sidebar.querySelector("a");
      a && a.focus({ preventScroll: true });
    }
  }
  openBtn && (openBtn.onclick = () => setDrawer(true));
  scrim && (scrim.onclick = () => setDrawer(false));
  $("bottomMore") && ($("bottomMore").onclick = () => setDrawer(true));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("nav-open")) setDrawer(false);
  });
  const VIEW_OF = {
    "#kalender": "K",
    "#stundenplan": "S",
    "#noten": "N",
    "#lernkarten": "L",
    "#hausaufgaben": "H",
    "": "H",
  };
  function syncNav() {
    setDrawer(false);
    const v = VIEW_OF[location.hash] || "";
    document
      .querySelectorAll(".bottombar [data-bottom]")
      .forEach((a) => a.setAttribute("aria-current", a.dataset.bottom === v ? "page" : "false"));
    const titleEl = sidebar && sidebar.querySelector('[aria-current="page"] span');
    document.title = (titleEl ? titleEl.textContent + " · " : "") + "SchulPilot";
    refreshView(true);
  }
  // Ansichten, die aus geladenen Daten berechnet werden, neu zeichnen, sobald sich die Daten ändern
  let lastSig = "";
  function dataSig() {
    try {
      return [
        location.hash,
        tasks.length,
        tasks.filter((t) => t.done).length,
        grades.length,
        (sp2Exams || []).length,
        (spvSessions || []).length,
        (sp2Cards || []).length,
        JSON.stringify(focus.log).length,
      ].join("|");
    } catch (e) {
      return location.hash;
    }
  }
  function refreshView(force) {
    const sig = dataSig();
    if (!force && sig === lastSig) return;
    lastSig = sig;
    if (location.hash === "#fortschritt") renderProgress();
    if (location.hash === "#lernplan" && typeof sp2RenderPlan === "function") {
      try {
        sp2RenderPlan();
      } catch (e) {}
    }
  }
  window.addEventListener("hashchange", () => setTimeout(syncNav, 0));
  setTimeout(syncNav, 0);
  function updateCounts() {
    try {
      const open = typeof tasks !== "undefined" && Array.isArray(tasks) ? tasks.filter((t) => !t.done).length : 0;
      const b = $("navCountH");
      if (b) {
        b.hidden = !open;
        b.textContent = open > 99 ? "99+" : String(open);
      }
    } catch (e) {}
  }
  setInterval(() => {
    updateCounts();
    refreshView(false);
  }, 1500);

  /* ---------- Fokus-Timer ---------- */
  const FKEY = "sp-focus-v1";
  let focus = store.get(FKEY, {
    mode: "work",
    work: 25,
    brk: 5,
    endsAt: 0,
    remaining: 25 * 60,
    running: false,
    log: {},
  });
  if (!focus.log) focus.log = {};
  const saveFocus = () => store.set(FKEY, focus);
  const fmt = (s) => {
    s = Math.max(0, Math.round(s));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  };
  const left = () => (focus.running ? Math.max(0, (focus.endsAt - Date.now()) / 1000) : focus.remaining);
  const dlg = h("dialog", "focus-dialog");
  dlg.setAttribute("aria-label", "Fokus-Timer");
  dlg.innerHTML =
    '<form method="dialog" class="focus-card"><div class="focus-top"><h2>Fokus-Timer</h2><button class="icon-btn" value="close" aria-label="Schließen">×</button></div><div class="focus-modes" role="group" aria-label="Modus"><button type="button" data-mode="work">Lernen</button><button type="button" data-mode="break">Pause</button></div><div class="focus-time" id="focusTime">25:00</div><div class="focus-presets"><button type="button" data-p="25,5">25 / 5</button><button type="button" data-p="45,10">45 / 10</button><button type="button" data-p="50,10">50 / 10</button></div><div class="focus-actions"><button type="button" class="btn ghost" id="focusReset">Zurücksetzen</button><button type="button" class="btn" id="focusToggle">Start</button></div><p class="focus-stats" id="focusStats"></p></form>';
  document.body.append(dlg);
  function drawFocus() {
    const s = left();
    $("focusTime").textContent = fmt(s);
    $("focusToggle").textContent = focus.running
      ? "Pause"
      : s < (focus.mode === "work" ? focus.work : focus.brk) * 60
        ? "Weiter"
        : "Start";
    dlg
      .querySelectorAll("[data-mode]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === focus.mode)));
    dlg
      .querySelectorAll("[data-p]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.p === focus.work + "," + focus.brk)));
    const today = focus.log[ymdLocal(new Date())] || 0;
    $("focusStats").textContent = "Heute fokussiert: " + today + " Min. · Diese Woche: " + weekFocus() + " Min.";
    const lbl = $("focusLabel");
    if (lbl) lbl.textContent = focus.running ? (focus.mode === "work" ? "Fokus " : "Pause ") + fmt(s) : "Fokus-Timer";
    $("focusOpen") && $("focusOpen").classList.toggle("is-running", focus.running);
  }
  function weekFocus() {
    let sum = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      sum += focus.log[ymdLocal(d)] || 0;
    }
    return sum;
  }
  function setMode(m) {
    focus.mode = m;
    focus.running = false;
    focus.remaining = (m === "work" ? focus.work : focus.brk) * 60;
    saveFocus();
    drawFocus();
  }
  function beep() {
    try {
      const a = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.25, 0.5].forEach((t) => {
        const o = a.createOscillator(),
          g = a.createGain();
        o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, a.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.2, a.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.2);
        o.connect(g).connect(a.destination);
        o.start(a.currentTime + t);
        o.stop(a.currentTime + t + 0.22);
      });
    } catch (e) {}
  }
  function finish() {
    const wasWork = focus.mode === "work";
    if (wasWork) {
      const k = ymdLocal(new Date());
      focus.log[k] = (focus.log[k] || 0) + focus.work;
      const keys = Object.keys(focus.log).sort();
      while (keys.length > 120) delete focus.log[keys.shift()];
    }
    focus.running = false;
    focus.mode = wasWork ? "break" : "work";
    focus.remaining = (focus.mode === "work" ? focus.work : focus.brk) * 60;
    saveFocus();
    const msg = wasWork
      ? "Lerneinheit geschafft! Zeit für " + focus.brk + " Minuten Pause."
      : "Pause vorbei – weiter geht's!";
    toast(msg, "ok");
    beep();
    try {
      if ("Notification" in window && Notification.permission === "granted")
        new Notification("SchulPilot", { body: msg, icon: "/icons/icon-192.png" });
    } catch (e) {}
    drawFocus();
  }
  dlg.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.mode) setMode(b.dataset.mode);
    if (b.dataset.p) {
      const [w, p] = b.dataset.p.split(",").map(Number);
      focus.work = w;
      focus.brk = p;
      setMode(focus.mode);
    }
    if (b.id === "focusToggle") {
      if (focus.running) {
        focus.remaining = left();
        focus.running = false;
      } else {
        focus.endsAt = Date.now() + left() * 1000;
        focus.running = true;
      }
      saveFocus();
      drawFocus();
    }
    if (b.id === "focusReset") setMode(focus.mode);
  });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close();
  });
  $("focusOpen") &&
    ($("focusOpen").onclick = () => {
      drawFocus();
      dlg.showModal();
    });
  setInterval(() => {
    if (focus.running && left() <= 0) finish();
    if (focus.running || dlg.open) drawFocus();
  }, 500);
  drawFocus();

  /* ---------- Fortschritt ---------- */
  function streakDays(activeDays) {
    let n = 0;
    const d = new Date();
    if (!activeDays.has(ymdLocal(d))) d.setDate(d.getDate() - 1);
    while (activeDays.has(ymdLocal(d))) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function renderProgress() {
    const root = $("progressRoot");
    if (!root) return;
    root.replaceChildren();
    const T = typeof tasks !== "undefined" && Array.isArray(tasks) ? tasks : [],
      G = typeof grades !== "undefined" && Array.isArray(grades) ? grades : [];
    const sessions = typeof spvSessions !== "undefined" && Array.isArray(spvSessions) ? spvSessions : [];
    const exams = typeof sp2Exams !== "undefined" && Array.isArray(sp2Exams) ? sp2Exams : [];
    const today = ymdLocal(new Date());
    const done = T.filter((t) => t.done).length,
      open = T.length - done,
      late = T.filter((t) => !t.done && t.due < today).length;
    let avg = null;
    try {
      avg = typeof gradeAverage === "function" ? gradeAverage(G) : null;
    } catch (e) {}
    const vocTotal = sessions.reduce((s, x) => s + (x.total || 0), 0),
      vocRight = sessions.reduce((s, x) => s + (x.correct || 0), 0);
    const days = new Set([...sessions.map((s) => s.day), ...Object.keys(focus.log).filter((k) => focus.log[k] > 0)]);
    const tiles = [
      [
        "Hausaufgaben erledigt",
        T.length ? Math.round((done / T.length) * 100) + " %" : "–",
        open + " offen" + (late ? " · " + late + " überfällig" : ""),
      ],
      [
        "Notendurchschnitt",
        avg === null ? "–" : avg.toFixed(2).replace(".", ","),
        G.length + " Note" + (G.length === 1 ? "" : "n") + " eingetragen",
      ],
      [
        "Vokabel-Trefferquote",
        vocTotal ? Math.round((vocRight / vocTotal) * 100) + " %" : "–",
        vocTotal + " Abfragen in " + sessions.length + " Runden",
      ],
      [
        "Lernserie",
        streakDays(days) + " Tag" + (streakDays(days) === 1 ? "" : "e"),
        "Tage in Folge mit Lernrunde oder Fokuszeit",
      ],
    ];
    const grid = h("div", "stat-grid");
    tiles.forEach(([l, v, s]) => {
      const t = h("div", "stat-tile");
      t.append(h("span", "stat-label", l), h("strong", "stat-value", v), h("span", "stat-sub", s));
      grid.append(t);
    });
    root.append(grid);
    // 14-Tage-Aktivität
    const card = h("section", "panel");
    card.append(
      h("h2", null, "Lernzeit der letzten 14 Tage"),
      h("p", "muted", "Vokabel-Lernrunden und Fokus-Timer zusammen, in Minuten."),
    );
    const chart = h("div", "bar-chart");
    chart.setAttribute("role", "img");
    const data = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = ymdLocal(d);
      const m = sessions.filter((s) => s.day === k).reduce((a, s) => a + (s.minutes || 0), 0) + (focus.log[k] || 0);
      data.push([d, m]);
    }
    const max = Math.max(10, ...data.map((x) => x[1]));
    chart.setAttribute(
      "aria-label",
      "Lernminuten pro Tag: " +
        data.map(([d, m]) => d.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" }) + " " + m).join(", "),
    );
    data.forEach(([d, m]) => {
      const col = h("div", "bar-col");
      const bar = h("div", "bar");
      bar.style.height = Math.max(2, (m / max) * 100) + "%";
      bar.title = m + " Min. am " + d.toLocaleDateString("de-DE");
      if (!m) bar.classList.add("is-zero");
      const lab = h("span", "bar-label", d.toLocaleDateString("de-DE", { weekday: "narrow" }));
      col.append(h("span", "bar-value", m ? String(m) : ""), bar, lab);
      chart.append(col);
    });
    card.append(chart);
    root.append(card);
    const two = h("div", "two-col");
    // Kommende Arbeiten
    const ex = h("section", "panel");
    ex.append(h("h2", null, "Nächste Klassenarbeiten"));
    const up = exams
      .filter((e) => e.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);
    if (!up.length) ex.append(h("p", "muted", "Keine anstehenden Arbeiten eingetragen."));
    up.forEach((e) => {
      const n = Math.round((new Date(e.date + "T00:00") - new Date(today + "T00:00")) / 864e5);
      const row = h("div", "list-row");
      row.append(
        h("span", null, (e.subject ? e.subject + " · " : "") + (e.title || "Arbeit")),
        h("span", "pill" + (n <= 3 ? " pill-warn" : ""), n === 0 ? "heute" : n === 1 ? "morgen" : "in " + n + " Tagen"),
      );
      ex.append(row);
    });
    const link = h("a", "btn ghost sm", "Arbeiten planen");
    link.href = "#arbeiten";
    ex.append(link);
    // Fächer
    const sub = h("section", "panel");
    sub.append(h("h2", null, "Durchschnitt pro Fach"));
    const bySub = {};
    G.forEach((g) => {
      (bySub[g.subject] = bySub[g.subject] || []).push(g);
    });
    const names = Object.keys(bySub).sort((a, b) => a.localeCompare(b, "de"));
    if (!names.length) sub.append(h("p", "muted", "Noch keine Noten eingetragen."));
    names.slice(0, 8).forEach((n) => {
      let a = null;
      try {
        a = gradeAverage(bySub[n]);
      } catch (e) {}
      const row = h("div", "list-row");
      row.append(h("span", null, n), h("strong", null, a === null ? "–" : a.toFixed(2).replace(".", ",")));
      sub.append(row);
    });
    // Wunschnoten-Rechner
    const calc = h("div", "goal-calc");
    calc.innerHTML =
      '<h3>Was brauche ich?</h3><p class="muted">Welche Note brauchst du in der nächsten Arbeit, um einen Wunschschnitt zu erreichen?</p><div class="goal-row"><select id="goalSubject" aria-label="Fach"></select><input id="goalTarget" type="number" min="1" max="6" step="0.1" value="2" aria-label="Wunschschnitt"><input id="goalWeight" type="number" min="0.5" max="5" step="0.5" value="1" aria-label="Gewichtung der nächsten Note"></div><p class="goal-out" id="goalOut"></p>';
    sub.append(calc);
    two.append(ex, sub);
    root.append(two);
    const gs = $("goalSubject");
    names.forEach((n) => gs.append(new Option(n, n)));
    const calcGoal = () => {
      const list = bySub[gs.value] || [],
        target = Number($("goalTarget").value),
        w = Number($("goalWeight").value) || 1;
      const out = $("goalOut");
      if (!list.length) {
        out.textContent = "Trage zuerst Noten ein.";
        return;
      }
      const sw = list.reduce((s, g) => s + (Number(g.weight) || 1), 0),
        sg = list.reduce((s, g) => s + (Number(g.grade) || 0) * (Number(g.weight) || 1), 0);
      const need = (target * (sw + w) - sg) / w;
      out.textContent =
        need < 1
          ? "Selbst mit einer 1 wird der Schnitt besser als " + target.toString().replace(".", ",") + " – sehr gut!"
          : need > 6
            ? "Das Ziel ist mit einer Note nicht erreichbar."
            : "Du brauchst mindestens eine " + need.toFixed(1).replace(".", ",") + ".";
    };
    ["goalSubject", "goalTarget", "goalWeight"].forEach((id) => $(id).addEventListener("input", calcGoal));
    calcGoal();
  }
  window.spRenderProgress = renderProgress;

  /* ---------- Datensicherung ---------- */
  (function addBackup() {
    const cards = [...document.querySelectorAll("#vE .card")];
    const konto = cards.find((c) => /Konto/.test(c.querySelector("h2")?.textContent || ""));
    if (!konto || $("backupBtn")) return;
    const c = h("div", "card");
    c.append(
      h("h2", null, "Daten & Sicherung"),
      h(
        "p",
        "sum",
        "Lade alle deine Daten (Hausaufgaben, Stundenplan, Noten, Schulheft, Vokabeln, Handschrift) als JSON-Datei herunter – zum Beispiel als Sicherung.",
      ),
    );
    const b = h("button", "btn ghost", "Daten exportieren");
    b.id = "backupBtn";
    b.type = "button";
    c.append(b);
    konto.before(c);
    b.onclick = async () => {
      b.disabled = true;
      try {
        const get = (p) => api(p).catch(() => null);
        const [t, s, g, l] = await Promise.all([get("tasks"), get("schedule"), get("grades"), get("learning-data")]);
        const data = {
          app: "SchulPilot",
          exportedAt: new Date().toISOString(),
          user: typeof me !== "undefined" ? me : null,
          tasks: t,
          schedule: s,
          grades: g,
          learning: l && l.data,
        };
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
        a.download = "schulpilot-sicherung-" + ymdLocal(new Date()) + ".json";
        document.body.append(a);
        a.click();
        setTimeout(() => {
          URL.revokeObjectURL(a.href);
          a.remove();
        }, 3000);
        toast("Sicherung heruntergeladen.", "ok");
      } catch (e) {
        toast("Export fehlgeschlagen: " + e.message, "error");
      } finally {
        b.disabled = false;
      }
    };
  })();

  /* ---------- Schnellsuche / Befehlspalette ---------- */
  const pal = h("dialog", "palette");
  pal.setAttribute("aria-label", "Schnellsuche");
  pal.innerHTML =
    '<div class="palette-box"><div class="palette-input"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><input id="palInput" type="text" role="combobox" aria-expanded="true" placeholder="Bereich, Aufgabe, Hefteintrag oder Befehl suchen …" autocomplete="off" aria-controls="palList"><kbd>Esc</kbd></div><ul id="palList" role="listbox"></ul></div>';
  document.body.append(pal);
  const go = (hash) => {
    if (location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange"));
    else location.hash = hash;
  };
  function clickWhenVisible(id, hash) {
    go(hash);
    setTimeout(() => {
      const b = $(id);
      if (b && b.getAttribute("aria-expanded") !== "true") b.click();
    }, 120);
  }
  function commands() {
    const list = [];
    document.querySelectorAll("#sidebar a[href^='#']").forEach((a) => {
      if (a.hidden) return;
      list.push({
        group: "Bereiche",
        label: a.querySelector("span")?.textContent || a.textContent,
        run: () => go(a.getAttribute("href")),
      });
    });
    list.push(
      {
        group: "Aktionen",
        label: "Neue Hausaufgabe eintragen",
        run: () => clickWhenVisible("toggleTaskForm", "#hausaufgaben"),
      },
      { group: "Aktionen", label: "Neue Note eintragen", run: () => clickWhenVisible("toggleGradeForm", "#noten") },
      {
        group: "Aktionen",
        label: "Fokus-Timer öffnen",
        run: () => {
          drawFocus();
          dlg.showModal();
        },
      },
      { group: "Aktionen", label: "Text in Handschrift umwandeln", run: () => go("#text-zu-handschrift") },
      {
        group: "Aktionen",
        label: "Dunkles Design umschalten",
        run: () => {
          const cur =
            document.documentElement.dataset.theme ||
            (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
          const v = cur === "dark" ? "light" : "dark";
          store.set("sp-theme", v);
          applyTheme(v);
          const s = $("themeSelect");
          if (s) s.value = v;
        },
      },
    );
    try {
      (typeof tasks !== "undefined" ? tasks : [])
        .filter((t) => !t.done)
        .slice(0, 200)
        .forEach((t) =>
          list.push({
            group: "Hausaufgaben",
            label: t.subj + ": " + t.task,
            hint: new Date(t.due + "T00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" }),
            run: () => go("#hausaufgaben"),
          }),
        );
    } catch (e) {}
    try {
      (typeof sp2Notes !== "undefined" ? sp2Notes : []).slice(0, 300).forEach((n) =>
        list.push({
          group: "Schulheft",
          label: (n.subject ? n.subject + ": " : "") + (n.title || "Ohne Titel"),
          text: n.body || "",
          run: () => {
            go("#schulheft");
            setTimeout(() => {
              const s = $("sp2NoteSearch");
              if (s) {
                s.value = n.title || "";
                s.dispatchEvent(new Event("input", { bubbles: true }));
              }
            }, 150);
          },
        }),
      );
    } catch (e) {}
    try {
      (typeof sp2Exams !== "undefined" ? sp2Exams : []).forEach((x) =>
        list.push({
          group: "Klassenarbeiten",
          label: (x.subject ? x.subject + ": " : "") + (x.title || "Arbeit"),
          hint: x.date
            ? new Date(x.date + "T00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" })
            : "",
          run: () => go("#arbeiten"),
        }),
      );
    } catch (e) {}
    return list;
  }
  let palItems = [],
    palSel = 0;
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
  function drawPalette() {
    const q = norm($("palInput").value.trim()),
      ul = $("palList");
    ul.replaceChildren();
    let all = commands();
    if (q) {
      const parts = q.split(/\s+/);
      all = all.filter((c) => {
        const hay = norm(c.label + " " + c.group + " " + (c.text || "").slice(0, 400));
        return parts.every((p) => hay.includes(p));
      });
    } else all = all.filter((c) => c.group === "Bereiche" || c.group === "Aktionen");
    palItems = all.slice(0, 40);
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    if (!palItems.length) {
      ul.append(h("li", "pal-empty", "Nichts gefunden."));
      return;
    }
    let lastGroup = "";
    palItems.forEach((c, i) => {
      if (c.group !== lastGroup) {
        ul.append(h("li", "pal-group", c.group));
        lastGroup = c.group;
      }
      const li = h("li", "pal-item");
      li.setAttribute("role", "option");
      li.id = "pal-" + i;
      li.setAttribute("aria-selected", String(i === palSel));
      li.append(h("span", null, c.label));
      if (c.hint) li.append(h("small", null, c.hint));
      li.onmousemove = () => {
        if (palSel !== i) {
          palSel = i;
          mark();
        }
      };
      li.onclick = () => runPal(i);
      ul.append(li);
    });
    mark();
  }
  function mark() {
    document
      .querySelectorAll("#palList .pal-item")
      .forEach((li, i) => li.setAttribute("aria-selected", String(i === palSel)));
    const cur = $("pal-" + palSel);
    if (cur) {
      cur.scrollIntoView({ block: "nearest" });
      $("palInput").setAttribute("aria-activedescendant", cur.id);
    }
  }
  function runPal(i) {
    const c = palItems[i];
    if (!c) return;
    pal.close();
    c.run();
  }
  function openPalette() {
    if ($("app").hidden) return;
    $("palInput").value = "";
    palSel = 0;
    drawPalette();
    pal.showModal();
    $("palInput").focus();
  }
  $("palInput").addEventListener("input", () => {
    palSel = 0;
    drawPalette();
  });
  $("palInput").addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      palSel = Math.min(palItems.length - 1, palSel + 1);
      mark();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      palSel = Math.max(0, palSel - 1);
      mark();
    } else if (e.key === "Enter") {
      e.preventDefault();
      runPal(palSel);
    } else if (e.key === "Escape") {
      e.preventDefault();
      pal.close();
    }
  });
  pal.addEventListener("click", (e) => {
    if (e.target === pal) pal.close();
  });
  document.querySelectorAll("[data-open-palette]").forEach((b) => b.addEventListener("click", openPalette));
  document.addEventListener("keydown", (e) => {
    const typing =
      /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      pal.open ? pal.close() : openPalette();
    } else if (e.key === "/" && !typing && !pal.open) {
      e.preventDefault();
      openPalette();
    }
  });

  /* ---------- Verbindungsstatus ---------- */
  const net = h(
    "div",
    "net-banner",
    "Du bist offline – Änderungen werden erst gespeichert, wenn die Verbindung zurück ist.",
  );
  net.hidden = navigator.onLine !== false;
  document.body.append(net);
  window.addEventListener("offline", () => {
    net.hidden = false;
  });
  window.addEventListener("online", () => {
    net.hidden = true;
    toast("Wieder online.", "ok");
  });
})();
