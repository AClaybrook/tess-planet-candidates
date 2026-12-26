/* Candidate explorer: quick presets, multi-field filters, sorting, a detail panel for each signal,
   inline-SVG folded light curves, permalinks (#tic-<TIC>-<period>) and filtered CSV export. */
(function () {
  "use strict";
  var TPC = window.TPC, $ = function (id) { return document.getElementById(id); };
  var ROWS = [], shown = [], open = {};
  var sort = { key: "tier", dir: 1 };
  var body = $("explorer-body");

  var TIERS = ["Tier 1", "Tier 2", "Tier 3", "On ExoFOP"];
  // Where each limit of the paper's Table C1 stands for one signal: [label, state, value].
  function checks(r) {
    var prob = function (x, limit) { return x == null ? "no data" : (x <= limit ? "pass" : "caution"); };
    var pix = { "on target": "pass", "passed the older test": "pass", unclear: "caution", "away from the star": "fail" }[r.pixel_test] || "no data";
    return [
      ["Signal strength", r.snr >= 8.5 ? "pass" : "caution", "S/N " + TPC.fmt(r.snr, 1)],
      ["Source on the TESS images", pix, r.pixel_test],
      ["False-positive probability", prob(r.fpp, 0.10), r.fpp == null ? "not run" : prob3(r.fpp) + " (limit 0.10)"],
      ["Probability of a known neighbor", prob(r.nfpp, 0.05), r.nfpp == null ? "not run" : prob3(r.nfpp) + " (limit 0.05)"],
      ["Full POD fit", prob(r.pod_fpp, 0.50), r.pod_fpp == null ? "not run" : "chance of a false positive " + prob3(r.pod_fpp)]
    ];
  }
  function prob3(x) { return x < 0.01 ? x.toFixed(4) : x.toFixed(3); }
  var ICON = { pass: "✓", fail: "✕", caution: "!", "no data": "–" };

  function val(id) { var v = $(id).value.trim(); return v === "" ? null : Number(v); }
  function state() {
    return {
      q: $("f-q").value.trim().toLowerCase(),
      tiers: Array.prototype.filter.call(document.querySelectorAll('input[name="tier"]'), function (c) { return c.checked; }).map(function (c) { return c.value; }),
      pmin: val("f-pmin"), pmax: val("f-pmax"),
      rmin: val("f-rmin"), rmax: val("f-rmax"),
      dmin: val("f-dmin"), dmax: val("f-dmax"),
      scope: $("f-scope").value,
      fresh: $("f-new").checked,
      strongest: $("f-strongest").checked
    };
  }

  function preset(tiers, more) { return Object.assign({ tiers: tiers, scope: "", fresh: false, strongest: false }, more); }
  var PRESETS = {
    all: preset(TIERS),
    tier1: preset(["Tier 1"]),
    "new": preset(["Tier 1"], { fresh: true }),
    strongest: preset(["Tier 1"], { fresh: true, strongest: true }),
    ground: preset(["Tier 1"], { scope: "2.0" })
  };
  var ALIAS = { strong: "tier1", "unlisted-strong": "new" };  // links from the previous release

  var qfButtons = document.querySelectorAll("#quick-filters [data-preset]");
  function currentPreset() {
    var s = state(), t = s.tiers.join(",");
    if (s.q || s.pmin != null || s.pmax != null || s.rmin != null || s.rmax != null || s.dmin != null || s.dmax != null) return null;
    for (var k in PRESETS) {
      var p = PRESETS[k];
      if (p.tiers.join(",") === t && p.scope === s.scope && p.fresh === s.fresh && p.strongest === s.strongest) return k;
    }
    return null;
  }
  function applyPreset(k) {
    var p = PRESETS[k];
    $("filters").reset();
    document.querySelectorAll('input[name="tier"]').forEach(function (c) { c.checked = p.tiers.indexOf(c.value) >= 0; });
    $("f-scope").value = p.scope;
    $("f-new").checked = p.fresh;
    $("f-strongest").checked = p.strongest;
  }
  function syncQuick() {
    var k = currentPreset();
    qfButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-preset") === k)); });
  }
  function presetHash() { var k = currentPreset(); return k && k !== "all" ? "#" + k : ""; }
  function isRowHash() { return /^#tic-?\d/.test(location.hash || ""); }
  function syncHash() {
    if (isRowHash()) return;
    var h = presetHash();
    if ((location.hash || "") !== h) history.replaceState(null, "", location.pathname + location.search + h);
  }

  function inRange(x, lo, hi) {
    if (lo == null && hi == null) return true;
    if (x == null) return false;
    return (lo == null || x >= lo) && (hi == null || x <= hi);
  }
  function scopeOk(minAp, limit) {
    if (!limit) return true;
    var maxR = limit === "0.4" ? 1 : (limit === "1.0" ? 2 : 3);
    return TPC.scopeRank(minAp) <= maxR;
  }
  function passes(r, s) {
    var qDigits = s.q.replace(/\D/g, "");
    var qMatch = !s.q || (qDigits.length > 2 && String(r.tic).indexOf(qDigits) >= 0) ||
      r.listed_by.toLowerCase().indexOf(s.q) >= 0;
    return qMatch && s.tiers.indexOf(r.tier) >= 0 &&
      inRange(r.period_d, s.pmin, s.pmax) && inRange(r.radius_earth, s.rmin, s.rmax) && inRange(r.distance_pc, s.dmin, s.dmax) &&
      scopeOk(r.scope, s.scope) && (!s.fresh || r.is_new) && (!s.strongest || r.strongest);
  }

  function cmp(a, b) {
    var k = sort.key, x, y;
    if (k === "tier") { x = TIERS.indexOf(a.tier); y = TIERS.indexOf(b.tier); }
    else if (k === "scope") { x = TPC.scopeRank(a.scope); y = TPC.scopeRank(b.scope); }
    else { x = a[k]; y = b[k]; }
    if (x == null && y == null) return tie(a, b);
    if (x == null) return 1;
    if (y == null) return -1;
    return x === y ? tie(a, b) : (x < y ? -1 : 1) * sort.dir;
  }
  // Same order as the paper's Table 1: the strongest first, then new signals, then by false-positive probability.
  function tie(a, b) { return (b.strongest - a.strongest) || (b.is_new - a.is_new) || ((a.fpp == null ? 1 : a.fpp) - (b.fpp == null ? 1 : b.fpp)); }

  function tierHtml(r) { return '<span class="tier tier-' + (r.tier === "Tier 1" ? "strong" : "candidate") + '">' + r.tier + "</span>"; }
  function listedHtml(r) {
    if (r.is_new) return '<span class="badge badge-first">none found' + (r.strongest ? " ★" : "") + "</span>";
    return '<span class="small">' + TPC.esc(r.listed_by) + "</span>";
  }

  function rowHtml(r) {
    var o = !!open[r.id];
    return '<tr class="sig' + (o ? " is-open" : "") + '" id="' + r.id + '">' +
      '<th scope="row"><button type="button" class="expander" aria-expanded="' + o + '" aria-controls="d-' + r.id + '" data-id="' + r.id + '">' +
      '<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>TIC ' + r.tic + (r.planet ? " " + r.planet : "") + "</button></th>" +
      "<td>" + tierHtml(r) + "</td>" +
      '<td class="num">' + TPC.fmt(r.period_d, 4) + "</td>" +
      '<td class="num">' + TPC.fmt(r.radius_earth, 2) + "</td>" +
      '<td class="num col-opt">' + TPC.fmtInt(r.depth_ppm) + "</td>" +
      '<td class="num">' + TPC.fmt(r.snr, 1) + "</td>" +
      '<td class="num col-opt">' + (r.fpp == null ? "–" : prob3(r.fpp)) + "</td>" +
      '<td class="num col-opt">' + TPC.fmt(r.distance_pc, 1) + "</td>" +
      '<td class="num col-opt">' + TPC.fmt(r.tmag, 2) + "</td>" +
      '<td class="col-opt">' + TPC.esc(r.scope) + "</td>" +
      "<td>" + listedHtml(r) + "</td></tr>" +
      (o ? detailHtml(r) : "");
  }

  function kv(label, value) { return "<div><dt>" + label + "</dt><dd>" + value + "</dd></div>"; }
  function detailHtml(r) {
    var p = [
      kv("Period", TPC.pm(r.period_d, r.period_err_d, " d")),
      kv("Mid-transit (BJD<sub>TDB</sub>)", TPC.pm(r.epoch_bjd_tdb, r.epoch_err_d)),
      kv("Duration", TPC.fmt(r.duration_h, 2) + " h"),
      kv("Depth", TPC.fmtInt(r.depth_ppm) + " ppm"),
      kv("Radius", TPC.fmt(r.radius_earth, 2) + " R⊕"),
      kv("TESS sectors", r.sectors),
      kv("TESS mag / distance", TPC.fmt(r.tmag, 2) + " / " + TPC.fmt(r.distance_pc, 0) + " pc"),
      kv("Star temperature", TPC.fmtInt(r.teff_k) + " K"),
      kv("Star radius / mass", TPC.fmt(r.rstar, 2) + " R☉ / " + TPC.fmt(r.mstar, 2) + " M☉"),
      kv("0.4 / 1 / 2 m telescope, S/N", r.ground_snr.map(function (x) { return TPC.fmt(x, 1); }).join(" / ")),
      kv("Smallest telescope", TPC.esc(r.scope))
    ].join("");

    var list = checks(r).map(function (c) {
      return '<li class="ck-' + c[1].replace(" ", "") + '"><span class="ci" aria-hidden="true">' + ICON[c[1]] + '</span><span><span class="cl">' + c[0] +
        '</span> <span class="cs">' + TPC.esc(c[2]) + "</span></span></li>";
    }).join("");

    var facts = [
      kv("Tier", r.tier + (r.reason ? ": " + TPC.esc(r.reason) : "")),
      kv("Listed by", r.is_new ? "none of the public lists checked" : TPC.esc(r.listed_by)),
      kv("Gaia DR4", r.gaia ? "<code>" + TPC.esc(r.gaia) + "</code>" : "–")
    ].join("");

    var url = location.href.split("#")[0] + "#" + r.id;
    return '<tr class="detail" id="d-' + r.id + '"><td colspan="11"><div class="dossier">' +
      '<section aria-label="Parameters and checks"><h3>Signal and star</h3><dl class="kv">' + p + "</dl>" +
      '<h3>Main checks</h3><ul class="checklist">' + list + "</ul>" +
      '<h3>Status</h3><dl class="facts">' + facts + "</dl>" +
      '<div class="dossier-links"><a href="#' + r.id + '" data-copy="' + TPC.esc(url) + '">Copy permalink</a>' +
      (r.tier === "Tier 1" ? '<a href="transits.html#' + r.id + '">Upcoming transits</a>' : "") +
      '<a href="https://exofop.ipac.caltech.edu/tess/target.php?id=' + r.tic + '" target="_blank" rel="noopener">ExoFOP target page</a>' +
      '<a href="https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html?searchQuery=TIC%20' + r.tic + '" target="_blank" rel="noopener">MAST archive</a></div></section>' +
      '<section aria-label="Light curve"><h3>Phase-folded TESS light curve</h3><div class="plots" data-plots="' + r.id + '">' +
      (r.plot ? '<div class="plot-loading">Loading folded light curve…</div>' :
        '<p class="muted small">No light-curve plot is stored for this signal yet.</p>') +
      '</div><div class="sky-box" data-skybox="' + r.id + '"></div><a class="btn btn-small" href="orbits.html#' + r.id + '">See the orbit in 3D</a></section></div></td></tr>';
  }

  function fillPlots(r) {
    var around = document.querySelector('[data-skybox="' + r.id + '"]');
    if (around) TPC.sky(around, r);
    var box = document.querySelector('[data-plots="' + r.id + '"]');
    if (!box || !r.plot) return;
    TPC.signal(r.key).then(function (sig) {
      box = document.querySelector('[data-plots="' + r.id + '"]');
      if (!box) return;
      box.innerHTML = '<figure class="plot">' + TPC.foldPlot(sig) + "<figcaption>TESS data folded so that every transit lines up (points, with 1σ errors), and a simple transit shape fitted to them (green). The band marks the duration.</figcaption></figure>" +
        (sig.transits && sig.transits.t.length ? '<figure class="plot">' + TPC.depthPlot(sig) + "<figcaption>Depth of each transit over time, against the average (dashed line).</figcaption></figure>" : "");
    }).catch(function () {
      box.innerHTML = '<p class="muted small">Folded light-curve preview unavailable for this row.</p>';
    });
  }

  function render() {
    var s = state();
    shown = ROWS.filter(function (r) { return passes(r, s); }).sort(cmp);
    body.innerHTML = shown.length ? shown.map(rowHtml).join("") : '<tr><td colspan="11" class="muted">No candidates match these filters.</td></tr>';
    shown.forEach(function (r) { if (open[r.id]) fillPlots(r); });
    syncQuick();
    var nNew = shown.filter(function (r) { return r.is_new && r.tier === "Tier 1"; }).length;
    $("row-count").textContent = "Showing " + shown.length + " of " + ROWS.length + " signals" + (nNew ? ", " + nNew + " of them new Tier 1 candidates." : ".");
    document.querySelectorAll("#explorer thead th[data-key]").forEach(function (th) {
      th.setAttribute("aria-sort", th.getAttribute("data-key") === sort.key ? (sort.dir > 0 ? "ascending" : "descending") : "none");
    });
  }

  function toggle(id, force, fromHash) {
    var r = ROWS.find(function (x) { return x.id === id; });
    if (!r) return;
    var willOpen = force == null ? !open[id] : force;
    if (willOpen) open[id] = true; else delete open[id];
    var tr = $(id);
    if (tr) {
      var next = tr.nextElementSibling;
      if (next && next.classList.contains("detail")) next.remove();
      tr.classList.toggle("is-open", willOpen);
      tr.querySelector(".expander").setAttribute("aria-expanded", String(willOpen));
      if (willOpen) { tr.insertAdjacentHTML("afterend", detailHtml(r)); fillPlots(r); }
    }
    if (!fromHash) {
      var h = willOpen ? "#" + id : (location.hash === "#" + id ? " " : null);
      if (h) history.replaceState(null, "", h === " " ? location.pathname + location.search + presetHash() : h);
    }
  }

  function fromHash() {
    var name = decodeURIComponent((location.hash || "").slice(1)).toLowerCase().replace(/[\s+_]+/g, "-");
    name = ALIAS[name] || name;
    if (PRESETS[name]) { applyPreset(name); render(); syncHash(); return; }
    var m = (location.hash || "").match(/^#tic-?(\d+)(?:-([\d.]+))?$/);
    if (!m) return;
    var tic = Number(m[1]), per = m[2] ? Number(m[2]) : null;
    var cands = ROWS.filter(function (r) { return r.tic === tic; });
    if (!cands.length) return;
    var r = cands[0];
    if (per != null) cands.forEach(function (c) { if (Math.abs(c.period_d - per) < Math.abs(r.period_d - per)) r = c; });
    if (shown.indexOf(r) < 0) reset(true);
    if (location.hash !== "#" + r.id) history.replaceState(null, "", "#" + r.id);
    toggle(r.id, true, true);
    var tr = $(r.id);
    if (!tr) return;
    tr.scrollIntoView({ block: "start", behavior: TPC.reducedMotion() ? "auto" : "smooth" });
    tr.classList.remove("flash"); void tr.offsetWidth; tr.classList.add("flash");
    tr.querySelector(".expander").focus({ preventScroll: true });
  }

  function reset(silent) {
    $("filters").reset();
    if (!silent) history.replaceState(null, "", location.pathname + location.search);
    render();
  }

  var CSV = ["tic", "planet", "tier", "reason", "listed_by", "ra_deg", "dec_deg", "gaia", "tmag", "distance_pc", "teff_k", "rstar", "mstar",
    "period_d", "period_err_d", "epoch_bjd_tdb", "epoch_err_d", "duration_h", "depth_ppm", "radius_earth", "snr", "fpp", "nfpp", "pod_fpp",
    "pixel_test", "sectors", "scope"];
  function csvCell(v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function download() {
    var lines = [CSV.join(",")].concat(shown.map(function (r) { return CSV.map(function (c) { return csvCell(r[c]); }).join(","); }));
    var blob = new Blob([lines.join("\n") + "\n"], { type: "text/csv" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tess-planet-candidates-filtered.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  $("filters").addEventListener("input", render);
  $("filters").addEventListener("change", function () { render(); syncHash(); });
  qfButtons.forEach(function (b) {
    b.addEventListener("click", function () {
      applyPreset(b.getAttribute("data-preset"));
      render();
      history.replaceState(null, "", location.pathname + location.search + presetHash());
    });
  });
  $("f-reset").addEventListener("click", function () { reset(false); });
  $("f-csv").addEventListener("click", download);
  document.querySelectorAll("#explorer thead th[data-key] button").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.parentElement.getAttribute("data-key");
      if (sort.key === k) sort.dir = -sort.dir; else { sort.key = k; sort.dir = 1; }
      render();
    });
  });
  body.addEventListener("click", function (e) {
    var b = e.target.closest(".expander");
    if (b) { toggle(b.getAttribute("data-id")); return; }
    var c = e.target.closest("[data-copy]");
    if (c && navigator.clipboard) {
      e.preventDefault();
      history.replaceState(null, "", c.getAttribute("href"));
      navigator.clipboard.writeText(c.getAttribute("data-copy")).then(function () {
        var t = c.textContent; c.textContent = "Link copied"; setTimeout(function () { c.textContent = t; }, 1500);
      }, function () {});
    }
  });
  function warm(e) {
    var b = e.target.closest && e.target.closest(".expander");
    if (!b) return;
    var r = ROWS.find(function (x) { return x.id === b.getAttribute("data-id"); });
    if (r && r.plot) TPC.signal(r.key).catch(function () {});
  }
  body.addEventListener("pointerover", warm);
  body.addEventListener("focusin", warm);
  window.addEventListener("hashchange", fromHash);
  var wrap = document.querySelector(".explorer-wrap");
  function fitWidth() { if (wrap) wrap.style.setProperty("--wrap-w", wrap.clientWidth + "px"); }
  fitWidth();
  window.addEventListener("resize", fitWidth);

  TPC.candidates().then(function (rows) {
    ROWS = rows;
    render();
    fromHash();
  }).catch(function (err) {
    body.innerHTML = '<tr><td colspan="11">The candidate table could not be loaded (' + TPC.esc(err.message) + ").</td></tr>";
  });
})();
