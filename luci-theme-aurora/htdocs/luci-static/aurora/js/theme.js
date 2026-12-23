/* Aurora theme mode controller. Safe to include on LuCI pages. */
(function () {
  "use strict";

  var key = "luci-aurora-mode";
  var modes = ["light", "dark", "auto"];

  function apply(mode) {
    if (modes.indexOf(mode) === -1) mode = "auto";
    var root = document.documentElement;
    if (mode === "auto") {
      root.removeAttribute("data-aurora-mode");
      root.style.colorScheme = "light dark";
    } else {
      root.setAttribute("data-aurora-mode", mode);
      root.style.colorScheme = mode;
    }
    root.setAttribute("data-aurora-choice", mode);
    document.querySelectorAll("[data-aurora-set-mode]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-aurora-set-mode") === mode));
    });
  }

  function current() {
    try { return localStorage.getItem(key) || "auto"; }
    catch (e) { return "auto"; }
  }

  function set(mode) {
    if (modes.indexOf(mode) === -1) return;
    try { localStorage.setItem(key, mode); } catch (e) { /* storage may be disabled */ }
    apply(mode);
  }

  function init() {
    apply(current());
    document.querySelectorAll("[data-aurora-set-mode]").forEach(function (button) {
      button.addEventListener("click", function () {
        set(button.getAttribute("data-aurora-set-mode"));
      });
    });
    if (window.matchMedia) {
      var media = window.matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener && media.addEventListener("change", function () {
        if (current() === "auto") apply("auto");
      });
    }
  }

  window.AuroraTheme = { set: set, get: current, apply: apply };
  /* Apply the saved palette before the stylesheet paints to avoid a theme flash. */
  apply(current());
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}());
