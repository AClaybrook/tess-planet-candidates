/* orbits.html: one star at a time, with an address of its own (#tic-262843927, or #tic-262843927-30.2344 for one signal). */
(function () {
  "use strict";
  const TPC = window.TPC, $ = id => document.getElementById(id);
  const FIGURE = { 159717868: ["figures/fig6_orbits_over_roman.png", "Figure 7 of the paper"], 43612348: ["figures/fig5_giant_and_inner_planet.png", "Figure 6 of the paper"],
    262843927: ["figures/fig4_transits.png", "Figure 5 of the paper"] };
  const STAND_OUT = [262843927, 43612348, 159717868], COUNT = ["", "One signal", "Two signals", "Three signals"];
  const select = $("star");
  let rows = [], order = [];
  const view = TPC.orbitView($("view"), { title: false, onselect: (row, sys) => { history.replaceState(null, "", "#" + (sys.planets.length > 1 ? row.id : "tic-" + row.tic)); facts(row); } });

  function options() {
    const stars = new Map(); rows.forEach(r => { if (!stars.has(r.tic)) stars.set(r.tic, []); stars.get(r.tic).push(r); });
    const left = new Set(stars.keys());
    const group = (name, keep) => {
      const mine = [...left].filter(t => keep(stars.get(t), t)); mine.forEach(t => { left.delete(t); order.push(t); });
      return `<optgroup label="${name}">` + mine.map(t => { const n = stars.get(t).length; return `<option value="${t}">${t}${n > 1 ? `, ${n} signals` : ""}</option>`; }).join("") + "</optgroup>";
    };
    select.innerHTML = group("Systems that stand out", (s, t) => STAND_OUT.includes(t)) + group("The six strongest new candidates", s => s.some(r => r.strongest)) +
      group("Other new Tier 1 candidates", s => s.some(r => r.is_new && r.tier === "Tier 1")) + group("Other Tier 1 candidates", s => s.some(r => r.tier === "Tier 1")) +
      group("Tier 2, Tier 3 and on ExoFOP", () => true);
  }

  function facts(r) {
    const kv = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`, p = TPC.orbit.candidate(r), prob = x => x == null ? "–" : x < .01 ? x.toFixed(4) : x.toFixed(3);
    const mine = rows.filter(x => x.tic === r.tic), fig = FIGURE[r.tic];
    $("page-title").textContent = "TIC " + r.tic;
    document.title = `TIC ${r.tic} · Orbits · TESS Nearby-Star Transit Survey`;
    $("star-line").textContent = `${COUNT[mine.length] || mine.length + " signals"} on a star of ${TPC.fmtInt(r.teff_k)} K and ${TPC.fmt(r.rstar, 2)} Sun radii, ${TPC.fmt(r.distance_pc, 0)} parsecs away.`;
    TPC.sky($("sky"), r);
    $("facts").innerHTML = `<h2>The ${r.period_d.toFixed(2)}-day signal</h2><dl class="kv">` +
      kv("Tier", r.tier) + kv("Period", TPC.pm(r.period_d, r.period_err_d, " days")) + kv("Radius", r.radius_err_earth ? `${TPC.round1(r.radius_earth)} ± ${TPC.round1(r.radius_err_earth)} Earth radii` : `${TPC.round1(r.radius_earth)} Earth radii`) +
      kv("Depth", TPC.fmtInt(r.depth_ppm) + " ppm") + kv("Duration", r.duration_h.toFixed(1) + " hours") + kv("S/N", r.snr.toFixed(1)) +
      kv("Orbit radius", `${p.a.toFixed(1)} star radii${p.fitted ? "" : ", from the period"}`) + kv("Impact parameter", p.fitted ? r.impact_parameter.toFixed(2) : "not fitted") + kv("False-positive probability", prob(r.fpp)) + "</dl>" +
      `<div class="cta-row"><a class="btn btn-small" href="candidates.html#${r.id}">Checks and details</a>` + (r.tier === "Tier 1" ? `<a class="action-link" href="transits.html#${r.id}">Upcoming transits</a>` : "") +
      (fig ? `<a class="action-link" href="${fig[0]}">${fig[1]}</a>` : "") + "</div>";
  }

  function fromHash() {
    const m = (location.hash || "").match(/^#tic-?(\d+)(?:-([\d.]+))?$/i), tic = m && order.includes(+m[1]) ? +m[1] : STAND_OUT[0];
    const mine = rows.filter(r => r.tic === tic), near = m && m[2] ? mine.reduce((a, b) => Math.abs(b.period_d - m[2]) < Math.abs(a.period_d - m[2]) ? b : a) : null;
    select.value = tic;
    view.show(tic, near && near.id).then(row => { if (row) facts(row); });
  }
  const to = tic => { history.pushState(null, "", "#tic-" + tic); fromHash(); };
  const step = n => to(order[(order.indexOf(+select.value) + n + order.length) % order.length]);
  select.addEventListener("change", () => to(select.value));
  $("star-prev").addEventListener("click", () => step(-1));
  $("star-next").addEventListener("click", () => step(1));
  window.addEventListener("popstate", fromHash);

  TPC.candidates().then(all => { rows = all; options(); fromHash(); })
    .catch(err => { $("facts").innerHTML = `<p>The catalog could not be loaded (${TPC.esc(err.message)}).</p>`; });
})();
