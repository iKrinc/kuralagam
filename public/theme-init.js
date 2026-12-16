// Applies the saved theme and UI language before first paint, so there is no flash.
// External file (not inline) so the CSP needs no hash for it. Never throws.
(function () {
  try {
    var raw = window.localStorage.getItem("kuralagam:prefs");
    var prefs = raw && raw.length < 4096 ? JSON.parse(raw) : null;
    var theme = prefs && prefs.theme;
    if (theme === "sepia" || theme === "dusk")
      document.documentElement.setAttribute("data-theme", theme);
    if (prefs && prefs.uiLang === "ta") document.documentElement.setAttribute("lang", "ta");
  } catch {
    /* storage blocked or corrupt: keep defaults */
  }
})();
