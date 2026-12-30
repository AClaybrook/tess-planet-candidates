# Planet Candidates from Combined TESS, Gaia and Nancy Grace Roman Data

A search of about 340,000 nearby stars in public TESS data. Each transit signal was checked against several other data sets, including Gaia DR4 and the first images from the Nancy Grace Roman Space Telescope.

The catalog holds 450 signals. Tier 1, the highest of its three tiers, has 130, and 34 of those were on none of the public lists checked. Every entry is an **unconfirmed planet candidate**. The paper is a preprint and has not been peer reviewed yet.

- **Website:** https://aclaybrook.github.io/tess-planet-candidates/
- **Showcase:** https://aclaybrook.github.io/tess-planet-candidates/showcase.html, five systems on one page. It is one file, [`showcase.html`](showcase.html), that can be saved and shared.
- **Orbits in 3D:** https://aclaybrook.github.io/tess-planet-candidates/orbits.html, one address per star, such as `orbits.html#tic-262843927`
- **Sky pictures:** each star has a picture of its neighbors from Gaia DR4 ([`data/sky.json`](data/sky.json)), and six have images from Roman ([`figures/roman/`](figures/roman/))
- **Paper:** [`files/planet_candidates.pdf`](files/planet_candidates.pdf)
- **Catalog:** [`data/planet_candidates.csv`](data/planet_candidates.csv), 450 rows. The `tier` column separates Tier 1 from the rest.
- **Removed signals:** [`data/removed_signals.csv`](data/removed_signals.csv), 95 rows, each with the main reason.
- **Cite:** [doi:10.5281/zenodo.24680207](https://doi.org/10.5281/zenodo.24680207), which always opens the newest version. The paper here is the release of 29 December 2026, [doi:10.5281/zenodo.25737370](https://doi.org/10.5281/zenodo.25737370). Both tables are archived with the release of 25 December 2026, [doi:10.5281/zenodo.25648885](https://doi.org/10.5281/zenodo.25648885).
- **Correction, 28 December 2026:** the release of 25 December names SPHEREx, but no SPHEREx brightness had entered its tests. It has now been used for 114 stars. No companion was found and no tier changed.
- **Archived earlier study:** [`TOI-1467-candidate-2/`](TOI-1467-candidate-2/)

This research uses public data from NASA's TESS mission and Nancy Grace Roman Space Telescope (MAST, STScI), the ESA mission Gaia (DPAC), SPHEREx, 2MASS, WISE and ZTF (IRSA), and the Exoplanet Follow-up Observing Program (ExoFOP; DOI: 10.26134/ExoFOP5).

## License

- **Code**, including the POD Viewer that draws the orbits in 3D: [PolyForm Noncommercial 1.0.0](LICENSE). Research, teaching and hobby use are free. Keep the copyright notice and credit Austin Claybrook. For commercial use, ask first.
- **Paper and catalog:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), as on Zenodo. Any use is free with credit: please cite the DOI above.
- **Images and data from missions and surveys** keep the terms of their sources.
