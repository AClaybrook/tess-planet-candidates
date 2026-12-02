/* Candidate explorer: quick filters (#new, #strong, #new-strong), filters, sorting, row dossiers,
   permalinks (#tic-<TIC>-<period>) and CSV export. */
(function () {
  "use strict";
  var TPC = window.TPC, $ = function (id) { return document.getElementById(id); };
  var ROWS = [], COLUMNS = [], shown = [], open = {};
  var sort = { key: "tier", dir: 1 };
  var body = $("explorer-body");

  var CHECKS = [
    ["radius", "Radius ≤ 4 R⊕", true], ["snr", "S/N ≥ 9.5", true], ["fpp", "FPP ≤ 0.1", true],
    ["pixels", "Dip on target (pixels)", true], ["sectors", "Per-sector depths agree", true], ["gaia", "No binary sign in Gaia", true],
    ["flipped", "Flipped light curve clean", false], ["tls", "TLS finds the same period", false], ["raw_sap", "Raw vs corrected flux", false]
  ];
  var ICON = { pass: "✓", fail: "✕", caution: "!", "no data": "–" };

  function val(id) { var v = $(id).value.trim(); return v === "" ? null : Number(v); }
  function state() {
    var euBox = $("f-eumemic");
    return {
      q: $("f-q").value.replace(/\D/g, ""),
      tiers: Array.prototype.filter.call(document.querySelectorAll('input[name="tier"]'), function (c) { return c.checked; }).map(function (c) { return c.value; }),
      pmin: val("f-pmin"), pmax: val("f-pmax"), rmin: val("f-rmin"), rmax: val("f-rmax"), dmin: val("f-dmin"), dmax: val("f-dmax"),
      first: $("f-first").checked,
      eumemic: !!(euBox && euBox.checked)
    };
  }
  // quick filters: each sets the tier boxes, "new only", and "listed in eumemic"; the one matching the form is pressed
  var PRESETS = {
    all: { tiers: ["candidate", "strong"], first: false, eumemic: false },
    "new": { tiers: ["candidate", "strong"], first: true, eumemic: false },
    strong: { tiers: ["strong"], first: false, eumemic: false },
    "new-strong": { tiers: ["strong"], first: true, eumemic: false },
    eumemic: { tiers: ["candidate", "strong"], first: false, eumemic: true }
  };
  var qfButtons = document.querySelectorAll("#quick-filters [data-preset]");
  function currentPreset() {
    var s = state(), t = s.tiers.slice().sort().join(",");
    for (var k in PRESETS) if (PRESETS[k].tiers.join(",") === t && PRESETS[k].first === s.first && PRESETS[k].eumemic === s.eumemic) return k;
    return null;
  }
  function applyPreset(k) {
    var p = PRESETS[k];
    document.querySelectorAll('input[name="tier"]').forEach(function (c) { c.checked = p.tiers.indexOf(c.value) >= 0; });
    $("f-first").checked = p.first;
    var euBox = $("f-eumemic");
    if (euBox) euBox.checked = !!p.eumemic;
  }
  function syncQuick() {
    var k = currentPreset();
    qfButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-preset") === k)); });
  }
  function presetHash() { var k = currentPreset(); return k && k !== "all" ? "#" + k : ""; }
  function isRowHash() { return /^#tic-?\d/.test(location.hash || ""); }
  // keep the address in step with the quick filter, unless it is a signal's permalink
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
  function passes(r, s) {
    return (!s.q || String(r.tic).indexOf(s.q) >= 0) && s.tiers.indexOf(r.tier) >= 0 &&
      inRange(r.period_d, s.pmin, s.pmax) && inRange(r.radius_earth, s.rmin, s.rmax) && inRange(r.distance_pc, s.dmin, s.dmax) &&
      (!s.first || r.first_report) && (!s.eumemic || !!(r.eumemic && r.eumemic.listed));
  }
  function cmp(a, b) {
    var k = sort.key, x, y;
    if (k === "tier") { x = (a.tier === "strong" ? 0 : 1) * 1e4 + a.rank; y = (b.tier === "strong" ? 0 : 1) * 1e4 + b.rank; }
    else if (k === "first_report") { x = a.first_report ? 0 : 1; y = b.first_report ? 0 : 1; if (x === y) { x = a.rank; y = b.rank; } }
    else { x = a[k]; y = b[k]; }
    if (x == null && y == null) return a.rank - b.rank;
    if (x == null) return 1;
    if (y == null) return -1;
    return (x < y ? -1 : x > y ? 1 : a.rank - b.rank) * sort.dir;
  }

  function rowHtml(r) {
    var o = !!open[r.id];
    return '<tr class="sig' + (o ? " is-open" : "") + '" id="' + r.id + '">' +
      '<th scope="row"><button type="button" class="expander" aria-expanded="' + o + '" aria-controls="d-' + r.id + '" data-id="' + r.id + '">' +
      '<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>TIC ' + r.tic + "</button></th>" +
      '<td><span class="tier tier-' + r.tier + '">' + r.tier + "</span>" + methodBadge(r) + "</td>" +
      '<td class="num">' + TPC.fmt(r.period_d, 4) + "</td>" +
      '<td class="num">' + TPC.fmt(r.radius_earth, 2) + "</td>" +
      '<td class="num col-opt">' + TPC.fmtInt(r.depth_ppm) + "</td>" +
      '<td class="num">' + TPC.fmt(r.snr, 1) + "</td>" +
      '<td class="num col-opt">' + (r.fpp == null ? "–" : (r.fpp < 0.01 ? r.fpp.toFixed(4) : r.fpp.toFixed(3)) + (r.fpp_with_imaging ? "*" : "")) + "</td>" +
      '<td class="num col-opt">' + TPC.fmt(r.distance_pc, 1) + "</td>" +
      '<td class="num col-opt">' + TPC.fmt(r.tmag, 2) + "</td>" +
      "<td>" + noveltyHtml(r) + "</td></tr>" +
      (o ? detailHtml(r) : "");
  }

  // new, new* (new, but already a SPOC TCE never promoted to a TOI or CTOI) or previously reported
  var NEW_STAR = "new*: flagged by the TESS mission pipeline as a threshold-crossing event (TCE) but never promoted to a TOI or CTOI.";
  function noveltyHtml(r) {
    if (!r.first_report) return '<span class="muted small">previously reported</span>';
    if (r.novelty === "new*") return '<span class="badge badge-first" title="' + TPC.esc(NEW_STAR + " SPOC TCE " + r.spoc_tce) + '">new*</span>';
    return '<span class="badge badge-first">new</span>';
  }

  // waves searched with a different method than the semicoherent search of waves 1-16 (wave 17: stack-slide)
  var STACK_NOTE = "Found by the wave 17 stack-slide search (phase-coherent stack-slide box least squares, empirical flux errors, " +
    "rotational pre-whitening, P/2 and P/3 alias resolution), a different method from the semicoherent search of waves 1–16.";
  function isStack(r) { return /^stack-slide/.test(r.search_method || ""); }
  function methodBadge(r) {
    return isStack(r) ? ' <span class="badge badge-tce badge-method" title="' + TPC.esc(STACK_NOTE) + '">stack-slide</span>' : "";
  }

  function kv(label, value) { return "<div><dt>" + label + "</dt><dd>" + value + "</dd></div>"; }
  function has(col) { return COLUMNS.indexOf(col) >= 0; }
  function detailHtml(r) {
    var p = [
      kv("Period", TPC.pm(r.period_d, r.period_err_d, " d")),
      kv("Epoch (BJD<sub>TDB</sub>)", TPC.pm(r.epoch_bjd_tdb, r.epoch_err_d)),
      kv("Depth", TPC.pm(r.depth_ppm, r.depth_err_ppm, " ppm")),
      kv("Duration", TPC.fmt(r.duration_h, 2) + " h"),
      kv("Radius", TPC.pm(r.radius_earth, r.radius_err_earth, " R⊕")),
      kv("S/N", TPC.fmt(r.snr, 1)),
      kv("Transits in data", r.n_transits == null ? "–" : r.n_transits),
      kv("Insolation", r.insolation_earth == null ? "–" : TPC.fmt(r.insolation_earth, r.insolation_earth < 10 ? 2 : 0) + " S⊕"),
      kv("FPP (TRICERATOPS)", r.fpp == null ? "–" : r.fpp + (r.fpp_with_imaging ? " (with imaging)" : "")),
      kv("Target pixel S/N", TPC.fmt(r.target_pixel_snr, 1)),
      kv("Gaia RUWE", TPC.fmt(r.gaia_ruwe, 2)),
      kv("TESS magnitude", TPC.fmt(r.tmag, 2)),
      kv("T<sub>eff</sub>", r.teff_k == null ? "–" : TPC.fmtInt(r.teff_k) + " K"),
      kv("Stellar radius", TPC.fmt(r.rstar_rsun, 3) + " R☉"),
      kv("Distance", r.distance_pc == null ? "–" : TPC.fmt(r.distance_pc, 1) + " pc")
    ].join("");
    var checks = CHECKS.map(function (c) {
      var st = r["check_" + c[0]] || "no data", cls = "ck-" + st.replace(" ", "");
      return '<li class="' + cls + '"><span class="ci" aria-hidden="true">' + (ICON[st] || "?") + '</span><span><span class="cl">' + c[1] +
        '</span> <span class="cs">' + st + (c[2] ? "" : " · not a tier criterion") + '</span><span class="cd" data-check="' + c[0] + '"></span></span></li>';
    }).join("");
    var failed = r.checks_failed ? r.checks_failed.split(/;\s*/).join(", ") : "none";
    var eu = r.eumemic, euText = !eu ? "not checked" : eu.listed ? "listed" + (eu.tier ? " (their tier " + TPC.esc(eu.tier) + ")" : " (signal-level tables)") : "not listed";
    if (eu && eu.other) euText += "; also lists " + TPC.esc(eu.other);
    var facts = [
      kv("Strong criteria missed", TPC.esc(failed)),
      // search method and SPOC TCE match are columns of the live list only; a frozen release without them shows neither row
      has("search_method") ? kv("Search", r.search_method ? (isStack(r) ? '<span class="badge badge-tce badge-method">stack-slide</span> wave 17 <span class="small muted">' +
        TPC.esc(STACK_NOTE) + ' (<a href="pipeline.html#st-search">Methods</a>)</span>' : "semicoherent box search (waves 1–16)") : "–") : "",
      kv("Novelty", noveltyHtml(r) + (r.novelty === "new*" ? ' <span class="small muted">' + TPC.esc(NEW_STAR) + "</span>" : "")),
      kv("First listed by", r.previously_listed ? TPC.esc(r.previously_listed) : "–"),
      kv("Known TOI on this star", r.known_toi_on_star ? TPC.esc(r.known_toi_on_star) : "none"),
      has("spoc_tce") ? kv("SPOC TCE", r.spoc_tce ? '<span class="badge badge-tce">SPOC TCE</span> ' + TPC.esc(r.spoc_tce) + " (public MAST SPOC threshold-crossing event; not a TOI)" : "none matched") : "",
      kv("eumemic/exoplanets", euText + ' (<a href="pipeline.html#comparison">summary</a>)'),
      kv("Raw SAP check", TPC.esc(r.raw_sap_check || "–"))
    ].join("");
    var url = location.href.split("#")[0] + "#" + r.id;
    return '<tr class="detail" id="d-' + r.id + '"><td colspan="10"><div class="dossier">' +
      '<section aria-label="Parameters and checks"><h3>Key parameters</h3><dl class="kv">' + p + "</dl>" +
      "<h3>Checks</h3><ul class=\"checklist\">" + checks + "</ul>" +
      '<h3>Status</h3><dl class="facts">' + facts + "</dl>" +
      '<p class="why" data-why></p>' +
      '<div class="dossier-links"><a href="#' + r.id + '" data-copy="' + TPC.esc(url) + '">Permalink</a>' +
      (r.tier === "strong" ? '<a href="transits.html#' + r.id + '">Strong transits</a>' : "") +
      '<a href="https://exofop.ipac.caltech.edu/tess/target.php?id=' + r.tic + '" rel="noopener">ExoFOP target page</a></div></section>' +
      '<section aria-label="Light curve"><h3>Folded light curve</h3><div class="plots" data-plots="' + r.id + '">' +
      (r.plot ? '<div class="plot-loading">Loading light curve…</div>' : '<p class="muted small">No light-curve panel for this signal yet: it was vetted in the separate sibling search.</p>') +
      "</div></section></div></td></tr>";
  }

  function fillPlots(r) {
    var box = document.querySelector('[data-plots="' + r.id + '"]');
    if (!box || !r.plot) return;
    TPC.signal(r.key).then(function (sig) {
      box = document.querySelector('[data-plots="' + r.id + '"]');
      if (!box) return;
      box.innerHTML = '<figure class="plot">' + TPC.foldPlot(sig) + "<figcaption>Median of " + sig.n_obs + " observed transits per 10-minute slice (points, 1σ errors) and the fitted model (line); the shaded band is the fitted duration.</figcaption></figure>" +
        (sig.transits && sig.transits.t.length ? '<figure class="plot">' + TPC.depthPlot(sig) + "<figcaption>Depth of each observed transit with its 1σ error; dashed line: the fitted depth. A planet gives the same depth every time.</figcaption></figure>" : "");
      var row = $("d-" + r.id);
      if (!row) return;
      if (sig.why) row.querySelector("[data-why]").textContent = sig.why;
      Object.keys(sig.checks || {}).forEach(function (k) {
        var el = row.querySelector('[data-check="' + k + '"]');
        if (el) el.textContent = sig.checks[k];
      });
    }).catch(function () {
      box.innerHTML = '<p class="muted small">The light-curve file could not be loaded.</p>';
    });
  }

  function render() {
    var s = state();
    shown = ROWS.filter(function (r) { return passes(r, s); }).sort(cmp);
    body.innerHTML = shown.length ? shown.map(rowHtml).join("") : '<tr><td colspan="10" class="muted">No signals match these filters.</td></tr>';
    shown.forEach(function (r) { if (open[r.id]) fillPlots(r); });
    syncQuick();
    $("row-count").textContent = "Showing " + shown.length + " of " + ROWS.length + " signals" +
      (shown.length ? " (" + shown.filter(function (r) { return r.tier === "strong"; }).length + " strong, " + shown.filter(function (r) { return r.first_report; }).length + " new" +
        (function (k) { return k ? ", " + k + " of them new*" : ""; })(shown.filter(function (r) { return r.novelty === "new*"; }).length) + ")" : "") + ".";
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
    if (PRESETS[name]) {
      applyPreset(name);
      render();
      syncHash();
      return;
    }
    var m = (location.hash || "").match(/^#tic-?(\d+)(?:-([\d.]+))?$/);
    if (!m) return;
    var tic = Number(m[1]), per = m[2] ? Number(m[2]) : null;
    var cands = ROWS.filter(function (r) { return r.tic === tic; });
    if (!cands.length) return;
    var r = cands[0];
    if (per != null) cands.forEach(function (c) { if (Math.abs(c.period_d - per) < Math.abs(r.period_d - per)) r = c; });
    if (shown.indexOf(r) < 0) { reset(true); }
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
    a.download = "tess-kmdwarf-candidates-filtered.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  // ---------- events
  $("filters").addEventListener("input", render);
  $("filters").addEventListener("change", function () { render(); syncHash(); });
  qfButtons.forEach(function (b) {
    b.addEventListener("click", function () {
      applyPreset(b.getAttribute("data-preset"));
      render();
      var h = presetHash();
      history.replaceState(null, "", location.pathname + location.search + h);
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
  // warm the plot cache when a pointer or focus reaches a row, so opening it is instant
  function warm(e) {
    var b = e.target.closest && e.target.closest(".expander");
    if (!b) return;
    var r = ROWS.find(function (x) { return x.id === b.getAttribute("data-id"); });
    if (r && r.plot) TPC.signal(r.key).catch(function () {});
  }
  body.addEventListener("pointerover", warm);
  body.addEventListener("focusin", warm);
  window.addEventListener("hashchange", fromHash);
  // keep each open dossier as wide as the visible part of the scrolling table, not the whole table
  var wrap = document.querySelector(".explorer-wrap");
  function fitWidth() { if (wrap) wrap.style.setProperty("--wrap-w", wrap.clientWidth + "px"); }
  fitWidth();
  window.addEventListener("resize", fitWidth);

  Promise.all([TPC.candidates(), TPC.columnsOf()]).then(function (res) {
    ROWS = res[0]; COLUMNS = res[1];
    render();
    fromHash();
  }).catch(function (err) {
    body.innerHTML = '<tr><td colspan="10">The candidate table could not be loaded (' + TPC.esc(err.message) + ").</td></tr>";
  });
})();
