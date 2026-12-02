(function () {
  var g = function (i) {
    return document.getElementById(i);
  };
  function bind(btn, form, focusId, openLabel, closeLabel) {
    var b = g(btn),
      f = g(form);
    if (!b || !f) return;
    b.onclick = function () {
      var open = f.hidden;
      f.hidden = !open;
      b.setAttribute("aria-expanded", String(open));
      b.textContent = open ? closeLabel : openLabel;
      if (open) {
        f.scrollIntoView({ behavior: "smooth", block: "start" });
        var x = g(focusId);
        if (x) x.focus({ preventScroll: true });
      }
    };
  }
  bind("toggleTaskForm", "form", "task", "+ Neue Aufgabe", "Schließen");
  bind("toggleGradeForm", "gradeForm", "gradeSubject", "+ Neue Note", "Schließen");
  var m = g("moreMenu");
  if (m) {
    window.addEventListener("hashchange", function () {
      m.open = false;
    });
    document.addEventListener("click", function (e) {
      if (m.open && !m.contains(e.target)) m.open = false;
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") m.open = false;
    });
  }
})();
