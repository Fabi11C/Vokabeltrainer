try {
  var t = JSON.parse(localStorage.getItem("sp-theme") || '"system"');
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
} catch (e) {}
