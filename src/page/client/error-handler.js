window.addEventListener("error", function (e) {
  var n = document.getElementById("err");
  if (n) n.textContent = "JavaScript-Fehler: " + (e.message || "unbekannt") + " (Zeile " + (e.lineno || "?") + ")";
});
window.addEventListener("unhandledrejection", function (e) {
  var n = document.getElementById("err");
  if (n) n.textContent = "JavaScript-Fehler: " + String((e.reason && e.reason.message) || e.reason || "unbekannt");
});
