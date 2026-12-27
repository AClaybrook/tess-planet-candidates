/* A small 3D view of the candidates of one star, with the transit light curve running along below it.
 *
 *   const view = TPC.orbitView(element, { link, title, onselect });   view.show(tic, signalId);
 *
 * Plain WebGL, no library. The geometry is in orbit-model.js, the look in orbit.css. Units are star radii.
 * Nothing is drawn while the view is paused or off screen.
 *
 * Required Notice: Copyright (c) 2026 Austin Claybrook (https://aclaybrook.github.io/tess-planet-candidates/)
 * Required Notice: Please credit Austin Claybrook and cite https://doi.org/10.5281/zenodo.25648885
 * Free for noncommercial use as long as these notices stay. For commercial use, ask the author first.
 * License: https://polyformproject.org/licenses/noncommercial/1.0.0
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 */
(function () {
  "use strict";
  const TPC = window.TPC, O = TPC.orbit, TAU = 2 * Math.PI;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const mix = (a, b, f) => a + (b - a) * f;
  const smooth = (lo, hi, x) => { const f = clamp((x - lo) / (hi - lo), 0, 1); return f * f * (3 - 2 * f); };

  // Blue, orange and light gray stay apart for color-blind eyes. The labels carry the names as well.
  const COLORS = [[.36, .69, 1], [1, .69, .27], [.85, .87, .92]], GIANT = [.72, .62, .86];
  const HOME = { yaw: 38 * Math.PI / 180, pitch: 23 * Math.PI / 180 };

  // What the paper adds for single stars. Positions in the Roman image are in its pixels, from the top left, north up.
  const EXTRA = {
    159717868: {
      image: { src: "assets/roman-tic159717868.jpg", size: 421, star: [215, 216], arcsec: 46, circles: [[45.5, 183.5], [359.2, 286.3], [221.9, 404.6]] },
      note: "The picture behind the system is the image of this star from Roman. Circles mark the three neighbors that could have mimicked the signals and were ruled out."
    },
    158925153: {
      image: { src: "figures/roman/tic158925153.jpg", size: 420, star: [210, 210], arcsec: 46, circles: [[184.6, 155.9]] },
      note: "The picture behind the system is the image of this star from Roman. The circle marks a neighbor 6.6 arcseconds away that could affect the signal."
    },
    43612348: {
      giant: { P: 571, e: 0.17 },
      note: "Gaia found the giant companion, near nine times the mass of Jupiter, on an orbit of 571 days. Its orientation and its place on the orbit are arbitrary here."
    }
  };

  const ICONS = {
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    next: '<path d="M5 5v14l10-7zM19 5v14"/>',
    slow: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
    size: '<circle cx="9" cy="13" r="6"/><circle cx="19" cy="7" r="1.6"/>',
    reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4h4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L12 6.3M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7L12 17.7"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  const button = (act, label, cls) => `<button type="button" class="ov-icon${cls ? " " + cls : ""}" data-act="${act}" title="${label}" aria-label="${label}">${icon(act)}</button>`;

  /* ---------- drawing ---------- */
  // Camera coordinates: x right, y up, z towards the viewer. q is one over the camera distance, so q = 0 is the view from very far away.
  const CAMERA = `precision highp float;
    uniform mat3 uR; uniform vec4 uP, uV;                       // uP: scale (px), q, depth A, depth B. uV: size, pan (px)
    vec2 px(vec3 c) { return uV.zw + uP.x * c.xy / (1. - uP.y * c.z); }
    vec4 clip(vec3 c) { float w = 1. - uP.y * c.z; return vec4(px(c) / (uV.xy * .5) * w, uP.z + uP.w * c.z, w); }`;
  const SHADERS = {
    disc: [`${CAMERA} attribute vec2 v; uniform vec3 uC; uniform float uPx; varying vec2 p;
      void main() { p = v * uPx; float w = 1. - uP.y * uC.z; gl_Position = vec4((px(uC) + p) / (uV.xy * .5), (uP.z + uP.w * uC.z) / w, 1.); }`,
    `precision highp float; varying vec2 p; uniform float uPx, uMode, uAlpha; uniform vec3 uCol, uL;          // uAlpha is the light on the night side of a planet
      void main() {
        float d = length(p), R = uPx - 1., t = min(d / R, 1.), mu = sqrt(1. - t * t), edge = clamp(R - d + .5, 0., 1.);
        if (uMode < .5) {                                          // star: darker towards the limb
          vec3 c = uCol * (1. - .42 * (1. - mu) - .2 * (1. - mu) * (1. - mu)) * mix(vec3(1.), vec3(1., .88, .74), .7 * (1. - mu));
          gl_FragColor = vec4(c * edge, edge);
        } else if (uMode < 1.5) {                                  // planet: lit by the star
          float lit = max(0., dot(vec3(p / R, mu), uL));
          gl_FragColor = vec4(uCol * min(1., uAlpha + .95 * pow(lit, .8)) * edge, edge);
        } else if (uMode < 2.5) {                                  // glow around the star
          float g = pow(1. - min(d / uPx, 1.), 3.) * uAlpha; gl_FragColor = vec4(uCol * g, 0.);
        } else {                                                   // thin ring around a planet too small to see
          float g = clamp(1.2 - abs(d - R + 1.), 0., 1.) * uAlpha; gl_FragColor = vec4(uCol * g, g);
        }
        if (uMode < 1.5 && edge < .01) discard;
      }`],
    line: [`${CAMERA} attribute vec2 v; uniform vec4 uO; uniform vec3 uA, uB; uniform float uSeg, uW; varying float side, u, near;
      vec3 at(float s) {
        if (uSeg > .5) return mix(uA, uB, s);
        float f = s * 6.28318531, c = uO.x * (cos(f) - uO.w);
        return vec3(uO.x * sqrt(1. - uO.w * uO.w) * sin(f), -c * uO.y, c * uO.z);
      }
      void main() {
        u = v.x; side = v.y; vec3 c = uR * at(u), n = uR * at(u + .001); vec2 d = px(n) - px(c);
        near = clamp(.5 + .5 * c.z / max(uO.x, 1.), 0., 1.);
        vec4 q = clip(c); q.xy += vec2(-d.y, d.x) / max(length(d), 1e-6) * side * uW / (uV.xy * .5) * q.w; gl_Position = q;
      }`,
    `precision highp float; varying float side, u, near; uniform float uW, uDash, uTrail, uAlpha; uniform vec3 uCol;
      void main() {
        float a = clamp(uW * (1. - abs(side)), 0., 1.) * uAlpha;
        if (uDash > 0.) a *= smoothstep(.62, .55, fract(u * uDash));
        if (uTrail >= 0.) a *= (.34 + .66 * exp(-3.4 * fract(uTrail - u))) * mix(.55, 1., near);
        gl_FragColor = vec4(uCol * a, a);
      }`],
    sky: [`${CAMERA} attribute vec4 v; uniform vec2 uAlpha; varying float a;
      void main() {
        vec3 c = uR * v.xyz; a = v.w; gl_PointSize = (1.2 + 1.8 * v.w) * uAlpha.y;
        gl_Position = c.z > -.12 ? vec4(9., 9., 9., 1.) : vec4(c.xy / -c.z * max(uV.x, uV.y) * .8 / (uV.xy * .5), .999, 1.);
      }`,
    `precision highp float; varying float a; uniform vec2 uAlpha; void main() { gl_FragColor = vec4(vec3(.62, .69, .82) * a * uAlpha.x * smoothstep(.5, .2, length(gl_PointCoord - .5)), 0.); }`],
    image: [`${CAMERA} attribute vec2 v; uniform vec4 uQ; varying vec2 t;
      void main() { t = v * .5 + .5; gl_Position = clip(uR * vec3(uQ.xy + v * uQ.w * .5, uQ.z)); }`,
    `precision highp float; varying vec2 t; uniform sampler2D uT; uniform float uAlpha; void main() { gl_FragColor = vec4(texture2D(uT, t).rgb * uAlpha, 0.); }`]
  };
  const SEGMENTS = 360;

  function graphics(canvas) {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return null;
    const programs = {};
    for (const name in SHADERS) {
      const p = gl.createProgram();
      SHADERS[name].forEach((src, i) => {
        const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
        gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      });
      gl.bindAttribLocation(p, 0, "v"); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const at = {};
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; at[n] = gl.getUniformLocation(p, n); }
      programs[name] = { p, at };
    }
    const buffer = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
    const strip = [], sky = [];
    for (let i = 0; i <= SEGMENTS; i++) strip.push(i / SEGMENTS, -1, i / SEGMENTS, 1);
    let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { const z = 2 * random() - 1, f = TAU * random(), r = Math.sqrt(1 - z * z); sky.push(r * Math.cos(f), z, r * Math.sin(f), Math.pow(random(), 3) * .8 + .12); }
    const buffers = { quad: buffer([-1, -1, 1, -1, -1, 1, 1, 1]), strip: buffer(strip), sky: buffer(sky) };
    gl.enableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL); gl.enable(gl.DEPTH_TEST);

    let frame = null, texture = null;
    function draw(name, shape, size, count, mode, set) {
      const { p, at } = programs[name];
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, buffers[shape]); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
      if (at.uR) gl.uniformMatrix3fv(at.uR, false, frame.R);
      gl.uniform4fv(at.uV, frame.V); if (at.uP) gl.uniform4fv(at.uP, frame.P);
      for (const k in set) { const v = set[k]; if (at[k]) typeof v === "number" ? gl.uniform1f(at[k], v) : gl["uniform" + v.length + "fv"](at[k], v); }
      gl.drawArrays(mode, 0, count);
    }
    return {
      gl,
      begin(f) { frame = f; gl.viewport(0, 0, canvas.width, canvas.height); gl.depthMask(true); gl.clearColor(.017, .027, .05, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
      disc(set, write) { gl.depthMask(!!write); draw("disc", "quad", 2, 4, gl.TRIANGLE_STRIP, set); },
      line(set) { gl.depthMask(false); draw("line", "strip", 2, 2 * SEGMENTS + 2, gl.TRIANGLE_STRIP, Object.assign({ uO: [1, 0, 1, 0], uA: [0, 0, 0], uB: [0, 0, 0], uSeg: 0, uDash: 0, uTrail: -1 }, set)); },
      sky(alpha) { gl.depthMask(false); draw("sky", "sky", 4, 900, gl.POINTS, { uAlpha: alpha }); },
      image(set) { if (texture) { gl.depthMask(false); draw("image", "quad", 2, 4, gl.TRIANGLE_STRIP, set); } },
      setImage(source) {
        if (texture) gl.deleteTexture(texture);
        texture = null; if (!source) return;
        texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        const x = gl.getExtension("EXT_texture_filter_anisotropic"); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      }
    };
  }

  // The Roman image with its frame, scale bar and circles, as one picture.
  function imageCanvas(img, spec) {
    const n = 1024, c = document.createElement("canvas"), g = c.getContext("2d"), k = n / spec.size;
    c.width = c.height = n; g.drawImage(img, 0, 0, n, n);
    g.strokeStyle = "#000"; g.lineWidth = 20; g.strokeRect(0, 0, n, n); g.strokeStyle = "#8191b3"; g.lineWidth = 5; g.strokeRect(12, 12, n - 24, n - 24);  // a black rim adds nothing and hides the edge
    g.strokeStyle = g.fillStyle = "#dfe6f3"; g.lineWidth = 4;
    spec.circles.forEach(p => { g.beginPath(); g.arc(p[0] * k, p[1] * k, 32, 0, TAU); g.stroke(); });
    const bar = 10 / spec.arcsec * n; g.lineWidth = 6; g.beginPath(); g.moveTo(n - 60 - bar, 70); g.lineTo(n - 60, 70); g.stroke();
    g.font = "500 38px system-ui, sans-serif"; g.textAlign = "center"; g.fillText("10 arcseconds", n - 60 - bar / 2, 118);
    return c;
  }

  /* ---------- the view ---------- */
  TPC.orbitView = function (el, opts) {
    opts = opts || {};
    el.classList.add("ov");
    el.innerHTML = `
      <div class="ov-stage">
        <canvas tabindex="0" role="img"></canvas><div class="ov-labels" aria-hidden="true"></div>
        <div class="ov-title"></div>
        <p class="ov-hint">Drag to turn. Click, then scroll to zoom.</p><p class="ov-badge" aria-hidden="true">Slow motion</p>
      </div>
      <div class="ov-curve">
        <div class="ov-chips" role="group" aria-label="Signals of this star"></div>
        <div class="ov-chart"></div>
      </div>
      <div class="ov-time">
        <span class="ov-time-label">From mid-transit</span>
        <input type="range" min="-0.5" max="0.5" step="any" value="0" aria-label="Place on the orbit, with the transit in the middle" title="One orbit, with the transit in the middle">
        <output class="ov-clock"></output>
      </div>
      <div class="ov-bar" role="group" aria-label="Controls of the orbit view">
        ${button("play", "Pause")}${button("next", "Next transit")}${button("slow", "Slow motion during transits")}
        <span class="ov-speed" title="Speed"><input type="range" min="-1" max="1.3" step="0.01" value="0" aria-label="Speed"><input type="number" min="0.1" max="20" step="0.1" value="1" aria-label="Speed, times normal"><span aria-hidden="true">×</span></span>
        <span class="ov-views" role="group" aria-label="View"><button type="button" data-view="orbit">Orbit</button><button type="button" data-view="whole" hidden>Whole System</button><button type="button" data-view="earth">View from Earth</button></span>
        ${button("size", "Show the planets at true size")}${button("reset", "Reset the view (R)")}${button("link", "Copy the link to this system")}
      </div>
      <p class="ov-source"></p>
      <p class="ov-note"></p>
      <p class="ov-credit">POD Viewer © 2026 Austin Claybrook. Free for noncommercial use with credit. <a href="https://polyformproject.org/licenses/noncommercial/1.0.0">License</a>, <a href="https://doi.org/10.5281/zenodo.25648885">please cite</a></p>`;
    const $ = s => el.querySelector(s);
    const stage = $(".ov-stage"), canvas = $("canvas"), labels = $(".ov-labels"), scrub = $(".ov-time input"), clock = $(".ov-clock"), badge = $(".ov-badge"), chart = $(".ov-chart");
    const speedSlider = $(".ov-speed input[type=range]"), speedBox = $(".ov-speed input[type=number]");

    if (window.matchMedia && matchMedia("(pointer: coarse)").matches) $(".ov-hint").textContent = "Drag to turn, pinch to zoom.";
    let G = graphics(canvas), still = null;
    if (!G) {
      still = document.createElementNS("http://www.w3.org/2000/svg", "svg"); still.setAttribute("class", "ov-still"); canvas.replaceWith(still);
      $(".ov-hint").textContent = "A still picture, because this browser has no WebGL.";
      ["play", "next", "slow"].forEach(a => { $(`[data-act=${a}]`).disabled = true; });
    }
    const calm = TPC.reducedMotion();
    let W = 0, H = 0, ratio = 1, sys = null, pick = null, curve = null;
    let t = 0, playing = !calm && !still, slowMotion = true, speed = 1, trueSize = false, view = "orbit", visible = true, wind = null, move = null, last = 0, asked = false, request = 0;
    const cam = { yaw: HOME.yaw, pitch: HOME.pitch, s: 1, q: 0, x: 0, y: 0, earth: 0 }, held = new Set(), fingers = new Map();

    /* ----- camera ----- */
    function goal(name) {
      const small = Math.min(W, H);
      if (name === "earth") return { yaw: Math.round(cam.yaw / TAU) * TAU, pitch: 0, s: small * .33, q: 0, x: 0, y: 0, earth: 1 };
      const a = name === "whole" ? sys.giant.a * 1.12 : sys.reach, g = { yaw: HOME.yaw + Math.round((cam.yaw - HOME.yaw) / TAU) * TAU, pitch: HOME.pitch, q: .2 / a, x: 0, y: .03 * H, earth: 0 };
      g.s = Math.min(Math.min(.37 * W, .92 * H) / a, .2 * H);
      if (sys.image && name === "orbit") { const narrow = W < 600; g.s = Math.min((narrow ? .29 : .25) * W, .52 * H) / a; g.x = (narrow ? -.14 : -.13) * W; g.y = (narrow ? -.09 : -.17) * H; }
      if (name === "whole") g.pitch = 32 * Math.PI / 180;
      return g;
    }
    function go(name, now) {
      view = name; const to = goal(name);
      if (now || calm) { Object.assign(cam, to); move = null; } else move = { from: Object.assign({}, cam), to, at: performance.now(), ms: 1400 };
      syncViews(); wake();
    }
    function free() {  // the visitor takes over
      move = null;
      if (view === "earth") { view = "orbit"; const to = Object.assign({}, cam, { q: .2 / sys.reach, earth: 0 }); move = { from: Object.assign({}, cam), to, at: performance.now(), ms: 500, only: ["q", "earth"] }; }
      else if (view !== "whole") view = "free";
      syncViews(); $(".ov-hint").classList.add("is-gone"); wake();
    }
    function basis() {
      const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
      return [[cy, 0, -sy], [-sy * sp, cp, -cy * sp], [sy * cp, sp, cy * cp]];
    }
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let B = basis();
    const toCam = p => [dot(B[0], p), dot(B[1], p), dot(B[2], p)];
    const screen = c => { const w = 1 - cam.q * c[2]; return [W / 2 + cam.x + cam.s * c[0] / w, H / 2 - cam.y - cam.s * c[1] / w, w]; };
    function zoom(f, px, py) {
      const s = clamp(cam.s * f, .15 * Math.min(W, H) / (sys.giant ? sys.giant.a : sys.reach), 3 * Math.min(W, H)); f = s / cam.s;
      const x = px - W / 2, y = H / 2 - py; cam.x = x - (x - cam.x) * f; cam.y = y - (y - cam.y) * f; cam.s = s; wake();
    }

    /* ----- time ----- */
    // Days per second. During a transit of the chosen candidate the clock slows down, so that the crossing can be followed.
    function rate(h) {
      const fast = pick.P / 12, slow = Math.min(fast, pick.hours / 24 / 4.5);
      const w = slowMotion ? 1 - smooth(.75 * pick.hours, Math.min(3 * pick.hours, pick.P * 11), Math.abs(h)) : 0;
      return { days: Math.exp(mix(Math.log(fast), Math.log(slow), w)), slowed: slow < fast * .8 ? w : 0 };
    }
    function windTo(hours) {  // run on to the next time the chosen candidate is this far from mid-transit
      const h = O.hoursFromTransit(pick, t); let ahead = (hours - h) / 24; if (ahead < 0) ahead += pick.P;
      if (calm || still) t += ahead; else wind = { from: t, to: t + ahead, at: performance.now(), ms: 1100 };
      wake();
    }

    /* ----- one frame ----- */
    function wake() { if (!asked && visible && sys) { asked = true; requestAnimationFrame(tick); } }
    function tick(now) {
      asked = false; const dt = clamp((now - last) / 1000, 0, .05); last = now;
      if (move) {
        const f = clamp((now - move.at) / move.ms, 0, 1), k = f * f * f * (f * (6 * f - 15) + 10);
        (move.only || ["yaw", "pitch", "s", "q", "x", "y", "earth"]).forEach(n => { cam[n] = n === "s" ? Math.exp(mix(Math.log(move.from.s), Math.log(move.to.s), k)) : mix(move.from[n], move.to[n], k); });
        if (f >= 1) move = null;
      }
      if (wind) { const f = clamp((now - wind.at) / wind.ms, 0, 1); t = mix(wind.from, wind.to, f * f * (3 - 2 * f)); if (f >= 1) wind = null; }
      else if (playing) t += rate(O.hoursFromTransit(pick, t)).days * speed * dt;
      if (held.size) steer(dt);
      draw();
      if (playing || move || wind || held.size) wake();
    }
    function steer(dt) {
      const on = (a, b) => (held.has(a) ? 1 : 0) - (held.has(b) ? 1 : 0), f = held.has("shift") ? 2.5 : 1;
      const right = on("d", "a"), up = on("w", "s"), turn = on("e", "q"), near = on("+", "-");
      if (!(right || up || turn || near)) return;
      if (view !== "free" && view !== "whole") free();
      cam.x -= right * 420 * f * dt; cam.y -= up * 420 * f * dt; cam.yaw += turn * 1.2 * f * dt;
      if (near) zoom(Math.exp(near * 1.8 * f * dt), W / 2 + cam.x, H / 2 - cam.y);
    }

    function draw() {
      if (!sys || !W) return;
      B = basis();
      const far = sys.image ? sys.image.z * 1.8 : 0, reach = Math.max(sys.reach * 1.5, sys.giant ? sys.giant.a * 1.3 : 0, far, 4);
      const zn = Math.min(cam.q > 0 ? .96 / cam.q : Infinity, reach), wn = 1 - cam.q * zn, wf = 1 + cam.q * reach, b = -(wn + wf) / (zn + reach);
      const starPx = Math.max(cam.s, 2), h = O.hoursFromTransit(pick, t);

      // Where everything is, how large it is drawn, and where its label goes.
      const bodies = sys.planets.map((p, i) => ({ p, i, at: O.place(p, t), color: COLORS[i % 3], u: O.angle(p, t) / TAU, k: p.k, floor: clamp(3.8 + .55 * p.row.radius_earth, 4.6, 9) }));
      if (sys.giant) bodies.push({ giant: true, at: giantPlace(sys.giant, t), color: GIANT, u: giantAngle(sys.giant, t) / TAU, k: 0, floor: 7 });
      bodies.forEach(o => {
        o.c = toCam(o.at); const xy = screen(o.c); o.x = xy[0]; o.y = xy[1]; o.w = xy[2];
        const real = o.k * cam.s / Math.max(o.w, .05), least = Math.min(o.floor, o.giant ? 9 : Math.max(sys.giant && view === "whole" ? 3 : 4.4, .75 * cam.s)) * (trueSize ? 0 : 1 - cam.earth);
        o.px = Math.max(real, least, .8);
        const d = Math.hypot(o.c[0], o.c[1], o.c[2]); o.light = o.c.map(v => -v / d);
        o.hidden = o.c[2] < 0 && Math.hypot(o.x - W / 2 - cam.x, o.y - H / 2 + cam.y) < starPx;
      });
      const tip = screen(toCam([0, 0, sys.sight])), from = screen(toCam([0, 0, sys.sight * .9])), turn = Math.atan2(tip[1] - from[1], tip[0] - from[0]), sight = (1 - cam.earth) * smooth(4, 14, Math.hypot(tip[0] - from[0], tip[1] - from[1]));
      const ring = o => o.giant ? smooth(.8, .5, cam.q * sys.giant.a * 1.17) * (1 - cam.earth) : 1;

      if (G) {
        const d = ratio, R = new Float32Array([B[0][0], B[1][0], B[2][0], B[0][1], B[1][1], B[2][1], B[0][2], B[1][2], B[2][2]]);
        G.begin({ R, P: [cam.s * d, cam.q, -wn - b * zn, b], V: [canvas.width, canvas.height, cam.x * d, cam.y * d] });
        G.sky([1 - .5 * cam.earth, d]);
        const seen = smooth(.05, .4, B[2][2]) * (1 - cam.earth);
        if (sys.image && seen > 0) G.image({ uQ: sys.image.quad, uAlpha: .8 * seen });
        const zero = [0, 0, 0], col = sys.color;
        G.disc({ uC: zero, uPx: (starPx * 2.4 + 24) * d, uMode: 2, uAlpha: mix(.5, .2, cam.earth), uCol: col });
        G.disc({ uC: zero, uPx: starPx * d + 1, uMode: 0, uCol: col }, true);
        bodies.slice().sort((m, n) => m.c[2] - n.c[2]).forEach(o => {
          if (ring(o) < .5) return;
          // The disc sits at the near side of the planet, at the same place on the screen, so that its own orbit goes in behind it.
          const z = o.c[2] + Math.min(o.px * o.w / cam.s, Math.abs(o.c[2]) * .5), k = (1 - cam.q * z) / o.w, c = [o.c[0] * k, o.c[1] * k, z];
          G.disc({ uC: c, uPx: o.px * d + 1, uMode: 1, uCol: o.color, uL: o.light, uAlpha: mix(.55, .13, cam.earth) }, true);
          const lost = smooth(2.4, 1.3, o.px) * (1 - cam.earth);
          if (lost > 0) G.disc({ uC: c, uPx: 9 * d, uMode: 3, uAlpha: .8 * lost, uCol: o.color });
        });
        bodies.forEach(o => {
          const a = ring(o) * mix(1, .45, cam.earth), on = o.p === pick;
          if (a > 0) G.line({ uO: o.giant ? [sys.giant.a, 0, 1, sys.giant.e] : [o.p.a, o.p.cosi, o.p.sini, 0], uW: (on || o.giant ? 1.5 : 1.15) * d + .5, uTrail: o.u, uAlpha: a * (on || o.giant ? 1 : .8), uCol: o.color });
        });
        if (sys.giant) { const a = ring({ giant: true }); if (a > 0) G.line({ uO: [sys.giant.earth, 0, 1, 0], uW: 1.1 * d + .5, uDash: 60, uAlpha: .4 * a, uCol: [.6, .66, .75] }); }
        if (sight > 0) {
          G.line({ uSeg: 1, uA: [0, 0, 1], uB: [0, 0, sys.sight], uDash: 26, uW: 1.1 * d + .5, uAlpha: .75 * sight, uCol: [.85, .88, .93] });
          if (sys.image) G.line({ uSeg: 1, uA: [0, 0, -1], uB: [0, 0, -sys.image.z], uDash: 26, uW: 1 * d + .5, uAlpha: .5 * seen, uCol: [.85, .88, .93] });
        }
      } else drawStill(bodies, starPx, sight ? tip : null);

      // labels
      const main = bodies.find(o => o.p === pick), room = sys.labels[main.i].half;
      bodies.forEach((o, i) => {
        const l = sys.labels[i], clear = o === main ? 1 : smooth(.75, 1.1, Math.max(Math.abs(o.x - main.x) / (l.half + room + 6), Math.abs(o.y - main.y) / 17));  // gives way to the chosen one
        put(l, o.x - l.half, o.y - 25 - o.px, o.hidden || ring(o) < .5 ? 0 : clear * (o === main || o.giant ? 1 : .8));
      });
      put(sys.arrow, tip[0], tip[1], sight, turn); put(sys.toEarth, tip[0] - sys.toEarth.half, tip[1] + 8, sight);
      if (sys.ruler) { const c = screen(toCam([0, 0, sys.giant.earth])); put(sys.ruler, W / 2 + cam.x - sys.ruler.half, c[1] - 12, ring({ giant: true }) * .8); }
      if (sys.caption) { const q = sys.image.quad, c = screen(toCam([q[0] - q[3] / 2, q[1] + q[3] / 2, q[2]])); put(sys.caption, c[0] + 2, c[1] - 24, smooth(.05, .4, B[2][2]) * (1 - cam.earth)); }

      // clock, slider, marker
      const spot = h / 24 / pick.P; if (Math.abs(spot - scrub.value) * scrub.clientWidth > .4 && !scrub.matches(":active")) scrub.value = spot;
      const long = Math.abs(h) >= 48; const text = (h < 0 ? "−" : "+") + Math.abs(long ? h / 24 : h).toFixed(1) + (long ? " days" : " hours");
      if (clock.textContent !== text) clock.textContent = text;
      const slowed = playing ? smooth(.3, .9, rate(h).slowed) : 0; if (badge.shown !== slowed) badge.style.opacity = badge.shown = slowed;
      mark(h);
      frames++;
    }
    let frames = 0;
    function put(node, x, y, alpha, turn) {
      if (node.shown !== alpha) node.style.opacity = node.shown = alpha;
      if (alpha) node.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)` + (turn == null ? "" : ` rotate(${turn.toFixed(3)}rad)`);
    }
    function drawStill(bodies, starPx, tip) {
      const rgb = c => `rgb(${c.map(v => Math.round(255 * v))})`, back = [], front = [];
      bodies.forEach(o => {
        const path = (from, to) => { let d = ""; for (let i = from; i <= to; i += 3) { const f = i * Math.PI / 180, c = Math.cos(f), a = o.giant ? sys.giant.a : o.p.a, e = o.giant ? sys.giant.e : 0, p = screen(toCam([a * Math.sqrt(1 - e * e) * Math.sin(f), o.giant ? 0 : -a * c * o.p.cosi, a * (c - e)])); d += (d ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); } return `<path d="${d}" fill="none" stroke="${rgb(o.color)}" stroke-width="2" opacity="${from === -90 ? .9 : .45}"/>`; };
        if (o.giant && view !== "whole") return;
        back.push(path(90, 270)); front.push(path(-90, 90));
        if (!o.hidden) (o.c[2] > 0 ? front : back).push(`<circle cx="${o.x}" cy="${o.y}" r="${o.px}" fill="${rgb(o.color)}"/>`);
      });
      still.setAttribute("viewBox", `0 0 ${W} ${H}`);
      still.innerHTML = back.join("") + `<circle cx="${W / 2 + cam.x}" cy="${H / 2 - cam.y}" r="${starPx}" fill="${rgb(sys.color)}"/>` + front.join("") +
        (tip ? `<path d="M${W / 2 + cam.x} ${H / 2 - cam.y}L${tip[0]} ${tip[1]}" stroke="#d9e0ee" stroke-width="1.5" stroke-dasharray="7 5"/>` : "");
    }

    /* ----- the giant companion of one system ----- */
    function giantAngle(g, time) { const M = TAU * ((time - g.t0) / g.P % 1); let E = M; for (let i = 0; i < 6; i++) E -= (E - g.e * Math.sin(E) - M) / (1 - g.e * Math.cos(E)); return (E % TAU + TAU) % TAU; }
    function giantPlace(g, time) { const E = giantAngle(g, time); return [g.a * Math.sqrt(1 - g.e * g.e) * Math.sin(E), 0, g.a * (Math.cos(E) - g.e)]; }

    /* ----- light curve ----- */
    const nice = x => { const p = Math.pow(10, Math.floor(Math.log10(x))); return [1, 2, 5, 10].map(k => k * p).find(k => k >= x); };
    function drawChart() {
      if (!pick || !chart.clientWidth) return;
      const w = chart.clientWidth, h = chart.clientHeight, l = 74, r = 14, top = 10, bottom = 42, sig = curve;
      const win = sig ? sig.win_h : Math.min(2.4 * pick.hours, pick.P * 12);
      let model = [];
      if (sig) sig.model.h.forEach((x, i) => { if (Math.abs(x) <= win) model.push([x, sig.model.y[i]]); });
      else for (let i = -300; i <= 300; i++) model.push([i / 300 * win, O.dip(pick, i / 300 * win)]);
      let lo = -1.35 * pick.depth, hi = .45 * pick.depth;
      if (sig) sig.fold.y.forEach((y, i) => { lo = Math.min(lo, Math.max(y - sig.fold.e[i], -2.4 * pick.depth)); hi = Math.max(hi, Math.min(y + sig.fold.e[i], 1.4 * pick.depth)); });
      const X = x => l + (x + win) / (2 * win) * (w - l - r), Y = y => top + (hi - clamp(y, lo, hi)) / (hi - lo) * (h - top - bottom), out = [];
      const grid = (from, to, n, line) => { const s = nice((to - from) / n); for (let v = Math.ceil(from / s) * s; v <= to + 1e-9 * s; v += s) line(Math.abs(v) < 1e-9 * s ? 0 : v, s); };
      const num = (v, s) => v.toLocaleString("en-US", { maximumFractionDigits: s >= 1 ? 0 : 1 }).replace("-", "−");
      grid(lo, hi, 4, (v, s) => out.push(`<path class="pl-grid" d="M${l} ${Y(v).toFixed(1)}H${w - r}"/><text class="pl-tick" x="${l - 7}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${num(v, s)}</text>`));
      grid(-win, win, w > 560 ? 8 : 5, (v, s) => out.push(`<text class="pl-tick" x="${X(v).toFixed(1)}" y="${h - bottom + 16}" text-anchor="middle">${num(v, s)}</text>`));
      out.push(`<rect class="pl-band" x="${X(-pick.hours / 2).toFixed(1)}" width="${(X(pick.hours / 2) - X(-pick.hours / 2)).toFixed(1)}" y="${top}" height="${h - top - bottom}"/>`,
        `<path class="pl-axis" d="M${l} ${h - bottom}H${w - r}"/><text class="pl-label" x="${(l + w - r) / 2}" y="${h - 6}" text-anchor="middle">Time from Mid-Transit (hours)</text>`,
        `<text class="pl-label" transform="translate(13 ${(top + h - bottom) / 2}) rotate(-90)" text-anchor="middle">Brightness (ppm)</text>`);
      if (sig) {
        const err = [], pts = [];
        sig.fold.h.forEach((x, i) => { if (Math.abs(x) > win) return; const y = sig.fold.y[i], e = sig.fold.e[i]; err.push(`M${X(x).toFixed(1)} ${Y(y - e).toFixed(1)}V${Y(y + e).toFixed(1)}`); if (y >= lo && y <= hi) pts.push(`<circle class="pl-pt" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="2.4"/>`); });
        out.push(`<path class="pl-err" d="${err.join("")}"/>`, pts.join(""));
      }
      out.push(`<path class="ov-model" d="M${model.map(m => X(m[0]).toFixed(1) + " " + Y(m[1]).toFixed(1)).join("L")}"/>`);
      const text = `${sig ? "Folded TESS light curve" : "Transit model"} of TIC ${pick.row.tic} at ${pick.P.toFixed(2)} days, ${Math.round(pick.depth)} ppm deep and ${pick.hours.toFixed(1)} hours long`;
      chart.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${text}">${out.join("")}</svg><i class="ov-line" style="top:${top}px;height:${h - top - bottom}px"></i><i class="ov-dot"></i>`;
      chart.at = { X, Y, win, l, r, w, model, line: chart.querySelector(".ov-line"), dot: chart.querySelector(".ov-dot") };  // moved without repainting the chart
      mark(O.hoursFromTransit(pick, t));
    }
    function mark(h) {
      const c = chart.at; if (!c) return;
      const alpha = smooth(1, .94, Math.abs(h) / c.win), n = c.model.length - 1, f = clamp((h - c.model[0][0]) / (c.model[n][0] - c.model[0][0]) * n, 0, n), i = Math.min(Math.floor(f), n - 1);
      put(c.line, c.X(h), 0, alpha); put(c.dot, c.X(h), c.Y(mix(c.model[i][1], c.model[i + 1][1], f - i)), alpha);
    }

    /* ----- words around the picture ----- */
    const days = p => p.P.toFixed(1) + " days";
    function describe() {
      const r = pick.row, star = sys.planets[0].row;
      if (opts.title !== false) $(".ov-title").innerHTML = `<strong>${opts.link ? `<a href="orbits.html#tic-${r.tic}">TIC ${r.tic}</a>` : `TIC ${r.tic}`}</strong><span>${TPC.fmtInt(star.teff_k)} K, ${TPC.fmt(star.rstar, 2)} Sun radii, ${TPC.fmt(star.distance_pc, 0)} pc away</span>`;
      if (G) canvas.setAttribute("aria-label", `Three-dimensional view of TIC ${r.tic} with ${sys.planets.length === 1 ? "one candidate on its orbit" : sys.planets.length + " candidates on their orbits"}`);
      $(".ov-chips").innerHTML = sys.planets.map((p, i) => `<button type="button" class="ov-chip" data-id="${p.id}" aria-pressed="${p === pick}"><i class="ov-c${i % 3 + 1}"></i><b>${p.letter ? "Candidate " + p.letter + ", " : ""}${days(p)}</b><span>${TPC.round1(p.row.radius_earth)} Earth radii</span><span>${p.row.tier}${p.row.is_new ? ", new" : ""}</span></button>`).join("");
      $("[data-view=whole]").hidden = !sys.giant;
      $(".ov-source").innerHTML = curve ? "<b>TESS data.</b> Points: brightness folded so that every transit lines up, with 1σ errors. Line: fitted transit. Band: measured duration."
        : "<b>Model only.</b> No folded data are stored here for this signal. The line is computed from the orbit shown and the depth in the catalog. Band: measured duration.";
      chart.dataset.color = sys.planets.indexOf(pick) % 3 + 1;
      const shown = O.crossingHours(pick);
      $(".ov-note").textContent = ["These are candidates, not confirmed planets. The star and the orbits are to scale. The planets are enlarged, except in the view from Earth. Circular orbits are assumed, and their direction on the sky is not known.",
        pick.fitted ? "" : shown > .97 * pick.hours ? "The tilt of this orbit was not fitted. It is chosen so that the crossing lasts as long as the measured transit."
          : `The tilt of this orbit was not fitted. A circular orbit allows at most ${shown.toFixed(1)} hours for the crossing here, less than the ${pick.hours.toFixed(1)} hours measured.`,
        sys.extra.note || ""].filter(Boolean).join(" ");
    }
    function syncViews() {
      el.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
      const s = $("[data-act=size]"); s.disabled = view === "earth"; s.setAttribute("aria-pressed", String(trueSize || view === "earth"));
    }
    function syncPlay() { const b = $("[data-act=play]"), name = playing ? "Pause" : "Play"; b.innerHTML = icon(playing ? "pause" : "play"); b.title = name; b.setAttribute("aria-label", name); }
    function setPlaying(on) { if (still) return; playing = on; last = performance.now(); syncPlay(); wake(); }
    function setSpeed(x, from) {
      if (!(x > 0)) return; speed = clamp(x, .1, 20);
      if (from !== speedSlider) speedSlider.value = Math.log10(speed);
      if (from !== speedBox) speedBox.value = +speed.toFixed(speed < 1 ? 2 : 1);
    }

    function select(id, quiet) {
      const p = sys.planets.find(x => x.id === id) || sys.planets[0], mine = ++request;
      pick = p; curve = null;
      const ready = p.row.plot ? TPC.signal(p.key).catch(() => null) : Promise.resolve(null);
      if (!quiet && opts.onselect) opts.onselect(p.row, sys);
      return ready.then(sig => { if (mine !== request) return; curve = sig; describe(); drawChart(); wake(); });
    }

    function show(tic, id) {
      return TPC.candidates().then(rows => {
        const mine = rows.filter(r => r.tic === Number(tic)); if (!mine.length) return false;
        const extra = EXTRA[tic] || {}, planets = mine.map(O.candidate).sort((a, b) => a.P - b.P), star = mine[0], reach = planets[planets.length - 1].a;
        sys = { tic: star.tic, planets, extra, reach: Math.max(reach, 1.6), color: O.starColor(star.teff_k), sight: 1.24 * Math.max(reach, 2.2), labels: [] };
        if (extra.giant) { const au = O.SUN_PER_AU / star.rstar; sys.giant = Object.assign({ a: O.keplerAu(extra.giant.P, star.mstar) * au, earth: au, t0: planets[0].t0 - 190 }, extra.giant); }
        labels.textContent = "";
        const add = (cls, text) => { const n = document.createElement("span"); n.className = cls; n.textContent = text; labels.append(n); n.half = n.offsetWidth / 2; return n; };
        sys.labels = planets.map(p => add("ov-label", (p.letter ? p.letter + ", " : "") + days(p)));
        if (sys.giant) { sys.labels.push(add("ov-label", "Giant Companion")); sys.ruler = add("ov-label is-quiet", "Earth's Orbit, for Scale"); }
        sys.arrow = add("ov-arrow", ""); sys.toEarth = add("ov-label is-quiet", "To Earth");
        if (G) G.setImage(null);
        if (extra.image && G) {
          const e = extra.image, z = 1.7 * reach, size = 1.45 * reach; sys.image = { z, quad: [(.5 - e.star[0] / e.size) * size, (e.star[1] / e.size - .5) * size, -z, size] };
          sys.caption = add("ov-label is-quiet", "Roman Image, Not to Scale");
          const img = new Image(), own = sys; img.onload = () => { if (sys === own) { sys.photo = imageCanvas(img, e); G.setImage(sys.photo); wake(); } }; img.src = e.src;
        }
        const first = planets.find(p => p.id === id) || planets.find(p => p.row.is_new) || planets[0];
        pick = first; t = first.t0 - (calm || still ? .12 * first.P : Math.min(2.2 * first.hours, 11 * first.P) / 24); wind = null; view = "orbit"; el.classList.add("is-ready");
        measure(); go("orbit", true);
        return select(first.id, true).then(() => first.row);
      });
    }

    /* ----- hands ----- */
    el.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.id) { if (b.dataset.id !== pick.id) select(b.dataset.id); return; }
      if (b.dataset.view) { const v = b.dataset.view; go(v); if (v === "earth" && Math.abs(O.hoursFromTransit(pick, t)) > .6 * pick.hours) windTo(-.95 * pick.hours); return; }
      const act = b.dataset.act;
      if (act === "play") setPlaying(!playing);
      else if (act === "next") windTo(-.95 * pick.hours);
      else if (act === "slow") { slowMotion = !slowMotion; b.setAttribute("aria-pressed", String(slowMotion)); wake(); }
      else if (act === "size") { trueSize = !trueSize; syncViews(); wake(); }
      else if (act === "reset") go("orbit");
      else if (act === "link" && navigator.clipboard) {
        const url = new URL(`orbits.html#tic-${sys.tic}`, location.href).href;
        navigator.clipboard.writeText(url).then(() => { b.classList.add("is-done"); b.title = "Link copied"; setTimeout(() => { b.classList.remove("is-done"); b.title = "Copy the link to this system"; }, 1500); }, () => {});
      }
    });
    speedSlider.addEventListener("input", () => setSpeed(Math.pow(10, speedSlider.value), speedSlider));
    speedBox.addEventListener("input", () => setSpeed(Number(speedBox.value), speedBox));
    speedBox.addEventListener("change", () => setSpeed(speed));
    let resume = false;
    const hold = () => { if (!resume) { resume = playing; playing = false; wind = null; } }, letGo = () => { if (resume) { resume = false; playing = true; last = performance.now(); wake(); } };
    scrub.addEventListener("input", () => { hold(); t += scrub.value * pick.P - O.hoursFromTransit(pick, t) / 24; wake(); });
    ["change", "pointerup", "blur"].forEach(n => scrub.addEventListener(n, letGo));
    const pull = e => { const c = chart.at; if (!c) return; const h = clamp((e.clientX - chart.getBoundingClientRect().left - c.l) / (c.w - c.l - c.r) * 2 - 1, -1, 1) * c.win; t += (h - O.hoursFromTransit(pick, t)) / 24; wake(); };
    chart.addEventListener("pointerdown", e => { if (e.button) return; chart.setPointerCapture(e.pointerId); hold(); pull(e); });
    chart.addEventListener("pointermove", e => { if (chart.hasPointerCapture(e.pointerId)) pull(e); });
    ["pointerup", "pointercancel"].forEach(n => chart.addEventListener(n, letGo));

    const surface = still || canvas, spot = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let moved = 0;
    surface.addEventListener("pointerdown", e => { if (e.button) return; surface.setPointerCapture(e.pointerId); fingers.set(e.pointerId, spot(e)); if (fingers.size === 1) moved = 0; });
    surface.addEventListener("pointermove", e => {
      const was = fingers.get(e.pointerId); if (!was) return;
      const now = spot(e), dx = now[0] - was[0], dy = now[1] - was[1]; moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 4) return;
      if (view === "earth" || view === "orbit") free();
      if (fingers.size === 1) {
        if (e.shiftKey) { cam.x += dx; cam.y -= dy; } else { cam.yaw -= dx * .006; cam.pitch = clamp(cam.pitch + dy * .006, -1.55, 1.55); }
      } else {
        const other = [...fingers].find(f => f[0] !== e.pointerId)[1], gap = p => Math.hypot(p[0] - other[0], p[1] - other[1]);
        cam.x += dx / 2; cam.y -= dy / 2; zoom(gap(now) / Math.max(gap(was), 1), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
      }
      fingers.set(e.pointerId, now); wake();
    });
    ["pointerup", "pointercancel"].forEach(n => surface.addEventListener(n, e => {
      if (!fingers.delete(e.pointerId) || n !== "pointerup" || moved >= 4) return;
      const [x, y] = spot(e); let best = null, near = 18;
      sys.planets.forEach(p => { const q = screen(toCam(O.place(p, t))), d = Math.hypot(q[0] - x, q[1] - y); if (d < near) { near = d; best = p; } });
      if (best && best !== pick) select(best.id);
    }));
    // The wheel belongs to the page until the visitor has clicked into the view. A click outside or Escape gives it back.
    stage.addEventListener("focusin", () => stage.classList.add("is-active"));
    stage.addEventListener("focusout", () => stage.classList.remove("is-active"));
    surface.addEventListener("wheel", e => {
      if (!stage.classList.contains("is-active") || e.ctrlKey) return;
      e.preventDefault(); if (view === "earth" || view === "orbit") free();
      zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 20 : 1), -200, 200) * .0016), ...spot(e));
    }, { passive: false });
    const typing = n => n && (n.isContentEditable || /^(TEXTAREA|SELECT)$/.test(n.tagName) || (n.tagName === "INPUT" && !/^(range|checkbox|radio|button)$/.test(n.type)));
    window.addEventListener("keydown", e => {
      if (e.key === "Escape" && stage.contains(document.activeElement)) document.activeElement.blur();
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || !visible || !sys) return;
      const k = e.key === "=" ? "+" : e.key.toLowerCase();
      if (k === "r") go("orbit"); else if (k === "shift" || "adwsqe+-".includes(k)) { held.add(k); if (held.size === 1) last = performance.now(); if (k !== "shift") wake(); }
    });
    window.addEventListener("keyup", e => { const k = e.key === "=" ? "+" : e.key.toLowerCase(); held.delete(k); });
    window.addEventListener("blur", () => held.clear());

    /* ----- size, sight, lost context ----- */
    function measure() {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || (w === W && h === H && ratio === Math.min(devicePixelRatio || 1, 2))) return;
      const old = Math.min(W, H); W = w; H = h; ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (G) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
      if (!sys) return;
      if (view !== "free") go(view, true); else if (old) cam.s *= Math.min(W, H) / old;
      draw();
    }
    new ResizeObserver(measure).observe(stage);
    new ResizeObserver(drawChart).observe(chart);
    new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; last = performance.now(); held.clear(); wake(); }, { rootMargin: "40px" }).observe(el);
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); });
    canvas.addEventListener("webglcontextrestored", () => { G = graphics(canvas) || G; if (sys && sys.photo) G.setImage(sys.photo); wake(); });
    $("[data-act=slow]").setAttribute("aria-pressed", "true"); syncPlay(); syncViews();
    if (!navigator.clipboard) $("[data-act=link]").hidden = true;

    // state, at and gl are there for checks from the console.
    return { show, select, go, draw, play: setPlaying, state: () => ({ t, h: sys && O.hoursFromTransit(pick, t), cam, view, playing, frames, W, H, pick, sys, screen: p => screen(toCam(p)) }), at: hours => { t = pick.t0 + hours / 24; wind = null; draw(); }, gl: G && G.gl };
  };
})();
