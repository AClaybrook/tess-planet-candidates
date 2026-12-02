/* BJD_TDB -> geocentric UTC for predicted transit times.
 *
 * A transit epoch in BJD_TDB is the time the light reached the Solar System barycentre. Light reaches the Earth
 * earlier or later by the Roemer delay (r_earth . n_star) / c, up to +-8.3 minutes, where r_earth is the Earth's
 * barycentric position and n_star the unit vector to the star. This file removes that delay and TT - UTC.
 *
 * Earth's barycentric position: the Astronomical Almanac low-precision solar coordinates (good to 0.01 deg,
 * referred here to the J2000 equinox) plus the Sun's reflex motion about the barycentre from Jupiter, Saturn,
 * Uranus and Neptune on circular orbits at their mean longitudes. Error below about 1 s of light time for
 * 1950-2050; tests/test_transit_times.py checks it against astropy. TDB - TT (< 2 ms) is ignored.
 * Usable in the browser (window.TPC.ephem) and from Node (module.exports).
 */
(function (root) {
  "use strict";
  var D2R = Math.PI / 180;
  var EPS = 23.4392911 * D2R;            // obliquity of the ecliptic at J2000
  var AU_LIGHT_DAYS = 499.004783836 / 86400;
  var TT_UTC_S = 69.184;                 // TT - UTC: 32.184 s + 37 leap seconds (valid since 2017)
  var PRECESSION_DEG_PER_DAY = 3.8246e-5; // 50.29 arcsec per year: equinox of date -> J2000
  // [mass / M_sun, semi-major axis (AU), mean longitude at J2000 (deg), mean motion (deg/day)]
  var PLANETS = [
    [1 / 1047.348, 5.2026, 34.39644, 0.08308682],
    [1 / 3497.902, 9.5549, 49.95424, 0.03347005],
    [1 / 22902.94, 19.2184, 313.23810, 0.01173120],
    [1 / 19412.24, 30.1104, -55.12003, 0.00598109]
  ];

  // Earth's barycentric position (AU, ICRS/J2000 equatorial axes) at Julian date jd (TT or TDB).
  function earthBarycentric(jd) {
    var n = jd - 2451545.0;
    var g = (357.528 + 0.9856003 * n) * D2R;
    var lam = (280.460 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g) - PRECESSION_DEG_PER_DAY * n) * D2R;
    var R = 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);
    var x = -R * Math.cos(lam), y = -R * Math.sin(lam);  // heliocentric Earth = minus the geocentric Sun
    for (var i = 0; i < PLANETS.length; i++) {          // plus the Sun's offset from the barycentre
      var p = PLANETS[i], l = (p[2] + p[3] * n) * D2R;
      x -= p[0] * p[1] * Math.cos(l);
      y -= p[0] * p[1] * Math.sin(l);
    }
    return [x, y * Math.cos(EPS), y * Math.sin(EPS)];
  }

  // BJD_TDB - JD_TDB(geocentre) in days for a star at (ra, dec) in degrees; 0 when the position is unknown.
  function roemerDays(jd, raDeg, decDeg) {
    if (raDeg == null || decDeg == null || !isFinite(raDeg) || !isFinite(decDeg)) return 0;
    var r = earthBarycentric(jd), a = raDeg * D2R, d = decDeg * D2R;
    return (r[0] * Math.cos(d) * Math.cos(a) + r[1] * Math.cos(d) * Math.sin(a) + r[2] * Math.sin(d)) * AU_LIGHT_DAYS;
  }

  // Geocentric UTC (Unix milliseconds) of an event at bjd (BJD_TDB) on a star at (ra, dec).
  function bjdToUtcMs(bjd, raDeg, decDeg) {
    var jdGeo = bjd - roemerDays(bjd, raDeg, decDeg);
    return (jdGeo - 2440587.5) * 86400000 - TT_UTC_S * 1000;
  }

  // Inverse for a time near now: the BJD_TDB that bjdToUtcMs maps to ms (two fixed-point steps).
  function utcMsToBjd(ms, raDeg, decDeg) {
    var jd = (ms + TT_UTC_S * 1000) / 86400000 + 2440587.5, b = jd;
    for (var k = 0; k < 2; k++) b = jd + roemerDays(b, raDeg, decDeg);
    return b;
  }

  var api = { earthBarycentric: earthBarycentric, roemerDays: roemerDays, bjdToUtcMs: bjdToUtcMs,
    utcMsToBjd: utcMsToBjd, TT_UTC_S: TT_UTC_S };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.TPC = root.TPC || {}; root.TPC.ephem = api; }
})(typeof window !== "undefined" ? window : this);
