/* Geometry of the orbit view. No drawing here, so it also runs in Node (module.exports) for checks.
 *
 * Units: the star's radius is 1. Axes as seen from Earth: x to the right, y up, z towards Earth.
 * Every orbit is a circle. Its size is the fitted a/R* where the catalog has one, otherwise it follows from the period
 * and the star's mass (Kepler's third law). Its tilt is the fitted impact parameter where there is one. Without a fit,
 * the tilt is the one that makes the crossing last as long as the measured transit.
 *
 * Required Notice: Copyright (c) 2026 Austin Claybrook (https://aclaybrook.github.io/tess-planet-candidates/)
 * Required Notice: Please credit Austin Claybrook and cite https://doi.org/10.5281/zenodo.25648885
 * Free for noncommercial use as long as these notices stay. For commercial use, ask the author first.
 * License: https://polyformproject.org/licenses/noncommercial/1.0.0
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 */
(function (root) {
  "use strict";
  var SUN_PER_AU = 215.032, EARTH_PER_SUN = 109.076, YEAR = 365.25, TAU = 2 * Math.PI;

  function keplerAu(days, mstar) { return Math.cbrt(mstar * Math.pow(days / YEAR, 2)); }

  function candidate(r) {
    var fitted = r.a_over_rstar != null && r.impact_parameter != null;
    var p = { row: r, id: r.id, key: r.key, letter: r.planet, P: r.period_d, t0: r.epoch_bjd_tdb, hours: r.duration_h, depth: r.depth_ppm,
      fitted: fitted, k: r.radius_ratio != null ? r.radius_ratio : r.radius_earth / EARTH_PER_SUN / r.rstar };
    p.a = fitted ? r.a_over_rstar : keplerAu(p.P, r.mstar) * SUN_PER_AU / r.rstar;
    if (fitted) p.b = r.impact_parameter;
    else {
      var s2 = Math.pow(Math.sin(Math.PI * p.hours / 24 / p.P), 2);
      p.b = Math.sqrt(Math.max(0, (Math.pow(1 + p.k, 2) - p.a * p.a * s2) / (1 - s2)));
    }
    p.cosi = p.b / p.a;
    p.sini = Math.sqrt(1 - p.cosi * p.cosi);
    return p;
  }

  // Phase angle at time t (BJD_TDB): 0 at mid-transit, growing to 2 pi over one orbit.
  function angle(p, t) { var n = (t - p.t0) / p.P; return TAU * (n - Math.floor(n)); }

  function place(p, t) {
    var f = angle(p, t);
    return [p.a * Math.sin(f), -p.a * Math.cos(f) * p.cosi, p.a * Math.cos(f) * p.sini];
  }

  // Hours from the nearest mid-transit, negative before it.
  function hoursFromTransit(p, t) { var n = (t - p.t0) / p.P; return (n - Math.round(n)) * p.P * 24; }

  // Hours from first to last contact in this geometry.
  function crossingHours(p) {
    var s = (Math.pow(1 + p.k, 2) - p.b * p.b) / (p.a * p.a - p.b * p.b);
    return s <= 0 ? 0 : p.P * 24 / Math.PI * Math.asin(Math.min(1, Math.sqrt(s)));
  }

  // Area that a disc of radius k covers on a disc of radius 1, with their centers d apart.
  function covered(d, k) {
    if (d >= 1 + k) return 0;
    if (d <= 1 - k) return Math.PI * k * k;
    var u = Math.acos((d * d + k * k - 1) / (2 * d * k)), v = Math.acos((d * d + 1 - k * k) / (2 * d));
    return k * k * u + v - Math.sqrt(Math.max(0, (1 + k - d) * (d + k - 1) * (d - k + 1) * (d + k + 1))) / 2;
  }

  // Model brightness change (ppm) at h hours from mid-transit: this geometry with the depth of the catalog.
  function dip(p, h) {
    var q = place(p, p.t0 + h / 24);
    return q[2] <= 0 ? 0 : -p.depth * covered(Math.hypot(q[0], q[1]), p.k) / covered(p.b, p.k);
  }

  // Color of a star, 0 to 1 per channel: a black body, a little more colorful than it would look, so that stars can be told apart.
  var HEAT = [[2800, 255, 170, 86], [3500, 255, 188, 114], [4000, 255, 203, 140], [4500, 255, 216, 166], [5000, 255, 228, 190],
    [5500, 255, 237, 209], [6000, 255, 244, 228], [6800, 248, 247, 252]];
  function starColor(kelvin) {
    var i = 1;
    while (i < HEAT.length - 1 && kelvin > HEAT[i][0]) i++;
    var lo = HEAT[i - 1], hi = HEAT[i], f = Math.max(0, Math.min(1, (kelvin - lo[0]) / (hi[0] - lo[0])));
    return [1, 2, 3].map(function (c) { return (lo[c] + f * (hi[c] - lo[c])) / 255; });
  }

  var api = { SUN_PER_AU: SUN_PER_AU, keplerAu: keplerAu, candidate: candidate, angle: angle, place: place,
    hoursFromTransit: hoursFromTransit, crossingHours: crossingHours, dip: dip, starColor: starColor };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.TPC = root.TPC || {}; root.TPC.orbit = api; }
})(typeof window !== "undefined" ? window : this);
