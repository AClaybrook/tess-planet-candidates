/* Shared helpers for every page: theme toggle, data loading, formatting. */
(function () {
  "use strict";
  var TPC = (window.TPC = window.TPC || {});

  var btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.addEventListener("click", function () {
      var root = document.documentElement;
      var cur = root.getAttribute("data-theme");
      if (!cur) cur = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      var next = cur === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("tpc-theme", next); } catch (_) {}
    });
  }

  TPC.reducedMotion = function () {
    return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  };

  var cache = {};
  TPC.data = function (name) {
    if (cache[name]) return cache[name];
    var el = document.getElementById("data-" + name);
    if (el) {
      cache[name] = Promise.resolve(JSON.parse(el.textContent));
    } else if (name === "summary") {
      cache[name] = TPC.data("candidates").then(function (d) { return d.summary; });
    } else {
      cache[name] = fetch("data/" + name + ".json").then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status + " for data/" + name + ".json");
        return r.json();
      });
    }
    return cache[name];
  };

  var sigBundle = null, sigCache = {};
  TPC.signal = function (key) {
    if (sigCache[key]) return sigCache[key];
    if (!sigBundle) {
      sigBundle = fetch("data/signals.json").then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).catch(function () { return null; });
    }
    sigCache[key] = sigBundle.then(function (all) {
      if (all && all[key]) return all[key];
      throw new Error("No folded plot for " + key);
    });
    sigCache[key].catch(function () { delete sigCache[key]; });
    return sigCache[key];
  };

  TPC.candidates = function () { return TPC.data("candidates").then(function (d) { return d.rows; }); };

  TPC.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  TPC.fmt = function (x, d) {
    if (x == null || !isFinite(x)) return "–";
    return Number(x).toFixed(d == null ? 2 : d);
  };
  TPC.fmtInt = function (x) {
    if (x == null || !isFinite(x)) return "–";
    return Math.round(x).toLocaleString("en-US");
  };
  // One decimal, halves rounded up as in the tables of the paper (1.95 becomes 2.0).
  TPC.round1 = function (x) { return (Math.round(x * 10 + 1e-6) / 10).toFixed(1); };
  TPC.pm = function (x, e, unit) {
    if (x == null) return "–";
    if (e == null || !(e > 0)) return TPC.fmt(x, 3) + (unit || "");
    var d = Math.max(0, Math.min(8, 1 - Math.floor(Math.log10(e))));
    return x.toFixed(d) + " ± " + e.toFixed(d) + (unit || "");
  };
  TPC.scopeRank = function (s) {
    if (s === "0.4 m") return 1;
    if (s === "1.0 m") return 2;
    if (s === "2.0 m") return 3;
    return 4;
  };

  if (document.querySelector("[data-stat]")) {
    TPC.data("summary").then(function (s) {
      document.querySelectorAll("[data-stat]").forEach(function (el) {
        var v = s[el.getAttribute("data-stat")];
        if (typeof v === "number") el.textContent = Number.isInteger(v) ? v.toLocaleString("en-US") : v.toFixed(2);
      });
    }).catch(function () {});
  }
})();
