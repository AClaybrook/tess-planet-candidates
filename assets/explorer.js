/* Candidate explorer: quick presets, multi-field filters, sorting, rich 7-check dossiers,
   inline-SVG folded light curves, permalinks (#tic-<TIC>-<period>) and filtered CSV export. */
(function () {
  "use strict";
  var TPC = window.TPC, $ = function (id) { return document.getElementById(id); };
  var ROWS = [], COLUMNS = [], shown = [], open = {};
  var sort = { key: "tier", dir: 1 };
  var body = $("explorer-body");

  var CHECKS = [
    ["snr", "S/N ≥ 9.5"],
    ["pixels", "Pixel fit ≥ 6σ, clean"],
    ["fpp", "FPP < 0.10 & NFPP < 0.01"],
    ["gaia", "Gaia DR3 RUWE < 1.4, single"],
    ["sap", "Calm-sky raw SAP ≥ 3σ"],
    ["holdout", "Left-out sector p < 0.05"],
    ["size", "Radius ≤ 4.0 R⊕"]
  ];
  var ICON = { pass: "✓", fail: "✕", caution: "!", "no data": "–" };
  var LABEL = { pass: "Green (pass)", caution: "Yellow (inconclusive)", fail: "Red (counter-evidence)", "no data": "Gray (no data)" };

  function val(id) { var v = $(id).value.trim(); return v === "" ? null : Number(v); }
  function state() {
    return {
      q: $("f-q").value.trim().toLowerCase(),
      tiers: Array.prototype.filter.call(document.querySelectorAll('input[name="tier"]'), function (c) { return c.checked; }).map(function (c) { return c.value; }),
      pmin: val("f-pmin"), pmax: val("f-pmax"),
      rmin: val("f-rmin"), rmax: val("f-rmax"),
      dmin: val("f-dmin"), dmax: val("f-dmax"),
      scope: $("f-scope").value,
      unlisted: $("f-unlisted").checked,
      toiHost: $("f-toi").checked,
      hz: $("f-hz").checked,
      green: $("f-green").checked
    };
  }

  var PRESETS = {
    all: { tiers: ["candidate", "strong"], scope: "", unlisted: false, toiHost: false, hz: false, green: false },
    strong: { tiers: ["strong"], scope: "", unlisted: false, toiHost: false, hz: false, green: false },
    "unlisted-strong": { tiers: ["strong"], scope: "", unlisted: true, toiHost: false, hz: false, green: false },
    ground: { tiers: ["candidate", "strong"], scope: "2.0", unlisted: false, toiHost: false, hz: false, green: false },
    companions: { tiers: ["candidate", "strong"], scope: "", unlisted: false, toiHost: true, hz: false, green: false },
    hz: { tiers: ["candidate", "strong"], scope: "", unlisted: false, toiHost: false, hz: true, green: false },
    green: { tiers: ["candidate", "strong"], scope: "", unlisted: false, toiHost: false, hz: false, green: true }
  };

  var qfButtons = document.querySelectorAll("#quick-filters [data-preset]");
  function currentPreset() {
    var s = state(), t = s.tiers.slice().sort().join(",");
    if (s.q || s.pmin != null || s.pmax != null || s.rmin != null || s.rmax != null || s.dmin != null || s.dmax != null) return null;
    for (var k in PRESETS) {
      var p = PRESETS[k];
      if (p.tiers.join(",") === t && p.scope === s.scope && p.unlisted === s.unlisted && p.toiHost === s.toiHost && p.hz === s.hz && p.green === s.green) return k;
    }
    return null;
  }
  function applyPreset(k) {
    var p = PRESETS[k];
    $("filters").reset();
    document.querySelectorAll('input[name="tier"]').forEach(function (c) { c.checked = p.tiers.indexOf(c.value) >= 0; });
    $("f-scope").value = p.scope;
    $("f-unlisted").checked = p.unlisted;
    $("f-toi").checked = p.toiHost;
    $("f-hz").checked = p.hz;
    $("f-green").checked = p.green;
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
    var qMatch = !s.q || (qDigits && String(r.tic).indexOf(qDigits) >= 0) ||
      (r.target_group && r.target_group.toLowerCase().indexOf(s.q) >= 0) ||
      (r.toi_siblings && r.toi_siblings.toLowerCase().indexOf(s.q) >= 0);
    return qMatch && s.tiers.indexOf(r.tier) >= 0 &&
      inRange(r.period_d, s.pmin, s.pmax) && inRange(r.radius_earth, s.rmin, s.rmax) && inRange(r.distance_pc, s.dmin, s.dmax) &&
      scopeOk(r.min_aperture_m, s.scope) &&
      (!s.unlisted || r.unlisted_exofop) &&
      (!s.toiHost || r.known_toi_host || r.known_ctoi_host) &&
      (!s.hz || r.in_hz) &&
      (!s.green || r.traffic_light === "green");
  }

  function cmp(a, b) {
    var k = sort.key, x, y;
    if (k === "tier") { x = (a.tier === "strong" ? 0 : 1) * 1e4 + a.rank; y = (b.tier === "strong" ? 0 : 1) * 1e4 + b.rank; }
    else if (k === "min_aperture_m") { x = TPC.scopeRank(a.min_aperture_m); y = TPC.scopeRank(b.min_aperture_m); }
    else if (k === "traffic_light") {
      var ord = { green: 0, yellow: 1, red: 2 };
      x = ord[a.traffic_light] != null ? ord[a.traffic_light] : 3;
      y = ord[b.traffic_light] != null ? ord[b.traffic_light] : 3;
    } else { x = a[k]; y = b[k]; }
    if (x == null && y == null) return a.rank - b.rank;
    if (x == null) return 1;
    if (y == null) return -1;
    return (x < y ? -1 : x > y ? 1 : a.rank - b.rank) * sort.dir;
  }

  function gradeHtml(r) {
    var g = r.traffic_light || "yellow";
    var badge = '<span class="grade-dot grade-' + g + '" title="Overall readiness: ' + g + '"></span>' +
      '<span class="code-mini" title="7 checks: S/N, Pix, FPP, Gaia, SAP, Holdout, Size">' + TPC.esc(r.check_code) + "</span>";
    if (r.tier === "strong" && r.unlisted_exofop) badge += ' <span class="badge badge-first">unlisted</span>';
    else if (r.in_hz) badge += ' <span class="badge badge-first">HZ</span>';
    return badge;
  }

  function rowHtml(r) {
    var o = !!open[r.id];
    return '<tr class="sig' + (o ? " is-open" : "") + '" id="' + r.id + '">' +
      '<th scope="row"><button type="button" class="expander" aria-expanded="' + o + '" aria-controls="d-' + r.id + '" data-id="' + r.id + '">' +
      '<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>TIC ' + r.tic + "</button></th>" +
      '<td><span class="tier tier-' + r.tier + '">' + r.tier + "</span></td>" +
      '<td class="num">' + TPC.fmt(r.period_d, 4) + "</td>" +
      '<td class="num">' + TPC.fmt(r.radius_earth, 2) + "</td>" +
      '<td class="num col-opt">' + TPC.fmtInt(r.depth_ppm) + "</td>" +
      '<td class="num">' + TPC.fmt(r.snr, 1) + "</td>" +
      '<td class="num col-opt">' + (r.fpp == null ? "–" : (r.fpp < 0.01 ? r.fpp.toFixed(4) : r.fpp.toFixed(3))) + "</td>" +
      '<td class="num col-opt">' + TPC.fmt(r.distance_pc, 1) + "</td>" +
      '<td class="num col-opt">' + TPC.fmt(r.tmag, 2) + "</td>" +
      '<td class="col-opt">' + TPC.esc(r.min_aperture_m || "–") + "</td>" +
      "<td>" + gradeHtml(r) + "</td></tr>" +
      (o ? detailHtml(r) : "");
  }

  function kv(label, value) { return "<div><dt>" + label + "</dt><dd>" + value + "</dd></div>"; }
  function detailHtml(r) {
    var p = [
      kv("Period", TPC.pm(r.period_d, r.period_err_d, " d")),
      kv("Epoch (BJD<sub>TDB</sub>)", TPC.pm(r.epoch_bjd_tdb, r.epoch_err_d)),
      kv("Depth", TPC.pm(r.depth_ppm, r.depth_err_ppm, " ppm")),
      kv("Duration", TPC.fmt(r.duration_h, 2) + " h"),
      kv("Radius", TPC.pm(r.radius_earth, r.radius_err_earth, " R⊕")),
      kv("Transit S/N", TPC.fmt(r.snr, 1)),
      kv("Transits", r.n_transits == null ? "–" : r.n_transits),
      kv("Insolation", r.insolation_earth == null ? "–" : TPC.fmt(r.insolation_earth, r.insolation_earth < 10 ? 2 : 0) + " S⊕" + (r.in_hz ? " (HZ)" : "")),
      kv("Eq. temp. (A=0.3)", r.teq_k == null ? "–" : TPC.fmtInt(r.teq_k) + " K"),
      kv("FPP / NFPP", (r.fpp == null ? "–" : r.fpp.toFixed(4)) + " / " + (r.nfpp == null ? "–" : r.nfpp.toFixed(4))),
      kv("Pixel S/N", TPC.fmt(r.target_pixel_snr, 1)),
      kv("Gaia RUWE", TPC.fmt(r.gaia_ruwe, 2)),
      kv("Raw SAP (calm / all)", TPC.fmt(r.sap_calm_sigma, 1) + "σ / " + TPC.fmt(r.sap_all_sigma, 1) + "σ"),
      kv("TESS mag / Dist.", TPC.fmt(r.tmag, 2) + " / " + TPC.fmt(r.distance_pc, 1) + " pc"),
      kv("Host T<sub>eff</sub> / R<sub>*</sub>", (r.teff_k == null ? "–" : TPC.fmtInt(r.teff_k) + " K") + " / " + TPC.fmt(r.rstar_rsun, 2) + " R☉"),
      kv("0.4 / 1.0 / 2.0 m S/N", TPC.fmt(r.ground_snr_0p4m, 1) + " / " + TPC.fmt(r.ground_snr_1p0m, 1) + " / " + TPC.fmt(r.ground_snr_2p0m, 1)),
      kv("Smallest scope (S/N ≥ 5)", TPC.esc(r.min_aperture_m || "–")),
      kv("Est. RV K", r.rv_k_ms == null ? "–" : TPC.fmt(r.rv_k_ms, 2) + " m/s")
    ].join("");

    var checks = CHECKS.map(function (c) {
      var st = r["check_" + c[0]] || "no data", cls = "ck-" + st.replace(" ", "");
      return '<li class="' + cls + '"><span class="ci" aria-hidden="true">' + (ICON[st] || "?") + '</span><span><span class="cl">' + c[1] +
        '</span> <span class="cs">' + (LABEL[st] || st) + "</span></span></li>";
    }).join("");

    var siblings = [];
    if (r.toi_siblings) siblings.push("TOI: " + r.toi_siblings);
    if (r.ctoi_siblings) siblings.push("CTOI: " + r.ctoi_siblings);
    var auditStr = r.audit_verdict ? (r.audit_verdict + (r.audit_flags ? " (" + r.audit_flags + ")" : "")) : "Tier 2 (not in 60/60 Tier 1 archival audit)";
    var facts = [
      kv("Target group", "<code>" + TPC.esc(r.target_group) + "</code>"),
      kv("ExoFOP listing", r.unlisted_exofop ? '<span class="badge badge-first">Unlisted on ExoFOP</span>' : "Matches listed ExoFOP TOI/CTOI"),
      kv("Known host TOI/CTOI", siblings.length ? TPC.esc(siblings.join("; ")) : "none"),
      kv("Independent archival audit", TPC.esc(auditStr)),
      kv("Catalog flags", r.catalog_flags ? "<code>" + TPC.esc(r.catalog_flags) + "</code>" : "none")
    ].join("");

    var url = location.href.split("#")[0] + "#" + r.id;
    return '<tr class="detail" id="d-' + r.id + '"><td colspan="11"><div class="dossier">' +
      '<section aria-label="Parameters and checks"><h3>Key parameters &amp; follow-up</h3><dl class="kv">' + p + "</dl>" +
      '<h3>Seven readiness checks (<code>' + TPC.esc(r.check_code) + '</code>)</h3><ul class="checklist">' + checks + "</ul>" +
      '<h3>Provenance &amp; audit</h3><dl class="facts">' + facts + "</dl>" +
      '<div class="dossier-links"><a href="#' + r.id + '" data-copy="' + TPC.esc(url) + '">Copy permalink</a>' +
      (r.tier === "strong" ? '<a href="transits.html#' + r.id + '">Upcoming transits</a>' : "") +
      '<a href="https://exofop.ipac.caltech.edu/tess/target.php?id=' + r.tic + '" target="_blank" rel="noopener">ExoFOP target page</a>' +
      '<a href="https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html?searchQuery=TIC%20' + r.tic + '" target="_blank" rel="noopener">MAST archive</a></div></section>' +
      '<section aria-label="Light curve"><h3>Phase-folded TESS light curve</h3><div class="plots" data-plots="' + r.id + '">' +
      (r.plot ? '<div class="plot-loading">Loading folded light curve…</div>' :
        '<p class="muted small">Interactive light-curve preview is pre-rendered for ' + document.querySelector('[data-stat="n_with_plots"]').textContent +
        ' cached targets (including our six showcase Tier 1 targets in <a href="figures/fig8_showcase_lightcurves.png">Figure 8</a>). Full ephemerides and raw-flux verification are listed in the dossier and in <a href="data/tier1_strong_candidates.csv">tier1_strong_candidates.csv</a> / <a href="data/tier2_candidates.csv">tier2_candidates.csv</a>.</p>') +
      "</div></section></div></td></tr>";
  }

  function fillPlots(r) {
    var box = document.querySelector('[data-plots="' + r.id + '"]');
    if (!box || !r.plot) return;
    TPC.signal(r.key).then(function (sig) {
      box = document.querySelector('[data-plots="' + r.id + '"]');
      if (!box) return;
      box.innerHTML = '<figure class="plot">' + TPC.foldPlot(sig) + "<figcaption>Binned median of " + sig.n_obs + " observed TESS transits (±1σ errors) with fitted trapezoidal transit model (green line) and duration band.</figcaption></figure>" +
        (sig.transits && sig.transits.t.length ? '<figure class="plot">' + TPC.depthPlot(sig) + "<figcaption>Individual transit depths (±1σ) over time against the fitted catalog depth (dashed line).</figcaption></figure>" : "");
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
    var nStrong = shown.filter(function (r) { return r.tier === "strong"; }).length;
    var nGround = shown.filter(function (r) { return TPC.scopeRank(r.min_aperture_m) <= 3; }).length;
    $("row-count").textContent = "Showing " + shown.length + " of " + ROWS.length + " primary candidates" +
      (shown.length ? " (" + nStrong + " Tier 1 Strong, " + nGround + " reachable with ≤ 2 m ground telescopes)." : ".");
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

  function csvCell(v) { return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function download() {
    var lines = [COLUMNS.map(csvCell).join(",")].concat(shown.map(function (r) { return r.raw.map(csvCell).join(","); }));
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

  Promise.all([TPC.candidates(), TPC.columnsOf()]).then(function (res) {
    ROWS = res[0]; COLUMNS = res[1];
    render();
    fromHash();
  }).catch(function (err) {
    body.innerHTML = '<tr><td colspan="11">The candidate table could not be loaded (' + TPC.esc(err.message) + ").</td></tr>";
  });
})();
