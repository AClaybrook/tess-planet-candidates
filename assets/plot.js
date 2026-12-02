/* Inline-SVG plots for one signal: the folded light curve and the depth of each observed transit.
   Colours come from CSS classes (.pl-*), so both themes work without redrawing. */
(function () {
  "use strict";
  var TPC = (window.TPC = window.TPC || {});
  var uid = 0;

  function nice(step) {
    var p = Math.pow(10, Math.floor(Math.log10(step))), f = step / p;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
  }
  function ticks(lo, hi, n) {
    var s = nice((hi - lo) / (n || 5)), out = [];
    for (var v = Math.ceil(lo / s) * s; v <= hi + s * 1e-9; v += s) out.push(Math.abs(v) < s * 1e-9 ? 0 : v);
    return { values: out, step: s };
  }
  function label(v, step) {
    var d = step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(step)));
    return v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function frame(o) {
    // o: {w,h,l,r,t,b,x0,x1,y0,y1,xlabel,ylabel,xticks,yticks,title,desc,xfmt}
    var id = "pl" + (++uid);
    var X = function (v) { return o.l + (v - o.x0) / (o.x1 - o.x0) * (o.w - o.l - o.r); };
    var Y = function (v) { return o.t + (o.y1 - v) / (o.y1 - o.y0) * (o.h - o.t - o.b); };
    var s = ['<svg viewBox="0 0 ' + o.w + " " + o.h + '" role="img" aria-labelledby="' + id + 't ' + id + 'd" preserveAspectRatio="xMidYMid meet">',
      '<title id="' + id + 't">' + TPC.esc(o.title) + "</title><desc id=\"" + id + 'd">' + TPC.esc(o.desc) + "</desc>"];
    var yt = ticks(o.y0, o.y1, o.yticks || 5), xt = ticks(o.x0, o.x1, o.xticks || 6);
    yt.values.forEach(function (v) {
      s.push('<line class="pl-grid" x1="' + o.l + '" x2="' + (o.w - o.r) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/>');
      s.push('<text class="pl-tick" x="' + (o.l - 6) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" text-anchor="end">' + label(v, yt.step) + "</text>");
    });
    xt.values.forEach(function (v) {
      s.push('<line class="pl-grid" y1="' + o.t + '" y2="' + (o.h - o.b) + '" x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '"/>');
      s.push('<text class="pl-tick" y="' + (o.h - o.b + 15) + '" x="' + X(v).toFixed(1) + '" text-anchor="middle">' + (o.xfmt ? o.xfmt(v) : label(v, xt.step)) + "</text>");
    });
    s.push('<line class="pl-axis" x1="' + o.l + '" x2="' + (o.w - o.r) + '" y1="' + (o.h - o.b) + '" y2="' + (o.h - o.b) + '"/>');
    s.push('<text class="pl-label" x="' + ((o.l + o.w - o.r) / 2) + '" y="' + (o.h - 6) + '" text-anchor="middle">' + TPC.esc(o.xlabel) + "</text>");
    s.push('<text class="pl-label" transform="translate(13 ' + ((o.t + o.h - o.b) / 2) + ') rotate(-90)" text-anchor="middle">' + TPC.esc(o.ylabel) + "</text>");
    return { s: s, X: X, Y: Y };
  }

  // Folded light curve: median of all observed transits per 10-minute slice (points, with errors) and the fitted model.
  TPC.foldPlot = function (sig) {
    var f = sig.fold, m = sig.model, dep = Math.max(sig.depth, 1);
    var win = sig.win_h;
    var lo = -1.9 * dep, hi = 0.9 * dep;
    var errs = f.e.slice().sort(function (a, b) { return a - b; }), medErr = errs.length ? errs[Math.floor(errs.length / 2)] : 0;
    lo = Math.min(lo, -dep - 3 * medErr); hi = Math.max(hi, 3 * medErr);
    var o = { w: 640, h: 300, l: 58, r: 14, t: 14, b: 40, x0: -win, x1: win, y0: lo, y1: hi, xlabel: "Hours from mid-transit",
      ylabel: "Relative flux (ppm)", title: "Folded light curve of TIC " + sig.tic,
      desc: "Median flux of " + sig.n_obs + " observed transits in 10-minute slices, folded on the " + sig.P.toFixed(5) +
        "-day period, with the fitted transit model. Depth " + Math.round(sig.depth) + " ppm, duration " + sig.dur_h.toFixed(2) + " hours." };
    var F = frame(o), s = F.s, X = F.X, Y = F.Y;
    s.push('<rect class="pl-band" x="' + X(-sig.dur_h / 2).toFixed(1) + '" width="' + (X(sig.dur_h / 2) - X(-sig.dur_h / 2)).toFixed(1) + '" y="' + o.t + '" height="' + (o.h - o.t - o.b) + '"/>');
    s.push('<line class="pl-zero" x1="' + o.l + '" x2="' + (o.w - o.r) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '"/>');
    var err = [], pts = [], clip = [];
    for (var i = 0; i < f.h.length; i++) {
      var x = X(f.h[i]), y = f.y[i];
      if (y < lo || y > hi) { clip.push('<path class="pl-clip" d="M' + x.toFixed(1) + " " + (y < lo ? Y(lo) - 1 : Y(hi) + 1).toFixed(1) + (y < lo ? "l-3 -5h6z" : "l-3 5h6z") + '"/>'); continue; }
      var e0 = Math.max(lo, y - f.e[i]), e1 = Math.min(hi, y + f.e[i]);
      err.push("M" + x.toFixed(1) + " " + Y(e0).toFixed(1) + "V" + Y(e1).toFixed(1));
      pts.push('<circle class="pl-pt" cx="' + x.toFixed(1) + '" cy="' + Y(y).toFixed(1) + '" r="2.3"/>');
    }
    s.push('<path class="pl-err" d="' + err.join("") + '"/>');
    s.push(pts.join(""), clip.join(""));
    var d = [];
    for (var j = 0; j < m.h.length; j++) if (m.h[j] >= -win && m.h[j] <= win) d.push((d.length ? "L" : "M") + X(m.h[j]).toFixed(1) + " " + Y(Math.max(lo, m.y[j])).toFixed(1));
    s.push('<path class="pl-model" d="' + d.join("") + '"/>');
    s.push("</svg>");
    return s.join("");
  };

  // Depth of each observed transit with its 1-sigma error, against time, with the fitted depth.
  TPC.depthPlot = function (sig) {
    var t = sig.transits;
    if (!t || !t.t.length) return "";
    var t0 = Math.min.apply(null, t.t), t1 = Math.max.apply(null, t.t), pad = Math.max(5, (t1 - t0) * 0.03);
    var ys = [];
    for (var i = 0; i < t.d.length; i++) ys.push(t.d[i] - t.e[i], t.d[i] + t.e[i]);
    ys.sort(function (a, b) { return a - b; });
    var q = function (p) { return ys[Math.min(ys.length - 1, Math.max(0, Math.floor(p * (ys.length - 1))))]; };
    var lo = Math.min(0, q(0.02)), hi = Math.max(sig.depth * 2, q(0.98));
    var toYear = function (btjd) { return 2000 + (btjd + 2457000 - 2451544.5) / 365.25; };
    var o = { w: 640, h: 220, l: 58, r: 14, t: 14, b: 40, x0: toYear(t0 - pad), x1: toYear(t1 + pad), y0: lo, y1: hi, yticks: 4, xticks: 6,
      xlabel: "Year", ylabel: "Depth (ppm)", title: "Depth of each observed transit of TIC " + sig.tic,
      desc: t.t.length + " observed transits, each with its fitted depth and 1-sigma error, against the fitted depth of " + Math.round(sig.depth) + " ppm.",
      xfmt: function (v) { return v.toFixed(Math.abs(v - Math.round(v)) < 1e-6 ? 0 : 1); } };
    var F = frame(o), s = F.s, X = F.X, Y = F.Y;
    s.push('<line class="pl-zero" x1="' + o.l + '" x2="' + (o.w - o.r) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '"/>');
    s.push('<line class="pl-ref" x1="' + o.l + '" x2="' + (o.w - o.r) + '" y1="' + Y(sig.depth).toFixed(1) + '" y2="' + Y(sig.depth).toFixed(1) + '"/>');
    var err = [], pts = [], r = t.t.length > 120 ? 1.6 : 2.3;
    for (var k = 0; k < t.t.length; k++) {
      var x = X(toYear(t.t[k])), y = Math.max(lo, Math.min(hi, t.d[k]));
      err.push("M" + x.toFixed(1) + " " + Y(Math.max(lo, t.d[k] - t.e[k])).toFixed(1) + "V" + Y(Math.min(hi, t.d[k] + t.e[k])).toFixed(1));
      pts.push('<circle class="pl-pt" cx="' + x.toFixed(1) + '" cy="' + Y(y).toFixed(1) + '" r="' + r + '"/>');
    }
    s.push('<path class="pl-err" d="' + err.join("") + '"/>', pts.join(""), "</svg>");
    return s.join("");
  };
})();
