# TESS planet candidates

Small transiting-planet candidates found in an independent search of public NASA TESS data around nearby K and M
dwarfs, with the evidence behind each. These are **candidates**, not confirmed planets.

## Survey release, version 2 (1 December 2026)

**Draft, in active development.** [**tess-kmdwarf-search-2026-11/**](tess-kmdwarf-search-2026-11/): 207 candidate
signals on 196 stars from a search of 231,985 nearby K and M dwarfs. 54 signals are in my strong tier. 136 signals on 130 stars
are first reports, 16 of them strong (for example TIC 149583019 at 6.209 days, TIC 149928372 at 16.364 days and
TIC 262843927 at 24.109 days); the other 71 are independent recoveries of earlier listings. "Strong" means a vetted
candidate, not a validated or confirmed planet.

- Citable record, version 2: [doi:10.5281/zenodo.24733521](https://doi.org/10.5281/zenodo.24733521)
- All versions (concept DOI): [doi:10.5281/zenodo.24680207](https://doi.org/10.5281/zenodo.24680207)
- Version 1 (30 November 2026, 95 signals on 87 stars): [doi:10.5281/zenodo.24680209](https://doi.org/10.5281/zenodo.24680209)

The interactive [candidate viewer](https://aclaybrook.github.io/tess-planet-candidates/tess-kmdwarf-search-2026-11/viewer.html)
shows 205 of the 207 version 2 signals (the two sibling-search signals are only in `candidates.csv`).

## Earlier report

[**TOI-1467-candidate-2/**](TOI-1467-candidate-2/): the first candidate from this search, reported on 27 November 2026
before the survey release: a 3.154-day, 1.27 Earth-radius signal inside the orbit of the confirmed planet TOI-1467 b
(TIC 240968774). It is also in the release above, as a first report.

## The search, in brief

- **Sample:** 231,985 K and M dwarfs, most within 200 parsecs, from the TESS Input Catalog, searched in fifteen
  waves at 0.5–20 day periods; 58,435 stars with many sectors were also searched at 18–50 days, where the habitable
  zone lies, and 117,566 stars plus the newest waves at 0.2–0.5 days.
- **Method:** box least-squares transit search of SPOC, TESS-SPOC and QLP light curves; automated tests for
  eclipsing binaries and stellar variability; then a second round of checks: per-sector depths, the star's own
  flipped light curve, an independent Transit Least Squares search, a pixel-level test of which star the dip
  comes from, and the TRICERATOPS false-positive probability.
- **Calibration:** on the wave 1–2 stars the pipeline recovers 90% of the known planets (124 of 138); 708 synthetic
  planets injected into real light curves measure its sensitivity; the same search on inverted light curves gives
  the false-alarm rate.
- **Details:** the note in [tess-kmdwarf-search-2026-11/](tess-kmdwarf-search-2026-11/) describes every step.

The search is continuing (wave 16 is running). New candidates will appear here with the next citable release.

Acknowledgement: this research has made use of the Exoplanet Follow-up
Observation Program (ExoFOP; DOI: 10.26134/ExoFOP5) website, which is
operated by the California Institute of Technology, under contract with the
National Aeronautics and Space Administration under the Exoplanet Exploration
Program. It uses data collected by the TESS mission, obtained from the MAST
data archive at the Space Telescope Science Institute (STScI).
