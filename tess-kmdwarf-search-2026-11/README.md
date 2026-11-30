# TESS search of nearby K and M dwarfs: candidate release, version 1 (30 November 2026)

**Zenodo record (citable version): [doi:10.5281/zenodo.24680209](https://doi.org/10.5281/zenodo.24680209)**

This folder mirrors the Zenodo record. The Zenodo copy is the permanent, citable one; please cite it.

An independent search of public NASA TESS light curves of 48,920 nearby K and M dwarfs at orbital periods of
0.5–20 days, plus a second search of 2,594 of the nearest M dwarfs at 18–50 days, found **95 candidate signals
on 87 stars**. 22 of them meet my strong tier.

- **58 first reports on 55 stars, 3 of them strong** (TIC 149583019 at 6.209 days, TIC 149928372 at 16.364 days, TIC 262843927 at 24.109 days). As of
  30 November 2026 none was listed in any catalogue, archive, paper or public candidate list I searched. They are
  listed below.
- **37 independent recoveries**, including 19 of the 22 strong signals. Other searches listed these first, mostly
  the eumemic/exoplanets catalogue. `candidates.csv` names the first listing for each.

These are planet candidates, not confirmed planets.

| File | Contents |
|---|---|
| [`candidates_note.pdf`](candidates_note.pdf) | The note: method, vetting, pipeline tests, notable systems and the table of all signals |
| [`candidates.csv`](candidates.csv) | All 95 signals: ephemerides with uncertainties, depth, radius, S/N, false-positive probability, every check, `first_report` and `previously_listed` |
| [`fig_yield.png`](fig_yield.png) | Planets expected versus found, by star type |
| [`fig1_period_radius.png`](fig1_period_radius.png) | Period and radius of all 95 signals; first reports in blue and green |
| [`fig2_tic26986661_folded.png`](fig2_tic26986661_folded.png) | Folded light curve of TIC 26986661 |
| [`viewer.html`](viewer.html) | Interactive candidate viewer: orbits, folded transits, orbital elements and every check for each star ([open it online](https://aclaybrook.github.io/tess-planet-candidates/tess-kmdwarf-search-2026-11/viewer.html)) |

## First reports

Epoch is a mid-transit time in BJD_TDB. Uncertainties and every check are in `candidates.csv`.

| Star | Tier | Period (d) | Epoch (BJD_TDB) | Radius (Earth radii) | S/N |
|---|---|---|---|---|---|
| TIC 149583019 | strong | 6.20940 | 2459675.6702 | 3.48 | 13.4 |
| TIC 149928372 | strong | 16.36446 | 2458896.9964 | 2.60 | 13.9 |
| TIC 262843927 | strong | 24.10895 | 2459080.1639 | 1.96 | 11.5 |
| TIC 149583019 | candidate | 3.38801 | 2459674.3002 | 2.15 | 8.5 |
| TIC 213072926 | candidate | 0.63512 | 2458461.8338 | 1.54 | 10.6 |
| TIC 318340510 | candidate | 4.61103 | 2460350.0297 | 2.67 | 9.4 |
| TIC 416613314 | candidate | 7.27875 | 2460229.0042 | 2.17 | 8.2 |
| TIC 91170592 | candidate | 0.91556 | 2459852.5858 | 2.16 | 9.2 |
| TIC 165200050 | candidate | 2.95919 | 2459169.0341 | 2.39 | 8.7 |
| TIC 107018378 | candidate | 2.43476 | 2460030.0933 | 1.19 | 10.3 |
| TIC 213072926 | candidate | 3.94192 | 2458462.2845 | 1.88 | 7.8 |
| TIC 66979777 | candidate | 11.90401 | 2460667.3597 | 1.93 | 10.1 |
| TIC 355815567 | candidate | 2.49661 | 2459604.2358 | 0.88 | 7.1 |
| TIC 377098011 | candidate | 10.50121 | 2460265.7402 | 3.19 | 9.3 |
| TIC 243101950 | candidate | 2.43351 | 2460520.5871 | 3.22 | 9.7 |
| TIC 369607394 | candidate | 1.91558 | 2459847.1245 | 1.31 | 7.5 |
| TIC 399726097 | candidate | 0.96677 | 2460239.9611 | 1.34 | 10.1 |
| TIC 149928372 | candidate | 7.95403 | 2458891.9719 | 2.28 | 8.7 |
| TIC 240968774 | candidate | 3.15413 | 2459887.1638 | 1.27 | 9.0 |
| TIC 410340599 | candidate | 3.91377 | 2460135.9454 | 1.46 | 8.8 |
| TIC 469907401 | candidate | 25.68160 | 2460162.7967 | 2.61 | 8.5 |
| TIC 437259912 | candidate | 11.53779 | 2460026.0671 | 1.16 | 9.0 |
| TIC 417618048 | candidate | 45.44669 | 2459030.9217 | 1.80 | 8.1 |
| TIC 159033763 | candidate | 1.02326 | 2461011.1670 | 1.51 | 7.8 |
| TIC 369270655 | candidate | 34.27539 | 2460122.0679 | 2.56 | 7.6 |
| TIC 387019577 | candidate | 48.56628 | 2460459.2484 | 2.37 | 7.9 |
| TIC 229152539 | candidate | 31.51625 | 2460967.8673 | 0.86 | 7.2 |
| TIC 279675130 | candidate | 45.15964 | 2458361.0876 | 1.58 | 8.0 |
| TIC 283913390 | candidate | 2.48111 | 2460669.2558 | 1.91 | 9.6 |
| TIC 149390648 | candidate | 2.83688 | 2459262.9027 | 1.25 | 12.0 |
| TIC 437335854 | candidate | 2.91933 | 2459328.4375 | 2.46 | 8.2 |
| TIC 281595874 | candidate | 25.51798 | 2460205.7311 | 2.51 | 7.2 |
| TIC 408110117 | candidate | 2.62154 | 2460934.2551 | 1.46 | 8.2 |
| TIC 417600723 | candidate | 38.97707 | 2459033.7942 | 1.73 | 7.2 |
| TIC 159333170 | candidate | 49.74482 | 2459396.5590 | 1.62 | 7.5 |
| TIC 340801195 | candidate | 5.65333 | 2460529.4131 | 2.62 | 7.8 |
| TIC 198412174 | candidate | 1.39016 | 2459697.1456 | 1.46 | 9.6 |
| TIC 387807192 | candidate | 27.31281 | 2460420.0796 | 1.81 | 7.2 |
| TIC 142534601 | candidate | 0.75629 | 2459587.0562 | 1.61 | 9.4 |
| TIC 118708441 | candidate | 6.27787 | 2459503.7577 | 2.14 | 7.1 |
| TIC 409430869 | candidate | 1.22826 | 2459690.5721 | 1.83 | 7.7 |
| TIC 443588722 | candidate | 1.42155 | 2460265.8057 | 2.21 | 7.8 |
| TIC 450335760 | candidate | 1.09533 | 2459646.9953 | 2.58 | 7.2 |
| TIC 51766940 | candidate | 8.70659 | 2459851.9413 | 2.30 | 7.2 |
| TIC 309155144 | candidate | 4.51361 | 2459354.8635 | 2.27 | 9.4 |
| TIC 352229527 | candidate | 29.90354 | 2460107.3028 | 2.91 | 9.5 |
| TIC 317300777 | candidate | 2.82109 | 2460116.5110 | 1.43 | 9.2 |
| TIC 2018876 | candidate | 30.52220 | 2460004.0854 | 2.47 | 7.2 |
| TIC 70489620 | candidate | 13.03608 | 2459116.2058 | 2.66 | 10.3 |
| TIC 178155658 | candidate | 5.36717 | 2459163.0087 | 1.41 | 8.6 |
| TIC 420110652 | candidate | 38.70710 | 2460458.3493 | 2.22 | 7.5 |
| TIC 28998331 | candidate | 0.51184 | 2459505.6237 | 1.13 | 9.5 |
| TIC 393482973 | candidate | 1.79458 | 2460956.2840 | 1.16 | 7.8 |
| TIC 164769384 | candidate | 10.04945 | 2460937.5057 | 1.83 | 7.8 |
| TIC 229689348 | candidate | 1.39613 | 2459669.3868 | 1.21 | 8.8 |
| TIC 33592921 | candidate | 13.05194 | 2459140.0454 | 2.14 | 11.5 |
| TIC 97328177 | candidate | 1.69831 | 2460227.1514 | 1.40 | 7.6 |
| TIC 178271290 | candidate | 4.65302 | 2458457.0414 | 1.55 | 7.2 |
