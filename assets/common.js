/* Shared helpers for every page: theme toggle, data loading, formatting. */
(function () {
  "use strict";
  var TPC = (window.TPC = window.TPC || {});

  // ---------- theme (the personal website supplies its own toggle; this one exists only on the survey site)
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

  // ---------- data: inline <script type="application/json" id="data-NAME"> when present, else data/NAME.json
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
      return fetch("data/signals/" + key + ".json").then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
    });
    sigCache[key].catch(function () { delete sigCache[key]; });
    return sigCache[key];
  };

  var NUMERIC = ["tic", "rank", "period_d", "period_err_d", "epoch_bjd_tdb", "epoch_err_d", "depth_ppm", "depth_err_ppm",
    "duration_h", "radius_earth", "radius_err_earth", "snr", "n_transits", "tmag", "teff_k", "rstar_rsun", "distance_pc",
    "insolation_earth", "fpp", "target_pixel_snr", "gaia_ruwe", "ra_deg", "dec_deg"];

  // The candidate table as objects. Raw CSV strings are kept in .raw for the CSV download.
  TPC.candidates = function () {
    return TPC.data("candidates").then(function (d) {
      return d.rows.map(function (row, i) {
        var cxy = d.coords && d.coords[i];
        var o = { raw: row, id: d.id[i], key: d.id[i].replace(/^tic-/, "").replace(/-(?=[\d.]+$)/, "_"), plot: d.plot[i], eumemic: d.eumemic[i],
          ra_deg: cxy ? cxy[0] : null, dec_deg: cxy ? cxy[1] : null };
        d.columns.forEach(function (c, j) {
          var v = row[j];
          if (NUMERIC.indexOf(c) >= 0) { var x = v === "" ? null : Number(v); o[c] = x === null || isNaN(x) ? null : x; }
          else if (v === "True" || v === "False") o[c] = v === "True";
          else o[c] = v;
        });
        return o;
      });
    });
  };
  TPC.columnsOf = function () { return TPC.data("candidates").then(function (d) { return d.columns; }); };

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
  // value ± error with a sensible number of decimals for the error
  TPC.pm = function (x, e, unit) {
    if (x == null) return "–";
    if (e == null || !(e > 0)) return TPC.fmt(x, 3) + (unit || "");
    var d = Math.max(0, Math.min(8, 1 - Math.floor(Math.log10(e))));
    return x.toFixed(d) + " ± " + e.toFixed(d) + (unit || "");
  };

  // ---------- fill [data-stat] from the summary (the pages are also pre-filled at build time)
  if (document.querySelector("[data-stat]") && (document.getElementById("data-summary") || document.body.getAttribute("data-page") === "index")) {
    TPC.data("summary").then(function (s) {
      document.querySelectorAll("[data-stat]").forEach(function (el) {
        var v = s[el.getAttribute("data-stat")];
        if (typeof v === "number") el.textContent = Number.isInteger(v) ? v.toLocaleString("en-US") : v.toFixed(2);
      });
    }).catch(function () {});
  }
})();
