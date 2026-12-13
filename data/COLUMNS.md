# Column Schema (`candidates.csv`, `watchlist.csv`, `redteam_audit.csv`)

All candidates in `candidates.csv` (313 rows, S/N >= 8.5) and `watchlist.csv` (473 rows, 7.1 <= S/N < 8.5) are unconfirmed planet candidates pending ground-based follow-up.

## Core Identifiers & Grading
- `tic`: TESS Input Catalog (TIC v8) integer identifier.
- `source_id`: Exact 64-bit Gaia DR3 source identifier stored as a digit string.
- `tier`: Candidate tier (`strong` = Tier 1 Strong; `candidate` = Tier 2 Candidate; `watchlist` in `watchlist.csv`).
- `traffic_light`: Overall seven-check traffic-light grade (`green`, `yellow`, or `red`).
- `check_code`: Seven-character per-check code in order (`S/N`, `Pix`, `FPP`, `Gaia`, `SAP`, `Hold`, `Size`), using `G` (pass), `Y` (inconclusive), `R` (counter-evidence), or `-` (no data).
- `red_checks`: Semicolon-separated list of any checks graded `R`.
- `target_group`: Primary survey target group in which the signal was assigned (Appendix Table A1).
- `catalog_flags`: Semicolon-separated data-quality or audit advisory flags (e.g., `pixels_unmeasured`, `gaia_missing`, `redteam_review_fail`, `redteam_caution`).

## Ephemeris, Transit Fit, and Host-Star Properties
- `period`, `period_err`: Orbital period and uncertainty (days).
- `t0`, `t0_err`: Mid-transit reference epoch and uncertainty (BTJD = BJD_TDB - 2,457,000).
- `rp_earth`, `rp_err_earth`: Fitted planet radius and uncertainty (Earth radii).
- `depth_ppm`, `depth_err_ppm`: Fitted transit depth and uncertainty (parts per million).
- `t14_hours`: Total transit duration from first to fourth contact (hours).
- `snr`, `sde`, `n_transits`: Transit signal-to-noise ratio, local Signal Detection Efficiency, and number of observed transits.
- `tmag`, `teff`, `rstar`, `mstar`, `dist_pc`: TIC v8 TESS magnitude, effective temperature (K), stellar radius (Solar radii), stellar mass (Solar masses), and distance (pc).
- `ra`, `dec`: Right ascension and declination (J2000 degrees).
- `insolation_earth`, `teq_k`: Bolometric stellar insolation (Earth units) and equilibrium temperature (K, assuming Bond albedo 0.3 and full heat redistribution).

## Vetting, Astrometry, Raw Flux, and Follow-Up
- `fpp`, `nfpp`: `TRICERATOPS` automated false-positive probability and nearby false-positive probability.
- `pix_target_snr`: Proper-motion-updated `TESScut` on-target pixel localization significance (sigma).
- `ruwe`: Gaia DR3 Renormalized Unit Weight Error (single-star threshold `< 1.4`).
- `sap_calm_sigma`, `sap_all_sigma`: Un-detrended raw SAP transit significance during calm sky background and across all transits (sigma).
- `ground_snr_0p4m`, `ground_snr_1p0m`, `ground_snr_2p0m`, `min_aperture_m`: Predicted single-transit ground-based S/N for 0.4 m, 1.0 m, and 2.0 m telescopes, and smallest aperture reaching S/N >= 5.
- `rv_k_ms`: Predicted circular radial-velocity semi-amplitude (m/s; Chen & Kipping 2017 scaling).
- `known_toi_host`, `toi_siblings`, `known_ctoi_host`, `ctoi_siblings`, `listed_exofop`: ExoFOP host and period cross-match flags.
- `redteam_audited`, `rt_verdict`, `rt_flags`: Six-channel independent archival audit verdict (`CLEAN`, `CAUTION`, `REVIEW_FAIL`) and flag codes (complete 60/60 Tier 1 table in `redteam_audit.csv`).
