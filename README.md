# TESS planet candidates

Small transiting-planet candidates found in an independent search of public NASA TESS data around nearby K and M
dwarfs, with the evidence behind each. These are **candidates**, not confirmed planets.

## Survey release, version 1 (30 November 2026)

[**tess-kmdwarf-search-2026-11/**](tess-kmdwarf-search-2026-11/): 95 candidate signals on 87 stars from a search of
48,920 nearby K and M dwarfs. 58 signals are first reports (3 strong: TIC 149583019 at 6.209 days, TIC 149928372 at 16.364 days, TIC 262843927 at 24.109 days); the other 37 are
independent recoveries of earlier listings. Citable record: [doi:10.5281/zenodo.24680209](https://doi.org/10.5281/zenodo.24680209).
Browse every signal in the
[interactive candidate viewer](https://aclaybrook.github.io/tess-planet-candidates/tess-kmdwarf-search-2026-11/viewer.html).

## Earlier report

[**TOI-1467-candidate-2/**](TOI-1467-candidate-2/): the first candidate from this search, reported on 27 November 2026
before the survey release: a 3.154-day, 1.27 Earth-radius signal inside the orbit of the confirmed planet TOI-1467 b
(TIC 240968774). It is also in the release above, as a first report.

## The search, in brief

- **Sample:** 48,920 K and M dwarfs within 100 parsecs (effective temperature 2,700–4,600 K) from the TESS Input
  Catalog, searched in five waves, about 283,000 star-sectors in all; 2,594 of the nearest M dwarfs were searched
  again at 18–50 day periods, where the habitable zone lies.
- **Method:** box least-squares transit search of SPOC, TESS-SPOC and QLP light curves; automated tests for
  eclipsing binaries and stellar variability; then a second round of checks: per-sector depths, the star's own
  flipped light curve, an independent Transit Least Squares search, a pixel-level test of which star the dip
  comes from, and the TRICERATOPS false-positive probability.
- **Calibration:** the pipeline recovers 90% of the known planets in the same stars (124 of 138); 708 synthetic
  planets injected into real light curves measure its sensitivity; the same search on inverted light curves gives
  the false-alarm rate.
- **Details:** the note in [tess-kmdwarf-search-2026-11/](tess-kmdwarf-search-2026-11/) describes every step.

The search is continuing. New candidates will appear here with the next citable release.

Acknowledgement: this research has made use of the Exoplanet Follow-up
Observation Program (ExoFOP; DOI: 10.26134/ExoFOP5) website, which is
operated by the California Institute of Technology, under contract with the
National Aeronautics and Space Administration under the Exoplanet Exploration
Program. It uses data collected by the TESS mission, obtained from the MAST
data archive at the Space Telescope Science Institute (STScI).
