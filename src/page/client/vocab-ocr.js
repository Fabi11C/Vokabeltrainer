(function () {
  "use strict";
  var NOISE = /^[|_\-—–=~.,:;'"`´^•·*\[\](){}\/\\]+$/;
  function langFor(s) {
    s = String(s || "").toLowerCase();
    if (/latein|latin/.test(s)) return "lat";
    if (/engl/.test(s)) return "eng";
    if (/franz|french/.test(s)) return "fra";
    if (/span/.test(s)) return "spa";
    if (/ital/.test(s)) return "ita";
    if (/griech|greek/.test(s)) return "ell";
    return null;
  }
  function median(a) {
    var b = a.slice().sort(function (x, y) {
      return x - y;
    });
    return b.length ? b[Math.floor(b.length / 2)] : 0;
  }
  function groupLines(ws, medH) {
    var s = ws.slice().sort(function (a, b) {
        return a.y0 + a.y1 - (b.y0 + b.y1);
      }),
      lines = [];
    s.forEach(function (w) {
      var yc = (w.y0 + w.y1) / 2,
        L = lines[lines.length - 1];
      if (L && Math.abs(yc - L.yc) < medH * 0.6) {
        L.words.push(w);
        L.y0 = Math.min(L.y0, w.y0);
        L.y1 = Math.max(L.y1, w.y1);
        L.yc = (L.y0 + L.y1) / 2;
      } else lines.push({ words: [w], y0: w.y0, y1: w.y1, yc: yc });
    });
    lines.forEach(function (L) {
      L.words.sort(function (a, b) {
        return a.x0 - b.x0;
      });
    });
    return lines;
  }
  function lineText(L) {
    return L.words
      .map(function (w) {
        return w.t;
      })
      .join(" ");
  }
  function layout(words) {
    var ws = words.filter(function (w) {
      return w.t && !NOISE.test(w.t) && w.x1 > w.x0 && w.y1 > w.y0;
    });
    if (ws.length < 6) return null;
    var medH = median(
      ws.map(function (w) {
        return w.y1 - w.y0;
      }),
    );
    var minX = Infinity,
      maxX = -Infinity;
    ws.forEach(function (w) {
      if (w.x0 < minX) minX = w.x0;
      if (w.x1 > maxX) maxX = w.x1;
    });
    var span = maxX - minX;
    if (span < medH * 8) return null;
    var BIN = Math.max(2, Math.round(span / 240)),
      n = Math.floor(span / BIN) + 2,
      cov = [],
      i;
    for (i = 0; i < n; i++) cov.push(0);
    ws.forEach(function (w) {
      var a = Math.floor((w.x0 - minX) / BIN),
        b = Math.floor((w.x1 - minX) / BIN);
      for (var k = a; k <= b; k++) cov[k]++;
    });
    var thr = Math.max(1, Math.floor(ws.length * 0.04)),
      lo = Math.floor(n * 0.15),
      hi = Math.ceil(n * 0.85),
      best = 0,
      bestS = -1,
      run = 0,
      runS = 0;
    for (i = lo; i < hi; i++) {
      if (cov[i] <= thr) {
        if (!run) runS = i;
        run++;
        if (run > best) {
          best = run;
          bestS = runS;
        }
      } else run = 0;
    }
    if (bestS < 0 || best * BIN < medH) return null;
    var split = minX + (bestS + best / 2) * BIN,
      L = [],
      R = [];
    ws.forEach(function (w) {
      ((w.x0 + w.x1) / 2 < split ? L : R).push(w);
    });
    if (L.length < 2 || R.length < 2) return null;
    var LL = groupLines(L, medH),
      RL = groupLines(R, medH),
      used = RL.map(function () {
        return false;
      }),
      items = [];
    LL.forEach(function (l) {
      var bi = -1,
        bd = medH * 0.6;
      RL.forEach(function (r, j) {
        if (!used[j]) {
          var d = Math.abs(r.yc - l.yc);
          if (d < bd) {
            bd = d;
            bi = j;
          }
        }
      });
      if (bi >= 0) {
        used[bi] = true;
        items.push({ yc: l.yc, l: l, r: RL[bi] });
      } else items.push({ yc: l.yc, l: l, r: null });
    });
    RL.forEach(function (r, j) {
      if (!used[j]) items.push({ yc: r.yc, l: null, r: r });
    });
    items.sort(function (a, b) {
      return a.yc - b.yc;
    });
    var rows = [];
    items.forEach(function (it) {
      if ((it.l && it.r) || !rows.length) rows.push({ ls: it.l ? [it.l] : [], rs: it.r ? [it.r] : [] });
      else {
        var row = rows[rows.length - 1];
        if (it.l) row.ls.push(it.l);
        if (it.r) row.rs.push(it.r);
      }
    });
    rows.forEach(function (row) {
      var all = row.ls.concat(row.rs);
      row.y0 = Math.min.apply(
        null,
        all.map(function (x) {
          return x.y0;
        }),
      );
      row.y1 = Math.max.apply(
        null,
        all.map(function (x) {
          return x.y1;
        }),
      );
      row.lt = row.ls.map(lineText).join(" ");
      row.rt = row.rs.map(lineText).join(" ");
    });
    return { split: split, minX: minX, maxX: maxX, medH: medH, rows: rows };
  }
  function clean(s) {
    return String(s || "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .replace(/^[\s|_\[\]{}•·*~=]+/, "")
      .replace(/[\s|_\[\]{}~=]+$/, "")
      .trim();
  }
  function extractWords(data) {
    var arr = data && data.words;
    if (!arr || !arr.length) {
      arr = [];
      ((data && data.blocks) || []).forEach(function (b) {
        (b.paragraphs || []).forEach(function (p) {
          (p.lines || []).forEach(function (l) {
            (l.words || []).forEach(function (w) {
              arr.push(w);
            });
          });
        });
      });
    }
    return arr
      .map(function (w) {
        var b = w.bbox || {};
        return { t: String(w.text || "").trim(), c: w.confidence || 0, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 };
      })
      .filter(function (w) {
        return isFinite(w.x0) && isFinite(w.y1);
      });
  }
  function crop(src, x0, y0, x1, y1, f) {
    x0 = Math.max(0, Math.floor(x0));
    y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(src.width, Math.ceil(x1));
    y1 = Math.min(src.height, Math.ceil(y1));
    var w = x1 - x0,
      h = y1 - y0;
    if (w < 6 || h < 6) return null;
    var P = 14,
      c = document.createElement("canvas");
    c.width = Math.round(w * f) + 2 * P;
    c.height = Math.round(h * f) + 2 * P;
    var g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(src, x0, y0, w, h, P, P, Math.round(w * f), Math.round(h * f));
    return c;
  }
  async function readCell(worker, canvas) {
    if (!canvas) return { t: "", c: 0 };
    try {
      var r = await worker.recognize(canvas);
      return { t: clean(r.data && r.data.text), c: (r.data && r.data.confidence) || 0 };
    } catch (e) {
      return { t: "", c: 0 };
    }
  }

  async function fileToCanvas(file) {
    var bmp = await createImageBitmap(file),
      c = document.createElement("canvas");
    c.width = bmp.width;
    c.height = bmp.height;
    var g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0);
    if (bmp.close) bmp.close();
    return c;
  }
  // Liest jede Tabellenzelle einzeln mit der passenden Sprache (links Fremdsprache, rechts Deutsch).
  // Gibt [[vorne,hinten],...] zurück oder null (dann bleibt der bisherige Weg aktiv).
  window.spvRefineCells = async function (file, result, language, status) {
    var foreign = langFor(language);
    if (!foreign || !window.Tesseract) return null;
    var lay = layout(extractWords(result && result.data));
    if (!lay || lay.rows.length < 2) return null;
    var canvas = await fileToCanvas(file);
    if (lay.maxX > canvas.width * 1.03 || lay.rows[lay.rows.length - 1].y1 > canvas.height * 1.03) return null;
    var wF = null,
      wD = null,
      out = [];
    try {
      if (status) status.textContent = "Sprachdaten für " + language + " werden geladen …";
      wF = await Tesseract.createWorker(foreign);
      wD = await Tesseract.createWorker("deu");
      await wF.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
      await wD.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
      var f = Math.max(1, Math.min(3, 34 / lay.medH)),
        R = lay.rows.slice(0, 120);
      for (var i = 0; i < R.length; i++) {
        if (status) status.textContent = "Zeile " + (i + 1) + " von " + R.length + " wird genauer gelesen …";
        var r = R[i],
          prev = R[i - 1],
          next = R[i + 1],
          top = prev ? (prev.y1 + r.y0) / 2 : r.y0 - lay.medH * 0.4,
          bot = next ? (r.y1 + next.y0) / 2 : r.y1 + lay.medH * 0.4;
        var a = await readCell(wF, crop(canvas, lay.minX - 10, top, lay.split, bot, f)),
          b = await readCell(wD, crop(canvas, lay.split, top, lay.maxX + 10, bot, f));
        var front = a.t || clean(r.lt),
          back = b.t || clean(r.rt);
        if (front && back) out.push([front, back]);
      }
    } finally {
      try {
        if (wF) await wF.terminate();
      } catch (e) {}
      try {
        if (wD) await wD.terminate();
      } catch (e) {}
    }
    return out.length >= 2 ? out : null;
  };
})();
