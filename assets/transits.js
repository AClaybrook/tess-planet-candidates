/* Upcoming transits, computed in the browser from each signal's period, epoch (BJD_TDB) and their errors.
   Times are geocentric UTC: the barycentric light-travel time to the star (ra_deg, dec_deg) is removed (ephem.js). */
(function () {
  "use strict";
  var TPC = window.TPC, $ = function (id) { return document.getElementById(id); };
  var ROWS = [], LIST = [], limit = 150, now = Date.now(), EPH = TPC.ephem;

  // BJD_TDB of signal r -> geocentric UTC in Unix milliseconds (Roemer delay and TT - UTC removed)
  function bjdToMs(bjd, r) { return EPH.bjdToUtcMs(bjd, r.ra_deg, r.dec_deg); }

  function predict(days) {
    var out = [];
    ROWS.forEach(function (r) {
      if (r.period_d == null || r.epoch_bjd_tdb == null) return;
      var b0 = EPH.utcMsToBjd(now, r.ra_deg, r.dec_deg), b1 = b0 + days;
      // no ephemeris uncertainty in the table (side-search signals): the 1 sigma is shown as unknown
      var known = r.period_err_d != null && r.epoch_err_d != null;
      var P = r.period_d, sp = r.period_err_d || 0, se = r.epoch_err_d || 0, half = (r.duration_h || 0) / 48;
      // include a transit already under way: its end (with 1 sigma) is after now
      for (var n = Math.ceil((b0 - half - r.epoch_bjd_tdb) / P); ; n++) {
        var t = r.epoch_bjd_tdb + n * P;
        if (t > b1) break;
        var sig = Math.sqrt(se * se + n * n * sp * sp);
        if (t + half + sig < b0) continue;
        out.push({ r: r, n: n, t: t, sig: sig, half: half, known: known });
      }
    });
    out.forEach(function (e) { e.ms = bjdToMs(e.t, e.r); });
    out.sort(function (a, b) { return a.ms - b.ms; });
    return out;
  }

  function pad(x) { return (x < 10 ? "0" : "") + x; }
  function fmtTime(ms, local) {
    var d = new Date(Math.round(ms / 60000) * 60000);  // nearest minute (not truncated)
    if (local) return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    return d.toISOString().slice(0, 16).replace("T", " ");
  }
  function fmtShort(ms, local) { return fmtTime(ms, local).slice(5); }
  function fmtSig(days) {
    var m = days * 1440;
    if (m < 1) return "<1 min";
    if (m < 90) return Math.round(m) + " min";
    if (m < 48 * 60) return (m / 60).toFixed(1) + " h";
    return (m / 1440).toFixed(1) + " d";
  }
  function fmtIn(ms) {
    var m = Math.round(ms / 60000);
    if (m <= 0) return '<span class="soon">under way</span>';
    if (m < 60) return '<span class="soon">' + m + " min</span>";
    var h = Math.floor(m / 60);
    if (h < 24) return h + " h " + pad(m % 60) + " min";
    return Math.floor(h / 24) + " d " + (h % 24) + " h";
  }

  function single() {
    var m = (location.hash || "").match(/^#tic-?(\d+)(?:-([\d.]+))?$/);
    if (!m) return null;
    var tic = Number(m[1]), per = m[2] ? Number(m[2]) : null;
    var c = ROWS.filter(function (r) { return r.tic === tic; });
    if (!c.length) return null;
    if (per == null) return c;
    var best = c[0];
    c.forEach(function (r) { if (Math.abs(r.period_d - per) < Math.abs(best.period_d - per)) best = r; });
    return [best];
  }

  function render() {
    var days = Number($("t-days").value);
    var tiers = Array.prototype.filter.call(document.querySelectorAll('input[name="ttier"]'), function (c) { return c.checked; }).map(function (c) { return c.value; });
    var maxSig = $("t-sig").value ? Number($("t-sig").value) / 1440 : Infinity;
    var tmag = $("t-tmag").value === "" ? Infinity : Number($("t-tmag").value);
    var q = $("t-q").value.replace(/\D/g, ""), local = $("t-local").checked;
    var only = single();
    LIST = predict(days).filter(function (e) {
      if (only) return only.indexOf(e.r) >= 0;
      return tiers.indexOf(e.r.tier) >= 0 && (e.known ? e.sig <= maxSig : maxSig === Infinity) && (e.r.tmag == null || e.r.tmag <= tmag) && (!q || String(e.r.tic).indexOf(q) >= 0);
    });
    $("t-single").hidden = !only;
    if (only) $("t-single").innerHTML = "Showing only TIC " + only[0].tic + (only.length === 1 ? " at " + only[0].period_d.toFixed(4) + " days" : "") +
      '. <a href="transits.html">Show all signals</a> · <a href="candidates.html#' + only[0].id + '">Open its dossier</a>';
    var stars = {};
    LIST.forEach(function (e) { stars[e.r.id] = 1; });
    $("t-count").textContent = LIST.length + " predicted transits of " + Object.keys(stars).length + " signals in the next " +
      (days === 1 ? "24 hours" : days + " days") + ", from " + fmtTime(now, local) + (local ? " local time" : " UTC") + ". Times are geocentric.";
    var zone = local ? "local time (geocentric)" : "UTC (geocentric)";
    document.querySelector("#t-table thead th").textContent = "Mid-transit, " + zone;
    var rows = LIST.slice(0, limit).map(function (e) {
      var r = e.r, mid = e.ms, w0 = bjdToMs(e.t - e.half - e.sig, r), w1 = bjdToMs(e.t + e.half + e.sig, r);
      var sigCell = e.known ? fmtSig(e.sig) : '<span class="muted" title="no ephemeris uncertainty in the table for this signal">unknown</span>';
      return "<tr><td class=\"when\">" + fmtTime(mid, local) + '</td><td class="num">' + sigCell + "</td><td>" + fmtIn(w0 - now) +
        '</td><td class="col-opt">' + fmtShort(w0, local) + " – " + fmtShort(w1, local) + "</td>" +
        '<td><a href="candidates.html#' + r.id + '">TIC ' + r.tic + "</a></td>" +
        '<td><span class="tier tier-' + r.tier + '">' + r.tier + "</span></td>" +
        '<td class="num">' + TPC.fmt(r.period_d, 4) + '</td><td class="num col-opt">' + TPC.fmtInt(r.depth_ppm) +
        '</td><td class="num col-opt">' + TPC.fmt(r.duration_h, 2) + '</td><td class="num col-opt">' + TPC.fmt(r.tmag, 2) + "</td></tr>";
    });
    $("t-body").innerHTML = rows.length ? rows.join("") : '<tr><td colspan="10" class="muted">No predicted transits match.</td></tr>';
    $("t-more").hidden = LIST.length <= limit;
    $("t-more").textContent = "Show " + Math.min(150, LIST.length - limit) + " more (" + (LIST.length - limit) + " not shown)";
  }

  $("t-filters").addEventListener("input", function () { limit = 150; render(); });
  $("t-filters").addEventListener("change", function () { limit = 150; render(); });
  $("t-more").addEventListener("click", function () { limit += 150; render(); });
  window.addEventListener("hashchange", function () { limit = 150; render(); });

  TPC.candidates().then(function (rows) {
    ROWS = rows;
    now = Date.now();
    render();
  }).catch(function (err) {
    $("t-body").innerHTML = '<tr><td colspan="10">The candidate table could not be loaded (' + TPC.esc(err.message) + ").</td></tr>";
  });
})();
