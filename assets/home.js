/* Overview page: the orbit view with a few systems to pick from, the six strongest new candidates, and a map of every signal. */
(function () {
  "use strict";
  const TPC = window.TPC, $ = id => document.getElementById(id);
  const picks = [...document.querySelectorAll(".pick")];

  // The view starts when it comes near the screen.
  const box = $("view");
  new IntersectionObserver((seen, watch) => {
    if (!seen.some(e => e.isIntersecting)) return;
    watch.disconnect();
    const view = TPC.orbitView(box, { link: true });
    const show = b => { picks.forEach(p => p.setAttribute("aria-pressed", String(p === b))); return view.show(b.dataset.tic, b.dataset.id); };
    picks.forEach(b => b.addEventListener("click", () => show(b)));
    show(picks[0]).catch(() => { box.innerHTML = '<p class="ov-note">The catalog could not be loaded.</p>'; });
  }, { rootMargin: "300px" }).observe(box);

  /* ---------- the six strongest ---------- */
  function mini(sig) {
    const w = 320, h = 130, win = Math.min(sig.win_h, 2.2 * sig.dur_h), pts = sig.fold.h.map((x, i) => [x, sig.fold.y[i], sig.fold.e[i]]).filter(p => Math.abs(p[0]) <= win);
    const lo = Math.min(-1.3 * sig.depth, ...pts.map(p => p[1] - p[2])), hi = Math.max(.3 * sig.depth, ...pts.map(p => p[1] + p[2]));
    const X = x => (w / 2 + x / win * (w / 2 - 6)).toFixed(1), Y = y => (6 + (hi - y) / (hi - lo) * (h - 12)).toFixed(1);
    const line = sig.model.h.map((x, i) => [x, sig.model.y[i]]).filter(p => Math.abs(p[0]) <= win).map(p => X(p[0]) + " " + Y(p[1])).join("L");
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Folded TESS light curve with the fitted transit"><path class="pl-err" d="${pts.map(p => `M${X(p[0])} ${Y(p[1] - p[2])}V${Y(p[1] + p[2])}`).join("")}"/>` +
      pts.map(p => `<circle class="pl-pt" cx="${X(p[0])}" cy="${Y(p[1])}" r="2.2"/>`).join("") + `<path class="ov-model" style="--ov:var(--ov-1)" d="M${line}"/></svg>`;
  }
  function six(rows) {
    const best = rows.filter(r => r.strongest).sort((a, b) => a.fpp - b.fpp);
    $("six").innerHTML = best.map(r => `<a class="six-card" href="orbits.html#${r.id}"><strong>TIC ${r.tic}<span>See the orbit</span></strong><div data-mini="${r.key}"><svg viewBox="0 0 320 130" aria-hidden="true"></svg></div>` +
      `<dl><div><dt>Radius</dt><dd>${TPC.round1(r.radius_earth)} ± ${TPC.round1(r.radius_err_earth)} Earth radii</dd></div><div><dt>Period</dt><dd>${r.period_d.toFixed(1)} days</dd></div><div><dt>Distance</dt><dd>${r.distance_pc.toFixed(0)} pc</dd></div></dl></a>`).join("");
    best.forEach(r => TPC.signal(r.key).then(sig => { document.querySelector(`[data-mini="${r.key}"]`).innerHTML = mini(sig); }).catch(() => {}));
  }

  /* ---------- the map ---------- */
  const STAR = "M0-7.5L2.2-2.4 7.6-2 3.5 1.6 4.8 7 0 4.1-4.8 7-3.5 1.6-7.6-2-2.2-2.4Z";
  const shape = r => r.strongest ? `<path class="m-new" d="${STAR}"/>` : r.is_new && r.tier === "Tier 1" ? '<path class="m-new" d="M0-5L5 0 0 5-5 0Z"/>' : r.tier === "Tier 1" ? '<circle class="m-tier1" r="3.8"/>' : '<circle class="m-other" r="3"/>';
  const rank = r => r.strongest ? 3 : r.is_new && r.tier === "Tier 1" ? 2 : r.tier === "Tier 1" ? 1 : 0;
  function map(rows) {
    const plot = $("map-plot"), tip = $("map-tip"), sorted = rows.slice().sort((a, b) => rank(a) - rank(b));
    let spots = [];
    function draw() {
      const w = plot.clientWidth, h = plot.clientHeight, l = 46, r = 12, top = 8, bottom = 44, lx = Math.log(.18), hx = Math.log(260), ly = Math.log(.6), hy = Math.log(17);
      const X = p => l + (Math.log(p) - lx) / (hx - lx) * (w - l - r), Y = q => top + (hy - Math.log(q)) / (hy - ly) * (h - top - bottom);
      const out = [];
      [.2, .5, 1, 2, 5, 10, 20, 50, 100, 200].forEach(v => out.push(`<path class="pl-grid" d="M${X(v).toFixed(1)} ${top}V${h - bottom}"/>` + (w > 480 || ![.5, 5, 50].includes(v) ? `<text class="pl-tick" x="${X(v).toFixed(1)}" y="${h - bottom + 17}" text-anchor="middle">${v}</text>` : "")));
      [1, 2, 4, 8, 16].forEach(v => out.push(`<path class="pl-grid" d="M${l} ${Y(v).toFixed(1)}H${w - r}"/><text class="pl-tick" x="${l - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v}</text>`));
      [["Earth", 1], ["Neptune", 3.88], ["Jupiter", 11.21]].forEach(n => out.push(`<path class="pl-zero" d="M${l} ${Y(n[1]).toFixed(1)}H${w - r}"/><text class="pl-tick" x="${w - r - 4}" y="${(Y(n[1]) - 5).toFixed(1)}" text-anchor="end">${n[0]} Size</text>`));
      out.push(`<path class="pl-axis" d="M${l} ${h - bottom}H${w - r}"/><text class="pl-label" x="${(l + w - r) / 2}" y="${h - 7}" text-anchor="middle">Orbital Period (days)</text><text class="pl-label" transform="translate(12 ${(top + h - bottom) / 2}) rotate(-90)" text-anchor="middle">Radius (Earth radii)</text>`);
      spots = sorted.map(q => ({ r: q, x: X(q.period_d), y: Y(q.radius_earth) }));
      spots.forEach(s => out.push(`<a href="orbits.html#${s.r.id}" tabindex="-1" transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})">${shape(s.r)}</a>`));
      plot.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Every signal in the catalog by orbital period and radius. The same values are in the candidate table.">${out.join("")}</svg>`;
      spots.forEach((s, i) => { s.node = plot.querySelectorAll("a")[i]; });
    }
    let near = null;
    const leave = () => { if (near) near.node.classList.remove("is-near"); near = null; tip.hidden = true; };
    const find = e => { const b = plot.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = 20; spots.forEach(s => { const k = Math.hypot(s.x - x, s.y - y) - rank(s.r); if (k < d) { d = k; best = s; } }); return best; };
    const point = e => {
      const s = find(e); if (s === near) return; leave(); if (!s) return;
      near = s; s.node.classList.add("is-near");
      tip.innerHTML = `<b>TIC ${s.r.tic}</b>${s.r.period_d.toFixed(1)} days, ${TPC.round1(s.r.radius_earth)} Earth radii<br>${s.r.tier}${s.r.is_new ? ", new" : ""}`; tip.hidden = false;
      const x = plot.offsetLeft + s.x; tip.style.top = plot.offsetTop + Math.max(0, s.y - 72) + "px"; tip.style.left = clampX(x) + "px";
    };
    const clampX = x => Math.max(4, Math.min(plot.offsetLeft + plot.clientWidth - tip.offsetWidth, x + 12));
    plot.addEventListener("pointermove", point); plot.addEventListener("pointerdown", point); plot.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") leave(); });
    // A mouse click opens the marked signal. On a touch screen the first tap shows its name and the second one opens it.
    let armed = null;
    plot.addEventListener("click", e => { const s = find(e); if (!s) return; e.preventDefault(); if (e.pointerType === "touch" && armed !== s) { armed = s; return; } location.href = "orbits.html#" + s.r.id; });
    new ResizeObserver(() => { leave(); draw(); }).observe(plot);
  }

  TPC.skyGallery($("roman-gallery"));
  TPC.candidates().then(rows => { six(rows); map(rows); }).catch(() => {});
})();
