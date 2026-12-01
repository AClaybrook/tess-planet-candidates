# Where signals are rejected

Written by `scripts/rejection_stats.py` from each wave's search, deep-vetting and round-two tables. A signal can fail several tests at once, so per-test counts add up to more than the signals removed; "only this test" counts the signals that this test alone removed.

## Funnel, all waves

| Stage | 1-2 (< 60 pc) | 3 (60-100 pc) | 4 (60-100 pc) | 5 (18-50 d) | 6 (100-150 pc) | 7 (18-50 d, >= 6 sectors) | 8 (150-200 pc) |
|---|---|---|---|---|---|---|---|
| detection thresholds (SDE >= 7, S/N >= 7.1, >= 3 transits) | 9,360 of 12,112 (77.3%) | 19,204 of 23,581 (81.4%) | 18,186 of 23,288 (78.1%) | 2,659 of 3,408 (78%) | 51,631 of 62,166 (83.1%) | 18,004 of 21,539 (83.6%) | 57,371 of 69,072 (83.1%) |
| already-known planets and TOIs | 84 of 2,752 (3.1%) | 100 of 4,377 (2.3%) | 83 of 5,102 (1.6%) | 5 of 749 (0.7%) | 117 of 10,535 (1.1%) | 8 of 3,535 (0.2%) | 70 of 11,701 (0.6%) |
| automated tests | 2,486 of 2,668 (93.2%) | 4,036 of 4,277 (94.4%) | 4,775 of 5,019 (95.1%) | 605 of 744 (81.3%) | 9,512 of 10,418 (91.3%) | 2,554 of 3,527 (72.4%) | 10,342 of 11,631 (88.9%) |
| selected for deep vetting (period cut for sub-day signals) | 141 of 182 (77.5%) | 140 of 241 (58.1%) | 148 of 244 (60.7%) | 1 of 139 (0.7%) | 590 of 906 (65.1%) | 0 of 973 (0%) | 883 of 1,289 (68.5%) |
| deep vetting | 13 of 41 (31.7%) | 19 of 101 (18.8%) | 14 of 96 (14.6%) | 8 of 138 (5.8%) | 66 of 316 (20.9%) | 120 of 973 (12.3%) | 93 of 406 (22.9%) |
| round two | 11 of 17 (64.7%) | 41 of 72 (56.9%) | 36 of 69 (52.2%) | 103 of 129 (79.8%) | 206 of 250 (82.4%) | 703 of 853 (82.4%) | 291 of 326 (89.3%) |
| **pass every check** | **6** | **31** | **33** | **26** | **44** | **150** | **35** |
| final tiers: strong / candidate / watchlist / doubtful (see note) | 4 / 11 / 7 / 3 | 9 / 20 / 11 / 0 | 6 / 22 / 1 / 5 | 1 / 14 / 0 / 0 | 9 / 32 / 0 / 6 | 2 / 147 / 0 / 1 | 5 / 23 / 0 / 7 |

Final tiers are counted by each signal's wave in `results/yield/our_candidates.csv`, so they also include signals that earlier runs of the same wave or re-checks of rejected signals passed; for waves 1-2 that is most of them, because the final re-run there was compared against earlier runs.

## Automated tests: which test rejects, all waves combined

| Test | Signals failing it | Share of all failures | Removed by this test alone |
|---|---|---|---|
| depth inconsistent between segments | 22,190 | 22% | 1,915 |
| sinusoidal stellar variability | 19,368 | 19% | 514 |
| transit shape inconsistent with the star's density | 17,336 | 17% | 1,252 |
| transit shape far from the star's density | 11,737 | 12% | 121 |
| secondary eclipse | 9,888 | 10% | 892 |
| grazing geometry | 7,303 | 7% | 520 |
| odd and even transits differ in depth | 4,687 | 5% | 192 |
| centroid shift in transit | 2,359 | 2% | 317 |
| dominated by a single event | 2,261 | 2% | 197 |
| transits fall next to data gaps | 1,362 | 1% | 453 |
| too large to be a planet | 1,101 | 1% | 22 |

## Deep vetting: which test rejects, all waves combined

| Test | Signals failing it | Share of all failures | Removed by this test alone |
|---|---|---|---|
| secondary eclipse | 84 | 17% | 45 |
| depth inconsistent between segments | 83 | 16% | 29 |
| grazing geometry | 81 | 16% | 44 |
| transit shape far from the star's density | 79 | 16% | 41 |
| transit shape inconsistent with the star's density | 64 | 13% | 29 |
| sinusoidal stellar variability | 55 | 11% | 5 |
| dominated by a single event | 29 | 6% | 15 |
| odd and even transits differ in depth | 26 | 5% | 10 |
| centroid shift in transit | 4 | 1% | 0 |
| too large to be a planet | 3 | 1% | 0 |
| transits fall next to data gaps | 1 | 0% | 1 |

## Round two: which test rejects, all waves combined

| Test | Signals failing it | Share of all failures | Removed by this test alone |
|---|---|---|---|
| round two: TLS finds a different period | 805 | 36% | 246 |
| round two: flipped light curve gives as strong a signal | 658 | 29% | 205 |
| round two: per-sector depths disagree | 622 | 28% | 154 |
| round two: false-positive probability > 0.5 | 90 | 4% | 52 |
| round two: a neighbouring star fits the pixels better | 80 | 4% | 46 |

## Why candidates are not strong (275 candidates, all waves)

| Strong-tier criterion missed | Candidates missing it |
|---|---|
| S/N at least 9.5 | 231 |
| pixel signal on the target (S/N at least 6, best fit) | 225 |
| false-positive probability at most 0.1 | 108 |
| per-sector depths agree (p at least 0.05) | 50 |
| no sign of a binary host in Gaia | 45 |
