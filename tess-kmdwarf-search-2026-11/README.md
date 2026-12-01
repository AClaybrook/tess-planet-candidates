# TESS search of nearby K and M dwarfs: candidate release, version 2 (1 December 2026)

**Zenodo record, version 2: [doi:10.5281/zenodo.24733521](https://doi.org/10.5281/zenodo.24733521)**
(all versions: [doi:10.5281/zenodo.24680207](https://doi.org/10.5281/zenodo.24680207); version 1: [doi:10.5281/zenodo.24680209](https://doi.org/10.5281/zenodo.24680209))

This folder mirrors the Zenodo record. The Zenodo copy is the permanent, citable one; please cite it.

**This release is a draft in active development.** The survey and its vetting are still running (wave 16 is under
way), and later versions will add waves and checks, so numbers will change. "Strong" is my own top tier of vetted
candidates. It does not mean a validated or confirmed planet.

An independent search of public NASA TESS light curves of 231,985 nearby K and M dwarfs, most within 200 parsecs, at orbital
periods of 0.5–20 days (plus 18–50 days for 58,435 stars with many sectors and 0.2–0.5 days for 117,566 stars and
the newest waves) found **207 candidate signals on 196 stars**. 54 of them meet my strong tier.

- **136 first reports on 130 stars, 16 of them strong.** As of 1 December 2026 none was listed in any catalogue,
  archive, paper or public candidate list I searched. They are listed below.
- **71 independent recoveries** (38 of them strong). Other searches listed these first, mostly the
  eumemic/exoplanets catalogue. `candidates.csv` names the first listing for each.

These are planet candidates, not confirmed planets.

| File | Contents |
|---|---|
| [`candidates_note.pdf`](candidates_note.pdf) | The note (version 2, as uploaded to Zenodo): method, vetting, pipeline tests, notable systems and the table of all signals |
| [`candidates.csv`](candidates.csv) | All 207 signals: ephemerides with uncertainties, depth, radius, S/N, false-positive probability, every check, `first_report` and `previously_listed` |
| [`REJECTION.md`](REJECTION.md) | Where signals were rejected, stage by stage, for waves 1–8 only |
| [`fig_yield.png`](fig_yield.png) | Planets expected versus found, by star type |
| [`fig1_period_radius.png`](fig1_period_radius.png) | Period and radius of the signals; first reports in blue and green |
| [`fig2_tic26986661_folded.png`](fig2_tic26986661_folded.png) | Folded light curve of TIC 26986661 |
| [`viewer.html`](viewer.html) | Interactive candidate viewer ([open it online](https://aclaybrook.github.io/tess-planet-candidates/tess-kmdwarf-search-2026-11/viewer.html)). **Not updated: this is still the version 1 viewer (95 signals).** The generator (`scripts/candidate_viewer.py` in the working repository) cannot yet build the version 2 set without code changes: it finds vetting tables for only 167 of the 207 signals, because waves 9–15 are not among its sources. Use `candidates.csv` for the full list. |

## First reports

Epoch is a mid-transit time in BJD_TDB. Uncertainties and every check are in `candidates.csv`. Strong signals first,
then by rank (rough evidence order).

| Star | Tier | Period (d) | Epoch (BJD_TDB) | Radius (Earth radii) | S/N |
|---|---|---|---|---|---|
| TIC 149583019 | strong | 6.20940 | 2459675.6702 | 3.48 | 13.4 |
| TIC 149928372 | strong | 16.36446 | 2458896.9964 | 2.60 | 13.9 |
| TIC 262843927 | strong | 24.10895 | 2459080.1639 | 1.96 | 11.5 |
| TIC 166760940 | strong | 3.10284 | 2460200.2206 | 3.80 | 14.0 |
| TIC 232966812 | strong | 42.19270 | 2458872.7114 | 2.77 | 11.5 |
| TIC 213072926 | strong | 0.63512 | 2458461.8338 | 1.54 | 10.6 |
| TIC 206469244 | strong | 3.76928 | 2460945.3298 | 2.63 | 9.5 |
| TIC 79490453 | strong | 8.37437 | 2460144.8889 | 2.23 | 11.3 |
| TIC 308267017 | strong | 0.49907 | 2459141.7248 | 0.99 | 9.9 |
| TIC 423530768 | strong | 3.38509 | 2460032.5957 | 2.54 | 9.8 |
| TIC 201247574 | strong | 0.46111 | 2460203.0183 | 1.43 | 9.8 |
| TIC 432163943 | strong | 0.35603 | 2459991.8056 | 1.21 | 9.8 |
| TIC 375939912 | strong | 4.30036 | 2460538.5137 | 2.30 | 9.9 |
| TIC 410418450 | strong | 6.82018 | 2460130.2312 | 2.99 | 9.6 |
| TIC 107018378 | strong | 2.43476 | 2460030.0933 | 1.19 | 10.3 |
| TIC 149928372 | strong | 3.89081 | 2458684.4276 | 1.79 | 10.9 |
| TIC 149583019 | candidate | 3.38801 | 2459674.3002 | 2.15 | 8.5 |
| TIC 240968774 | candidate | 3.15413 | 2459887.1638 | 1.27 | 9.0 |
| TIC 318340510 | candidate | 4.61103 | 2460350.0297 | 2.67 | 9.4 |
| TIC 458487103 | candidate | 38.93742 | 2460448.0324 | 4.17 | 9.9 |
| TIC 437032771 | candidate | 2.93898 | 2459985.3583 | 2.57 | 8.6 |
| TIC 38350213 | candidate | 7.70301 | 2460951.5298 | 2.53 | 8.3 |
| TIC 116541555 | candidate | 39.07330 | 2460403.2505 | 2.63 | 9.0 |
| TIC 165857084 | candidate | 17.32846 | 2459585.5403 | 2.93 | 8.0 |
| TIC 33579422 | candidate | 18.59953 | 2460727.1029 | 2.99 | 9.1 |
| TIC 224309053 | candidate | 48.51117 | 2460448.4108 | 3.40 | 9.5 |
| TIC 438260608 | candidate | 8.38285 | 2460218.0922 | 2.52 | 9.1 |
| TIC 416613314 | candidate | 7.27875 | 2460229.0042 | 2.17 | 8.2 |
| TIC 91170592 | candidate | 0.91556 | 2459852.5858 | 2.16 | 9.2 |
| TIC 165200050 | candidate | 2.95919 | 2459169.0341 | 2.39 | 8.7 |
| TIC 70596172 | candidate | 0.45435 | 2459152.1312 | 1.80 | 8.5 |
| TIC 213072926 | candidate | 3.94192 | 2458462.2845 | 1.88 | 7.8 |
| TIC 66979777 | candidate | 11.90401 | 2460667.3597 | 1.93 | 10.1 |
| TIC 309155144 | candidate | 4.51361 | 2459354.8635 | 2.27 | 9.4 |
| TIC 459225316 | candidate | 42.18047 | 2460341.7408 | 3.00 | 9.5 |
| TIC 116935454 | candidate | 18.71703 | 2459918.7632 | 2.60 | 8.5 |
| TIC 71474279 | candidate | 48.04613 | 2460317.4281 | 4.16 | 9.0 |
| TIC 308267017 | candidate | 6.69864 | 2459147.0345 | 1.30 | 7.7 |
| TIC 146281764 | candidate | 22.99837 | 2459134.3144 | 2.92 | 10.9 |
| TIC 305824435 | candidate | 13.06310 | 2459644.2990 | 2.79 | 8.5 |
| TIC 321631495 | candidate | 0.26371 | 2460495.5731 | 3.92 | 9.7 |
| TIC 369607394 | candidate | 1.91558 | 2459847.1245 | 1.31 | 7.5 |
| TIC 399726097 | candidate | 0.96677 | 2460239.9611 | 1.34 | 10.1 |
| TIC 149928372 | candidate | 7.95403 | 2458891.9719 | 2.28 | 8.7 |
| TIC 404736815 | candidate | 5.37091 | 2460232.5477 | 2.52 | 7.1 |
| TIC 287198419 | candidate | 39.52800 | 2460326.0424 | 5.53 | 12.0 |
| TIC 389455162 | candidate | 0.36200 | 2458952.7012 | 1.18 | 9.8 |
| TIC 21745087 | candidate | 1.35605 | 2459007.0436 | 1.82 | 9.3 |
| TIC 410340599 | candidate | 3.91377 | 2460135.9454 | 1.46 | 8.8 |
| TIC 152021707 | candidate | 31.03367 | 2460758.5358 | 4.10 | 8.7 |
| TIC 38690849 | candidate | 9.87981 | 2460778.9500 | 2.23 | 9.7 |
| TIC 469907401 | candidate | 25.68160 | 2460162.7967 | 2.61 | 8.5 |
| TIC 437259912 | candidate | 11.53779 | 2460026.0671 | 1.16 | 9.0 |
| TIC 340801195 | candidate | 5.65333 | 2460529.4131 | 2.62 | 7.8 |
| TIC 417618048 | candidate | 45.44669 | 2459030.9217 | 1.80 | 8.1 |
| TIC 202420558 | candidate | 26.29800 | 2460351.3409 | 2.78 | 8.5 |
| TIC 117222221 | candidate | 1.48513 | 2460238.8428 | 1.96 | 7.3 |
| TIC 27195241 | candidate | 6.67775 | 2459673.2607 | 2.77 | 7.8 |
| TIC 323431851 | candidate | 40.21087 | 2460104.7715 | 3.84 | 9.0 |
| TIC 39941757 | candidate | 2.00042 | 2460441.4927 | 2.24 | 9.3 |
| TIC 159033763 | candidate | 1.02326 | 2461011.1670 | 1.51 | 7.8 |
| TIC 369270655 | candidate | 34.27539 | 2460122.0679 | 2.56 | 7.6 |
| TIC 18017485 | candidate | 6.10514 | 2459617.5910 | 3.19 | 7.7 |
| TIC 458486024 | candidate | 39.69292 | 2460398.0176 | 3.58 | 9.4 |
| TIC 32413783 | candidate | 3.37545 | 2460789.5992 | 3.04 | 7.3 |
| TIC 355815567 | candidate | 2.49661 | 2459604.2358 | 0.88 | 7.1 |
| TIC 377098011 | candidate | 10.50121 | 2460265.7402 | 3.19 | 9.3 |
| TIC 317300777 | candidate | 2.82109 | 2460116.5110 | 1.43 | 9.2 |
| TIC 61107276 | candidate | 2.43844 | 2460263.8372 | 2.83 | 7.1 |
| TIC 441032123 | candidate | 6.06605 | 2460810.3757 | 3.25 | 8.8 |
| TIC 387019577 | candidate | 48.56628 | 2460459.2484 | 2.37 | 7.9 |
| TIC 229152539 | candidate | 31.51625 | 2460967.8673 | 0.86 | 7.2 |
| TIC 279675130 | candidate | 45.15964 | 2458361.0876 | 1.58 | 8.0 |
| TIC 350329809 | candidate | 0.53485 | 2459559.6487 | 0.81 | 10.2 |
| TIC 243101950 | candidate | 2.43351 | 2460520.5871 | 3.22 | 9.7 |
| TIC 101653309 | candidate | 21.16752 | 2460141.1626 | 2.14 | 8.5 |
| TIC 149390648 | candidate | 2.83688 | 2459262.9027 | 1.25 | 12.0 |
| TIC 367587044 | candidate | 15.12817 | 2459601.3707 | 3.41 | 7.9 |
| TIC 437335854 | candidate | 2.91933 | 2459328.4375 | 2.46 | 8.2 |
| TIC 49258823 | candidate | 2.88818 | 2460050.6711 | 3.81 | 7.8 |
| TIC 231080232 | candidate | 4.76032 | 2460666.9670 | 1.47 | 10.4 |
| TIC 205592823 | candidate | 1.61043 | 2460812.6382 | 3.22 | 7.5 |
| TIC 257786821 | candidate | 1.77134 | 2460788.3637 | 3.47 | 7.5 |
| TIC 281595874 | candidate | 25.51798 | 2460205.7311 | 2.51 | 7.2 |
| TIC 404486804 | candidate | 1.29985 | 2459850.6403 | 2.75 | 7.2 |
| TIC 440578138 | candidate | 12.36358 | 2460297.2852 | 3.44 | 7.2 |
| TIC 91416792 | candidate | 1.78839 | 2460218.7123 | 1.91 | 7.8 |
| TIC 3813505 | candidate | 1.88669 | 2459647.2749 | 2.11 | 7.1 |
| TIC 55275831 | candidate | 1.10993 | 2459574.5887 | 2.79 | 7.5 |
| TIC 129574966 | candidate | 3.00543 | 2459876.4979 | 3.05 | 8.0 |
| TIC 295820542 | candidate | 1.22505 | 2460667.6226 | 2.75 | 7.4 |
| TIC 410338824 | candidate | 25.29763 | 2460109.6733 | 3.83 | 10.6 |
| TIC 51766940 | candidate | 8.70659 | 2459851.9413 | 2.30 | 7.2 |
| TIC 252977036 | candidate | 7.67574 | 2459945.0301 | 2.51 | 9.3 |
| TIC 417600723 | candidate | 38.97707 | 2459033.7942 | 1.73 | 7.2 |
| TIC 159333170 | candidate | 49.74482 | 2459396.5590 | 1.62 | 7.5 |
| TIC 198412174 | candidate | 1.39016 | 2459697.1456 | 1.46 | 9.6 |
| TIC 387807192 | candidate | 27.31281 | 2460420.0796 | 1.81 | 7.2 |
| TIC 142534601 | candidate | 0.75629 | 2459587.0562 | 1.61 | 9.4 |
| TIC 178939268 | candidate | 2.16199 | 2461000.1426 | 2.39 | 9.6 |
| TIC 393482973 | candidate | 1.79458 | 2460956.2840 | 1.16 | 7.8 |
| TIC 335115168 | candidate | 6.30129 | 2460478.2752 | 3.59 | 7.9 |
| TIC 118708441 | candidate | 6.27787 | 2459503.7577 | 2.14 | 7.1 |
| TIC 409430869 | candidate | 1.22826 | 2459690.5721 | 1.83 | 7.7 |
| TIC 15819212 | candidate | 3.38150 | 2460229.3585 | 3.53 | 8.0 |
| TIC 28998331 | candidate | 0.51184 | 2459505.6237 | 1.13 | 9.5 |
| TIC 443588722 | candidate | 1.42155 | 2460265.8057 | 2.21 | 7.8 |
| TIC 450335760 | candidate | 1.09533 | 2459646.9953 | 2.58 | 7.2 |
| TIC 283913390 | candidate | 2.48111 | 2460669.2558 | 1.91 | 9.6 |
| TIC 229689348 | candidate | 1.39613 | 2459669.3868 | 1.21 | 8.8 |
| TIC 352229527 | candidate | 29.90354 | 2460107.3028 | 2.91 | 9.5 |
| TIC 2018876 | candidate | 30.52220 | 2460004.0854 | 2.47 | 7.2 |
| TIC 65360435 | candidate | 3.51119 | 2460960.2870 | 2.90 | 9.1 |
| TIC 219170274 | candidate | 43.03543 | 2460162.0056 | 2.70 | 8.8 |
| TIC 34931322 | candidate | 3.87922 | 2460670.9092 | 3.33 | 7.5 |
| TIC 141872865 | candidate | 0.38405 | 2460352.3104 | 1.53 | 9.3 |
| TIC 142866033 | candidate | 4.49756 | 2460949.9633 | 1.54 | 7.2 |
| TIC 408110117 | candidate | 2.62154 | 2460934.2551 | 1.46 | 8.2 |
| TIC 178155658 | candidate | 5.36717 | 2459163.0087 | 1.41 | 8.6 |
| TIC 420110652 | candidate | 38.70710 | 2460458.3493 | 2.22 | 7.5 |
| TIC 321543579 | candidate | 1.44299 | 2460397.1162 | 1.88 | 7.7 |
| TIC 468836191 | candidate | 14.48332 | 2459925.2633 | 3.54 | 7.4 |
| TIC 1036339 | candidate | 6.74646 | 2460954.4967 | 3.91 | 8.5 |
| TIC 307520291 | candidate | 9.71793 | 2459958.7278 | 3.88 | 7.3 |
| TIC 268804792 | candidate | 13.03016 | 2459117.0537 | 2.55 | 8.1 |
| TIC 211251710 | candidate | 6.47929 | 2460150.6353 | 3.50 | 7.9 |
| TIC 164769384 | candidate | 10.04945 | 2460937.5057 | 1.83 | 7.8 |
| TIC 140462718 | candidate | 0.65260 | 2459984.8688 | 1.43 | 9.3 |
| TIC 70489620 | candidate | 13.03608 | 2459116.2058 | 2.66 | 10.3 |
| TIC 292710267 | candidate | 1.24459 | 2460671.3469 | 2.29 | 7.1 |
| TIC 33592921 | candidate | 13.05194 | 2459140.0454 | 2.14 | 11.5 |
| TIC 97328177 | candidate | 1.69831 | 2460227.1514 | 1.40 | 7.6 |
| TIC 96765036 | candidate | 2.26683 | 2460541.5777 | 2.26 | 7.1 |
| TIC 178271290 | candidate | 4.65302 | 2458457.0414 | 1.55 | 7.2 |
| TIC 175376688 | candidate | 5.93822 | 2460787.4841 | 3.99 | 7.7 |
| TIC 262843927 | candidate | 30.23439 | 2458326.2829 | 1.93 | 11.5 |
