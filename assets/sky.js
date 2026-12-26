/* Two small pictures for one star: the sky around it as Gaia measured it, or as Roman saw it, and what type of star it is.
 *
 *   TPC.sky(element, row);            // row: one signal of the catalog
 *   TPC.skyGallery(element);          // the Roman images of the paper's Figure C1
 *
 * data/sky.json is loaded the first time a picture is asked for. Each star in it is [east, north (arcseconds), G, color, distance (pc)], the target first.
 */
(function () {
  "use strict";
  const TPC = window.TPC, PIXEL = 21, SUN = [0.82, 4.67];
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), f1 = x => x.toFixed(1);
  const apart = s => Math.hypot(s[0], s[1]);

  // Colors on the screen for a Gaia color (blue minus red), a little stronger than the eye would see them.
  const TINTS = [[0, "#cfdcff"], [.6, "#fff6ea"], [1, "#ffe6bd"], [1.6, "#ffcf92"], [2.4, "#ffb46c"], [3.3, "#ff9a55"]];
  const tint = c => c == null ? 1 : TINTS.reduce((best, t, i) => Math.abs(t[0] - c) < Math.abs(TINTS[best][0] - c) ? i : best, 0);
  // Brightness in the TESS band from Gaia's (Stassun et al. 2019), to see which neighbors could cause a dip.
  const tess = ([, , g, c]) => c == null ? g - .43 : g - .00522555 * c ** 3 + .0891337 * c * c - .633923 * c + .0324473;
  const couldCause = (stars, ppm) => stars.slice(1).filter(s => 10 ** (-.4 * (tess(s) - tess(stars[0]))) >= ppm * 1e-6);

  // What the test on the TESS images says about where the signal comes from.
  const SOURCE = { "on target": " The TESS images place the signal on the target.", unclear: " The TESS images do not settle which star it comes from.",
    "away from the star": " The TESS images place the signal away from the target." };

  let made = 0;
  const pc = d => d >= 1000 ? TPC.fmtInt(d) + " pc from us" : TPC.fmt(d, 0) + " pc from us";
  const defs = id => "<defs>" + TINTS.map(([, c], i) => `<radialGradient id="${id}-${i}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset=".3" stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("") + "</defs>";
  const text = (x, y, s, cls, at) => `<text x="${f1(x)}" y="${f1(y)}" class="${cls || ""}" text-anchor="${at || "middle"}">${s}</text>`;

  function frame(half) {  // TESS pixel, scale bar and compass, in arcseconds with east to the left
    const u = half / 42, p = PIXEL / 2, x = -half + 4 * u, y = half - 5 * u, cx = half - 6 * u, cy = -half + 13 * u;
    return `<rect class="sky-pixel" x="${-p}" y="${-p}" width="${PIXEL}" height="${PIXEL}"/>` +
      `<path class="sky-bar" d="M${x} ${y}h10"/>` + text(x + 5, y - 2 * u, "10″") +
      `<path class="sky-compass" d="M${cx} ${cy}v${-6 * u}M${cx} ${cy}h${-6 * u}"/>` + text(cx, cy - 7.4 * u, "N") + text(cx - 8 * u, cy + 1.4 * u, "E");
  }
  const svg = (half, label, inside, focus) => `<svg viewBox="${-half} ${-half} ${2 * half} ${2 * half}" style="--u:${half / 42}" role="img" aria-label="${label}"${focus ? ' tabindex="0"' : ""}>${inside}</svg>`;

  function gaiaPicture(tic, stars, rings) {
    const id = "sky" + ++made, size = s => clamp(3 * 10 ** (-.075 * (s[2] - 8)), .34, 4.2);
    const dots = stars.slice().reverse().map(s => { const r = size(s), k = tint(s[3]), at = `cx="${-s[0]}" cy="${-s[1]}"`; return `<circle ${at} r="${f1(r * 4.5)}" fill="url(#${id}-${k})"/><circle ${at} r="${r.toFixed(2)}" fill="${TINTS[k][1]}"/>`; }).join("");
    return svg(42, `Stars around TIC ${tic} from Gaia, 84 arcseconds wide`, defs(id) + dots + '<path class="sky-target" d="M0-9v4M0 9v-4M-9 0h4M9 0h-4"/>' +
      rings.map(s => `<circle class="sky-ring" cx="${-s[0]}" cy="${-s[1]}" r="${f1(Math.max(2.3, size(s) + 1.3))}"/>`).join("") + frame(42) + '<circle class="sky-pick" r="3" visibility="hidden"/>', true);
  }

  function romanPicture(tic, spec) {
    const h = spec.half;
    return svg(h, `Roman image of TIC ${tic}, 46 arcseconds wide`, `<image href="figures/roman/tic${tic}.jpg" x="${-h}" y="${-h}" width="${2 * h}" height="${2 * h}"/>` +
      spec.rings.map(([e, n, d]) => { const right = -e > .6 * h, below = Math.abs(e) < 5 && n < -.7 * h; return `<circle class="sky-ring" cx="${-e}" cy="${-n}" r="1.35"/>` + (below ? text(-e, -n - 2.2, f1(d) + "″", "sky-far") : text(-e + (right ? -2 : 2), -n + .7, f1(d) + "″", "sky-far", right ? "end" : "start")); }).join("") + frame(h));
  }

  // Color and true brightness of every star in the catalog, with this one marked.
  function typePicture(sky, row, home) {
    const L = 11, T = 3, W = 70, H = 68, x = c => L + (clamp(c, -.2, 4.2) + .2) / 4.4 * W, y = m => T + (clamp(m, 1, 15) - 1) / 14 * H;
    const place = (s, d) => s[3] == null || !d ? null : [x(s[3]), y(s[2] - 5 * Math.log10(d / 10))];
    const others = Object.values(sky.stars).map(v => place(v[0], v[0][4])).filter(Boolean).map(p => `M${f1(p[0])} ${f1(p[1])}h0`).join("");
    const me = place(home, row.distance_pc), sun = [x(SUN[0]), y(SUN[1])];
    if (!me) return "";
    return `<svg viewBox="0 0 84 84" style="--u:1" role="img" aria-label="Color and brightness of TIC ${row.tic} among the stars of the catalog"><path class="hr-axis" d="M${L} ${T}V${T + H}H${L + W}"/><path class="hr-all" d="${others}"/>` +
      [0, 1, 2, 3, 4].map(c => text(x(c), T + H + 4, c)).join("") + [2, 5, 8, 11, 14].map(m => text(L - 1.6, y(m) + 1, m, "", "end")).join("") +
      text(L + W / 2, T + H + 9.4, "Gaia Color, Blue to Red (mag)", "hr-title") + `<text transform="translate(3.2 ${T + H / 2}) rotate(-90)" text-anchor="middle" class="hr-title">True Brightness (Absolute mag)</text>` +
      `<circle class="hr-sun" cx="${f1(sun[0])}" cy="${f1(sun[1])}" r="1.3"/>` + text(sun[0] - 2.4, sun[1] + 3.6, "Sun", "hr-label", "end") +
      `<circle class="hr-me" cx="${f1(me[0])}" cy="${f1(me[1])}" r="1.9"/>` + text(me[0] + 3.4, me[1] - 1.6, "This Star", "hr-label hr-mine", me[0] > 58 ? "end" : "start") + "</svg>";
  }

  // Point at a star, tap it, or step through them with the arrow keys.
  function pointing(fig, stars, rest) {
    const el = fig.querySelector("svg"), pick = el.querySelector(".sky-pick"), line = fig.querySelector(".sky-line");
    let at = -1;
    const show = i => {
      at = i; const s = stars[i];
      if (!s) { pick.setAttribute("visibility", "hidden"); line.textContent = rest; return; }
      pick.setAttribute("cx", -s[0]); pick.setAttribute("cy", -s[1]); pick.setAttribute("visibility", "visible");
      line.textContent = (i ? `${f1(apart(s))}″ from the target, ` : "The target, ") + `G ${f1(s[2])}, ` + (s[4] ? pc(s[4]) : "distance uncertain");
    };
    const move = e => {
      const b = el.getBoundingClientRect(), x = -((e.clientX - b.left) / b.width * 84 - 42), y = -((e.clientY - b.top) / b.height * 84 - 42);
      let best = -1, near = 4; stars.forEach((s, i) => { const d = Math.hypot(s[0] - x, s[1] - y); if (d < near) { near = d; best = i; } });
      if (best !== at) show(best);
    };
    el.addEventListener("pointermove", move); el.addEventListener("pointerdown", move);
    el.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") show(-1); });
    el.addEventListener("blur", () => show(-1));
    el.addEventListener("keydown", e => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); show((Math.max(at, step > 0 ? -1 : 0) + step + stars.length) % stars.length); } else if (e.key === "Escape") show(-1);
    });
    show(-1);
  }

  TPC.sky = function (box, row) {
    box.dataset.sky = row.id;
    return TPC.data("sky").then(sky => {
      if (box.dataset.sky !== row.id) return;
      const stars = sky.stars[row.tic], roman = sky.roman[row.tic];
      if (!stars) { box.innerHTML = '<p class="muted small">Gaia DR4 has no matching entry for this star.</p>'; return; }
      const rings = couldCause(stars, row.depth_ppm), n = stars.length - 1;
      const count = n ? `${n} other star${n > 1 ? "s" : ""} in this field. ${matchMedia("(hover: none)").matches ? "Tap" : "Point at"} one for its distance.` : "No other star in this field.";
      const marked = rings.length ? ` Circles mark the ${rings.length > 1 ? rings.length + " neighbors" : "neighbor"} bright enough to cause this dip if ${rings.length > 1 ? "they" : "it"} went dark.${SOURCE[row.pixel_test] || ""}` : n ? " No neighbor here is bright enough to cause this dip." : "";
      const type = typePicture(sky, row, stars[0]);
      box.innerHTML = '<div class="sky-pair"><figure class="sky-fig"><div class="sky-top"><h3>Stars nearby</h3>' +
        (roman ? '<div class="sky-switch" role="group" aria-label="Picture"><button type="button" data-from="roman" aria-pressed="true">Roman</button><button type="button" data-from="gaia" aria-pressed="false">Gaia</button></div>' : "") +
        '</div><div class="sky-pic"></div><p class="sky-line" aria-live="polite"></p><figcaption></figcaption></figure>' +
        (type ? `<figure class="sky-fig"><div class="sky-top"><h3>Type of star</h3></div><div class="hr-pic">${type}</div><p class="sky-line">${TPC.fmtInt(row.teff_k)} K, ${TPC.fmt(row.rstar, 2)} Sun radii, ${TPC.fmt(row.distance_pc, 0)} pc from us</p><figcaption>Every star in the catalog by Gaia color and true brightness. Small red stars are at the lower right, stars larger than the Sun at the top.</figcaption></figure>` : "") + "</div>";
      const fig = box.querySelector(".sky-fig"), pic = fig.querySelector(".sky-pic"), note = fig.querySelector("figcaption");
      const draw = from => {
        fig.querySelectorAll("[data-from]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.from === from)));
        if (from === "roman") {
          pic.innerHTML = romanPicture(row.tic, roman); fig.querySelector(".sky-line").textContent = "Image from the Nancy Grace Roman Space Telescope";
          note.textContent = "Infrared image on a logarithmic scale. Circles mark neighbors that could affect the signal. The dashed square is one TESS pixel.";
        } else {
          pic.innerHTML = gaiaPicture(row.tic, stars, rings); pointing(fig, stars, count);
          note.textContent = `Drawn from the positions, brightness and colors in ${sky.source}, not a photo. The dashed square is one TESS pixel.${marked}`;
        }
      };
      fig.addEventListener("click", e => { const b = e.target.closest("[data-from]"); if (b) draw(b.dataset.from); });
      draw(roman ? "roman" : "gaia");
    }).catch(() => { box.innerHTML = '<p class="muted small">The pictures could not be loaded.</p>'; });
  };

  TPC.skyGallery = function (box) {
    const start = () => TPC.data("sky").then(sky => {
      box.innerHTML = Object.keys(sky.roman).sort((a, b) => /^Removed/.test(sky.roman[a].result) - /^Removed/.test(sky.roman[b].result) || b - a).map(tic => {
        const r = sky.roman[tic], known = sky.stars[tic], name = `<b>TIC ${tic}</b><span>${r.result.replace("*", "")}</span>`;
        return `<figure class="sky-card"><div class="sky-pic">${romanPicture(tic, r)}</div><figcaption>${known ? `<a href="orbits.html#tic-${tic}">${name}</a>` : name}</figcaption></figure>`;
      }).join("");
    }).catch(() => { box.innerHTML = '<p class="muted small">The images could not be loaded.</p>'; });
    if (!("IntersectionObserver" in window)) return start();
    const watch = new IntersectionObserver(seen => { if (seen.some(s => s.isIntersecting)) { watch.disconnect(); start(); } }, { rootMargin: "400px" });
    watch.observe(box);
  };
})();
