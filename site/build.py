"""Build the survey website from the repository's tables.

usage: python3 site/build.py [--out _site]                 the GitHub Pages site
       python3 site/build.py --website /path/to/website    the same pages as standalone HTML for the personal site

Every number on the site comes from tess-kmdwarf-search-2026-11/candidates.csv, REJECTION.md and
comparison/eumemic_crossmatch.csv, computed here or in the browser. The folded light curves are taken from
the data embedded in tess-kmdwarf-search-2026-11/viewer.html and written as one small JSON file per signal,
fetched only when a row is opened. Standard library only.
"""
import argparse
import csv
import html
import json
import math
import re
import shutil
import statistics
import subprocess
import sys
from collections import Counter
from pathlib import Path

SITE = Path(__file__).resolve().parent
ROOT = SITE.parent
sys.path.insert(0, str(SITE))
import notemd  # noqa: E402

REL = ROOT / "tess-kmdwarf-search-2026-11"
XMATCH = ROOT / "comparison" / "eumemic_crossmatch.csv"
NOTE = SITE / "content" / "note.md"

CONFIG = {
    "site_name": "TESS K and M dwarf survey",
    "repo": "https://github.com/AClaybrook/tess-planet-candidates",
    "doi_concept": "10.5281/zenodo.24680207",
    "doi_v2": "10.5281/zenodo.24733521",
    "release": "version 2",
    "release_date": "1 December 2026",
    "eumemic": "https://github.com/eumemic/exoplanets",
}
PAGES = [  # file, nav label
    ("index", "Overview"),
    ("pipeline", "Pipeline &amp; vetting"),
    ("candidates", "Candidates"),
    ("transits", "Upcoming transits"),
    ("comparison", "Comparison"),
    ("paper", "Full note"),
]
FIGURES = ["fig1_period_radius.png", "fig2_tic26986661_folded.png", "fig_yield.png"]
CHECKS = ["radius", "snr", "fpp", "pixels", "sectors", "gaia", "flipped", "tls", "raw_sap"]
STRONG_CHECKS = CHECKS[:6]


# ---------------------------------------------------------------- tables

def read_csv(path):
    with open(path, newline="") as f:
        r = csv.reader(f)
        header = next(r)
        return header, [row for row in r]


def num(s):
    try:
        x = float(s)
    except (TypeError, ValueError):
        return None
    return x if math.isfinite(x) else None


def sig_key(tic, period):
    return f"{int(tic)}_{float(period):.4f}"


def sig_id(tic, period):
    return f"tic-{int(tic)}-{float(period):.4f}"


def fmt_int(n):
    return f"{int(n):,}"


def same_period(p, ref, harmonics=False):
    ks = (1, 0.5, 2) if harmonics else (1,)
    return any(abs(p / ref - k) < 0.01 * k for k in ks)


# ---------------------------------------------------------------- viewer data -> per-signal plot files

def load_viewer(path):
    text = path.read_text()
    i = text.index("const S=") + len("const S=")
    stars, _ = json.JSONDecoder().raw_decode(text, i)
    return stars


def r3(x):
    return round(float(x), 3)


def signal_payload(star, p, row, key):
    """A small JSON object with what the folded-light-curve and per-transit plots need."""
    bins = {}
    for e in p.get("transits", []):
        if not e.get("observed") or not e.get("h"):
            continue
        for hh, y in zip(e["h"], e["ppm"]):
            if y is None:
                continue
            bins.setdefault(round(hh * 6), []).append(y)
    fold_h, fold_y, fold_e = [], [], []
    for b in sorted(bins):
        v = bins[b]
        if len(v) < 2:
            continue
        med = statistics.median(v)
        err = 1.253 * statistics.stdev(v) / math.sqrt(len(v))
        fold_h.append(round(b / 6, 3))
        fold_y.append(round(med, 1))
        fold_e.append(round(err, 1))
    mh, my = p["model_h"], p["model_ppm"]
    keep = [j for j in range(len(mh)) if j in (0, len(mh) - 1) or my[j] != 0 or my[j - 1] != 0 or my[j + 1] != 0]
    tr = [e for e in p.get("transits", []) if e.get("observed") and e.get("depth_ppm") is not None and e.get("err_ppm") is not None]
    # the viewer's check notes sometimes cite project-internal file paths; keep the text, drop the paths
    clean = lambda d: re.sub(r"[;,]?\s*results/\S+", "", str(d)).strip()  # noqa: E731
    checks = {c["k"]: clean(c["d"]) for c in p.get("checks", []) if c.get("k") in CHECKS}
    return {
        "key": key,
        "tic": int(star["tic"]),
        "P": float(p["P"]),
        "depth": round(float(p["depth_ppm"]), 1),
        "dur_h": r3(p["t14_h"]),
        "win_h": r3(mh[-1]),
        "n_obs": int(p.get("n_obs", 0)),
        "n_pred": int(p.get("n_pred", 0)),
        "fold": {"h": fold_h, "y": fold_y, "e": fold_e},
        "model": {"h": [r3(mh[j]) for j in keep], "y": [round(float(my[j]), 1) for j in keep]},
        "transits": {"t": [r3(e["tc"]) for e in tr], "d": [round(float(e["depth_ppm"])) for e in tr],
                     "e": [round(float(e["err_ppm"])) for e in tr]},
        "why": clean(p.get("why", "")),
        "checks": checks,
        "star": {k: star.get(k) for k in ("ra_hms", "dec_dms", "constellation")},
    }


def build_signals(header, rows):
    viewer = REL / "viewer.html"
    out = {}
    if not viewer.exists():
        print("viewer.html not found: no light-curve plots", file=sys.stderr)
        return out
    stars = load_viewer(viewer)
    by_tic = {}
    for st in stars:
        by_tic.setdefault(int(st["tic"]), []).append(st)
    ix = {h: i for i, h in enumerate(header)}
    for row in rows:
        tic, per = int(row[ix["tic"]]), float(row[ix["period_d"]])
        for st in by_tic.get(tic, []):
            m = [p for p in st["planets"] if same_period(p["P"], per)]
            if m:
                key = sig_key(tic, per)
                out[key] = signal_payload(st, m[0], row, key)
                break
    return out


# ---------------------------------------------------------------- summary and generated HTML

def summarise(header, rows, xm_rows, signals):
    ix = {h: i for i, h in enumerate(header)}
    col = lambda r, k: r[ix[k]]  # noqa: E731
    strong = [r for r in rows if col(r, "tier") == "strong"]
    first = [r for r in rows if col(r, "first_report") == "True"]
    per = [float(col(r, "period_d")) for r in rows]
    rad = [num(col(r, "radius_earth")) for r in rows if num(col(r, "radius_earth")) is not None]
    dist = [num(col(r, "distance_pc")) for r in rows if num(col(r, "distance_pc")) is not None]
    stars = Counter(col(r, "tic") for r in rows)
    s = {
        "n_signals": len(rows),
        "n_stars": len(stars),
        "n_strong": len(strong),
        "n_strong_stars": len({col(r, "tic") for r in strong}),
        "n_candidate": sum(col(r, "tier") == "candidate" for r in rows),
        "n_first": len(first),
        "n_first_stars": len({col(r, "tic") for r in first}),
        "n_first_strong": sum(col(r, "tier") == "strong" for r in first),
        "n_recoveries": len(rows) - len(first),
        "n_recoveries_strong": len(strong) - sum(col(r, "tier") == "strong" for r in first),
        "n_multi_stars": sum(v > 1 for v in stars.values()),
        "n_toi_star_signals": sum(bool(col(r, "known_toi_on_star")) for r in rows),
        "n_with_plots": len(signals),
        "n_fpp_imaging": sum(col(r, "fpp_with_imaging") == "True" for r in rows),
        "period_min": min(per), "period_max": max(per),
        "radius_min": min(rad), "radius_max": max(rad),
        "dist_min": min(dist), "dist_max": max(dist),
        "release": CONFIG["release"], "release_date": CONFIG["release_date"],
    }
    s["n_without_plots"] = s["n_signals"] - s["n_with_plots"]
    listed = [x for x in xm_rows if x["listed"] == "True"]
    s["n_eumemic_listed"] = len(listed)
    s["n_eumemic_not_listed"] = len(xm_rows) - len(listed)
    return s


def esc(x):
    return html.escape(str(x), quote=True)


def period_range_table(header, rows):
    ix = {h: i for i, h in enumerate(header)}
    bands = [("below 0.5 days", 0, 0.5), ("0.5–1 day", 0.5, 1), ("1–18 days", 1, 18), ("18 days and longer", 18, 1e9)]
    out = ['<div class="table-wrap" tabindex="0" role="region" aria-label="Signals by period range">',
           '<table class="data-table"><caption>Signals by period range, computed from <code>candidates.csv</code></caption>',
           '<thead><tr><th scope="col">Period range</th><th scope="col" class="num">Signals</th><th scope="col" class="num">Strong</th>'
           '<th scope="col" class="num">First reports</th><th scope="col" class="num">Strong first reports</th></tr></thead><tbody>']
    tot = [0, 0, 0, 0]
    for label, lo, hi in bands:
        sel = [r for r in rows if lo <= float(r[ix["period_d"]]) < hi]
        c = [len(sel), sum(r[ix["tier"]] == "strong" for r in sel), sum(r[ix["first_report"]] == "True" for r in sel),
             sum(r[ix["tier"]] == "strong" and r[ix["first_report"]] == "True" for r in sel)]
        tot = [a + b for a, b in zip(tot, c)]
        out.append(f'<tr><th scope="row">{label}</th>' + "".join(f'<td class="num">{v}</td>' for v in c) + "</tr>")
    out.append('<tr class="total"><th scope="row">All</th>' + "".join(f'<td class="num">{v}</td>' for v in tot) + "</tr>")
    out.append("</tbody></table></div>")
    return "\n".join(out)


CHECK_LABEL = {
    "radius": ("Radius", "radius at most 4 Earth radii"),
    "snr": ("S/N", "signal-to-noise ratio at least 9.5"),
    "fpp": ("FPP", "TRICERATOPS false-positive probability at most 0.1"),
    "pixels": ("Pixels", "pixel fit puts the dip on the target (target pixel S/N at least 6, no better-fitting neighbour, no unresolved contaminant)"),
    "sectors": ("Sectors", "per-sector depths agree (chi-square p at least 0.05)"),
    "gaia": ("Gaia", "no sign of a binary host in Gaia DR3 (RUWE at most 1.4, no orbit solution)"),
    "flipped": ("Flipped", "the star's inverted light curve shows no comparable signal (round two)"),
    "tls": ("TLS", "an independent Transit Least Squares search finds the same period (round two)"),
    "raw_sap": ("Raw SAP", "the dip is present in raw (SAP) as well as corrected (PDCSAP) flux; reported, does not set the tier"),
}


def criteria_table(header, rows):
    ix = {h: i for i, h in enumerate(header)}
    out = ['<div class="table-wrap" tabindex="0" role="region" aria-label="Check results">',
           '<table class="data-table"><caption>Check results for every released signal, counted from the <code>check_*</code> columns of <code>candidates.csv</code></caption>',
           '<thead><tr><th scope="col">Check</th><th scope="col">Requirement</th><th scope="col">Sets tier</th>'
           '<th scope="col" class="num">Pass</th><th scope="col" class="num">Fail</th><th scope="col" class="num">Caution</th><th scope="col" class="num">No data</th></tr></thead><tbody>']
    for k in CHECKS:
        c = Counter(r[ix["check_" + k]] for r in rows)
        label, req = CHECK_LABEL[k]
        out.append(f'<tr><th scope="row">{label}</th><td>{req}</td><td>{"yes" if k in STRONG_CHECKS else "no"}</td>'
                   + "".join(f'<td class="num">{c.get(s, 0)}</td>' for s in ("pass", "fail", "caution", "no data")) + "</tr>")
    out.append("</tbody></table></div>")
    return "\n".join(out)


def missed_counts(header, rows):
    """How many of the six strong criteria each candidate misses (a criterion with no data counts as missed)."""
    ix = {h: i for i, h in enumerate(header)}
    c = Counter()
    for r in rows:
        if r[ix["tier"]] != "candidate":
            continue
        c[sum(r[ix["check_" + k]] != "pass" for k in STRONG_CHECKS)] += 1
    return c


def parse_funnel():
    """Sum the 'X of Y' cells of each stage row of REJECTION.md's funnel table over the waves it covers."""
    text = (REL / "REJECTION.md").read_text()
    sec = text.split("## Funnel", 1)[1].split("\n## ", 1)[0]
    lines = [l for l in sec.splitlines() if l.startswith("|")]
    waves = [c.strip() for c in lines[0].strip("|").split("|")][1:]
    stages = {}
    for l in lines[2:]:
        cells = [c.strip() for c in l.strip("|").split("|")]
        name = re.sub(r"\*", "", cells[0])
        pairs = [re.match(r"([\d,]+) of ([\d,]+)", c) for c in cells[1:]]
        if all(pairs):
            x = sum(int(p.group(1).replace(",", "")) for p in pairs)
            y = sum(int(p.group(2).replace(",", "")) for p in pairs)
            stages[name] = (x, y)
        elif name.startswith("pass every check"):
            stages["pass"] = sum(int(re.sub(r"\D", "", c) or 0) for c in cells[1:])
    first = re.match(r"\d+", waves[0].replace("-", " ").split()[0])
    last = re.match(r"\d+", waves[-1])
    stages["waves"] = f"{first.group(0) if first else '1'}–{last.group(0) if last else ''}"
    return stages


def funnel_note(stages, key):
    for name, v in stages.items():
        if name.startswith(key) and isinstance(v, tuple):
            x, y = v
            return f'<p class="stage-count"><span class="num">{fmt_int(x)}</span> of {fmt_int(y)} signals removed here (waves {stages["waves"]}, <a href="#rejection">REJECTION.md</a>)</p>'
    raise KeyError(key)


def comparison_blocks(header, rows, xm_rows):
    ix = {h: i for i, h in enumerate(header)}
    joined = []
    for r in rows:
        tic, per = int(r[ix["tic"]]), float(r[ix["period_d"]])
        m = [x for x in xm_rows if int(x["tic"]) == tic and same_period(float(x["period"]), per)]
        joined.append((r, m[0] if m else None))
    unmatched = sum(x is None for _, x in joined)
    out = {}
    # overlap by our tier
    t = ['<div class="table-wrap" tabindex="0" role="region" aria-label="Overlap by tier">',
         '<table class="data-table"><caption>Our signals listed in eumemic/exoplanets, by our tier</caption><thead><tr>'
         '<th scope="col">Our tier</th><th scope="col" class="num">Our signals</th><th scope="col" class="num">Listed by eumemic</th>'
         '<th scope="col" class="num">with an eumemic tier</th><th scope="col" class="num">in signal-level tables only</th>'
         '<th scope="col" class="num">Not listed</th></tr></thead><tbody>']
    tot = [0] * 5
    for tier in ("strong", "candidate"):
        sel = [(r, x) for r, x in joined if r[ix["tier"]] == tier]
        lst = [x for _, x in sel if x and x["listed"] == "True"]
        c = [len(sel), len(lst), sum(bool(x["eumemic_tier"]) for x in lst), sum(not x["eumemic_tier"] for x in lst), len(sel) - len(lst)]
        tot = [a + b for a, b in zip(tot, c)]
        t.append(f'<tr><th scope="row">{tier}</th>' + "".join(f'<td class="num">{v}</td>' for v in c) + "</tr>")
    t.append('<tr class="total"><th scope="row">All</th>' + "".join(f'<td class="num">{v}</td>' for v in tot) + "</tr></tbody></table></div>")
    out["cmp_overlap_table"] = "\n".join(t)
    listed = [(r, x) for r, x in joined if x and x["listed"] == "True"]
    notl = [(r, x) for r, x in joined if not (x and x["listed"] == "True")]
    out["cmp_n_listed"] = len(listed)
    out["cmp_n_not_listed"] = len(notl)
    out["cmp_n_not_listed_first"] = sum(r[ix["first_report"]] == "True" for r, _ in notl)
    out["cmp_n_not_listed_elsewhere"] = sum(r[ix["first_report"]] != "True" for r, _ in notl)
    out["cmp_n_listed_strong"] = sum(r[ix["tier"]] == "strong" for r, _ in listed)
    # their tiers among shared signals
    tc = Counter(x["eumemic_tier"] or "" for _, x in listed)
    order = sorted(tc, key=lambda k: (k == "", k))
    t = ['<div class="table-wrap" tabindex="0" role="region" aria-label="Eumemic tiers of shared signals">',
         '<table class="data-table compact"><caption>Eumemic tier of the shared signals</caption><thead><tr><th scope="col">Eumemic tier</th>'
         '<th scope="col" class="num">Shared signals</th><th scope="col" class="num">our strong</th><th scope="col" class="num">our candidate</th></tr></thead><tbody>']
    for k in order:
        sel = [r for r, x in listed if (x["eumemic_tier"] or "") == k]
        t.append(f'<tr><th scope="row">{esc(k) if k else "none (signal-level tables only)"}</th><td class="num">{len(sel)}</td>'
                 f'<td class="num">{sum(r[ix["tier"]] == "strong" for r in sel)}</td><td class="num">{sum(r[ix["tier"]] == "candidate" for r in sel)}</td></tr>')
    t.append("</tbody></table></div>")
    out["cmp_their_tiers_table"] = "\n".join(t)
    # shared signal list
    t = ['<div class="table-wrap" tabindex="0" role="region" aria-label="Shared signals">',
         '<table class="data-table" id="shared-table"><caption>Signals in both lists, in the order of <code>candidates.csv</code></caption><thead><tr>'
         '<th scope="col">Star</th><th scope="col" class="num">Our period (d)</th><th scope="col" class="num">Eumemic period (d)</th>'
         '<th scope="col">Our tier</th><th scope="col">Eumemic tier</th><th scope="col">Where it appears in their repository</th></tr></thead><tbody>']
    for r, x in listed:
        tic, per = r[ix["tic"]], float(r[ix["period_d"]])
        files = [f.strip().rsplit("/", 1)[-1] for f in x["eumemic_tables"].split(";") if f.strip()]
        where = ("counted-candidate table" + ("; " if files else "")) if x["eumemic_tier"] else ""
        where += ", ".join(files)
        t.append(f'<tr><th scope="row"><a href="candidates.html#{sig_id(tic, per)}">TIC {tic}</a></th><td class="num">{per:.5f}</td>'
                 f'<td class="num">{esc(x["eumemic_period"]) if x["eumemic_period"] else "–"}</td>'
                 f'<td><span class="tier tier-{r[ix["tier"]]}">{r[ix["tier"]]}</span></td><td>{esc(x["eumemic_tier"]) or "–"}</td>'
                 f'<td class="small">{esc(where) or "–"}</td></tr>')
    t.append("</tbody></table></div>")
    out["cmp_shared_table"] = "\n".join(t)
    # same star, other period
    other = [(r, x) for r, x in joined if x and x["eumemic_other_periods"]]
    out["cmp_n_other_periods"] = len(other)
    out["cmp_other_list"] = "<ul>" + "".join(
        f'<li><a href="candidates.html#{sig_id(r[ix["tic"]], r[ix["period_d"]])}">TIC {r[ix["tic"]]}</a> at {float(r[ix["period_d"]]):.4f} d '
        f'({r[ix["tier"]]}{", listed at this period" if x["listed"] == "True" else ", not listed at this period"}); eumemic also lists {esc(x["eumemic_other_periods"])}</li>'
        for r, x in other) + "</ul>"
    out["cmp_n_tier_changed"] = sum(1 for r, x in joined if x and {"other": "candidate"}.get(x["our_tier"], x["our_tier"]) != r[ix["tier"]])
    out["cmp_unmatched"] = unmatched
    n = out["cmp_n_tier_changed"]
    out["cmp_tier_note"] = (f" (the cross-match file's own <code>our_tier</code> column was written before the final tier revision and"
                            f" differs for {n} signal{'s' if n != 1 else ''}; it calls the candidate tier <code>other</code>)") if n else ""
    return out


def rejection_html():
    secs = notemd.render((REL / "REJECTION.md").read_text(), number=False, id_prefix="rej-")
    body = []
    for s in secs:
        if s["level"] >= 1:
            body.append(notemd.heading(s, base_level=3))
        body.append(s["html"])
    return "\n".join(body)


def pipeline_html(stages):
    return {
        "stage_search": funnel_note(stages, "detection thresholds"),
        "stage_merge": funnel_note(stages, "already-known planets"),
        "stage_autotests": funnel_note(stages, "automated tests"),
        "stage_select": funnel_note(stages, "selected for deep vetting"),
        "stage_deep": funnel_note(stages, "deep vetting"),
        "stage_round2": funnel_note(stages, "round two"),
        "stage_pass": fmt_int(stages["pass"]),
        "stage_waves": stages["waves"],
    }


# ---------------------------------------------------------------- page assembly

def read_page(name):
    text = (SITE / "pages" / f"{name}.html").read_text()
    m = re.match(r"<!--meta\n(.*?)\n-->\n", text, re.S)
    meta = dict(l.split(":", 1) for l in m.group(1).splitlines())
    meta = {k.strip(): v.strip() for k, v in meta.items()}
    return meta, text[m.end():]


def fill(text, ctx, where):
    def sub(m):
        k = m.group(1)
        if k not in ctx:
            raise KeyError(f"{where}: unknown token {{{{{k}}}}}")
        return str(ctx[k])
    return re.sub(r"\{\{\s*([a-z0-9_]+)\s*\}\}", sub, text)


def nav_html(current, website):
    items = []
    for name, label in PAGES:
        cur = ' aria-current="page"' if name == current else ""
        cls = ' class="home"' if website and name == "index" else ""
        items.append(f'<a href="{name}.html"{cls}{cur}>{label}</a>')
    return items


def json_for_script(obj):
    return json.dumps(obj, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")


def git_rev():
    try:
        return subprocess.run(["git", "-C", str(ROOT), "rev-parse", "--short", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
    except Exception:
        return "unknown"


def build(out, website=None):
    header, rows = read_csv(REL / "candidates.csv")
    xm_header, xm = read_csv(XMATCH)
    xm_rows = [dict(zip(xm_header, r)) for r in xm]
    signals = build_signals(header, rows)
    s = summarise(header, rows, xm_rows, signals)
    stages = parse_funnel()
    ix = {h: i for i, h in enumerate(header)}

    # explorer table: the CSV columns as written, plus the signal id, plot availability and the eumemic listing
    ids, plots, eu = [], [], []
    for r in rows:
        tic, per = int(r[ix["tic"]]), float(r[ix["period_d"]])
        ids.append(sig_id(tic, per))
        plots.append(sig_key(tic, per) in signals)
        m = [x for x in xm_rows if int(x["tic"]) == tic and same_period(float(x["period"]), per)]
        eu.append(None if not m else {"listed": m[0]["listed"] == "True", "tier": m[0]["eumemic_tier"],
                                      "other": m[0]["eumemic_other_periods"]})
    cand = {"columns": header, "rows": rows, "id": ids, "plot": plots, "eumemic": eu, "summary": s}

    note = notemd.render(NOTE.read_text(), img_prefix="figures/")
    methods = notemd.select(note, {"Data and target selection", "Methods", "Pipeline validation"})
    missed = missed_counts(header, rows)
    ctx = {k: (fmt_int(v) if isinstance(v, int) else v) for k, v in s.items()}
    ctx.update({k: (f"{v:.2f}" if isinstance(v, float) else v) for k, v in s.items() if isinstance(v, float)})
    ctx.update(CONFIG)
    ctx.update(pipeline_html(stages))
    ctx.update({k: (fmt_int(v) if isinstance(v, int) else v) for k, v in comparison_blocks(header, rows, xm_rows).items()})
    ctx.update({
        "period_table": period_range_table(header, rows),
        "criteria_table": criteria_table(header, rows),
        "missed_list": ", ".join(f"{missed[k]} miss {k}" for k in sorted(missed)),
        "n_robust_stability": sum("stability" in r[ix["checks_failed"]] for r in rows),
        "n_robust_predict": sum("predict" in r[ix["checks_failed"]] for r in rows),
        "n_rawsap_caution": sum(r[ix["raw_sap_check"]] == "caution" for r in rows),
        "n_rawsap_fail": sum(r[ix["raw_sap_check"]] == "fail" for r in rows),
        "methods_html": notemd.to_html(methods, base_level=3),
        "methods_toc": notemd.toc(methods, max_level=2),
        "rejection_html": rejection_html(),
        "paper_html": notemd.to_html(note, base_level=2),
        "paper_toc": notemd.toc(note, max_level=1),
        "build_rev": git_rev(),
        "pdf_href": "files/candidates_note.pdf" if not website else f"https://doi.org/{CONFIG['doi_v2']}",
        "pdf_label": "PDF note" if not website else "PDF note (Zenodo)",
        "toi_href": "TOI-1467-candidate-2/index.html" if not website else CONFIG["repo"] + "/tree/main/TOI-1467-candidate-2",
        "csv_href": "data/candidates.csv" if not website else CONFIG["repo"] + "/blob/main/tess-kmdwarf-search-2026-11/candidates.csv",
        "xmatch_href": "data/eumemic_crossmatch.csv" if not website else CONFIG["repo"] + "/blob/main/comparison/eumemic_crossmatch.csv",
    })

    if website:
        std = Path(website) / "src" / "standalone" / "exoplanet-discovery"
        pub = Path(website) / "public" / "exoplanet-discovery"
        for d in (std, pub):
            if d.exists():
                shutil.rmtree(d)
            d.mkdir(parents=True)
        page_dir, data_dir = std, pub / "data"
        fig_dir = pub / "figures"
    else:
        out = Path(out)
        if out.exists():
            shutil.rmtree(out)
        out.mkdir(parents=True)
        page_dir, data_dir, fig_dir = out, out / "data", out / "figures"
    (data_dir / "signals").mkdir(parents=True)
    fig_dir.mkdir(parents=True, exist_ok=True)
    for f in FIGURES:
        shutil.copy2(REL / f, fig_dir / f)
    for key, payload in signals.items():
        (data_dir / "signals" / f"{key}.json").write_text(json.dumps(payload, separators=(",", ":")))

    css = (SITE / "assets" / "style.css").read_text()
    shell = (SITE / "partials" / ("website.html" if website else "site.html")).read_text()
    for name, _ in PAGES:
        meta, body = read_page(name)
        body = fill(body, ctx, name)
        scripts = meta.get("scripts", "").split()
        data_names = meta.get("data", "").split()
        pctx = dict(ctx, title=meta["title"], description=meta["description"], body=body,
                    nav="\n".join(nav_html(name, bool(website))), page=name)
        if website:
            pctx["style"] = css + "\n" + (SITE / "assets" / "website.css").read_text()
            inline = []
            for dn in data_names:
                obj = {"candidates": cand, "summary": s}[dn]
                inline.append(f'<script type="application/json" id="data-{dn}">{json_for_script(obj)}</script>')
            js = "\n".join((SITE / "assets" / f).read_text() for f in scripts)
            inline.append(f"<script>\n{js}\n</script>")
            pctx["scripts"] = "\n".join(inline)
        else:
            pctx["scripts"] = "\n".join(f'<script src="assets/{f}" defer></script>' for f in scripts)
        page = fill(shell, pctx, f"shell for {name}")
        (page_dir / f"{name}.html").write_text(page)

    if website:
        (page_dir / "README.md").write_text(
            "# TESS K and M dwarf survey pages\n\n"
            f"Generated by `site/build.sh --website` in {CONFIG['repo']} (commit {ctx['build_rev']}); do not edit by hand.\n"
            "Rebuild from that repository so the numbers stay in step with its `candidates.csv`.\n\n"
            "- Pages: " + ", ".join(f"`{n}.html`" for n, _ in PAGES) + ". They link to each other by relative filename.\n"
            "- The candidate table and summary are inlined in the pages. The per-signal plot files and the figures are in\n"
            "  `public/exoplanet-discovery/` (served at `/exoplanet-discovery/data/` and `/exoplanet-discovery/figures/`), fetched\n"
            "  by relative URL so they work under any base path.\n"
            "- Published only while `src/content/projects/exoplanet-discovery.md` is not a draft.\n")
    else:
        shutil.copytree(SITE / "assets", out / "assets", ignore=shutil.ignore_patterns("website.css"))
        shutil.copy2(REL / "candidates.csv", data_dir / "candidates.csv")
        shutil.copy2(XMATCH, data_dir / "eumemic_crossmatch.csv")
        (data_dir / "candidates.json").write_text(json.dumps(cand, separators=(",", ":")))
        (data_dir / "summary.json").write_text(json.dumps(s, indent=1))
        (out / "files").mkdir()
        shutil.copy2(REL / "candidates_note.pdf", out / "files" / "candidates_note.pdf")
        shutil.copytree(ROOT / "TOI-1467-candidate-2", out / "TOI-1467-candidate-2")
        # the old single-file viewer URLs lead to the explorer
        redirect = (SITE / "partials" / "redirect.html").read_text()
        for d in ("tess-kmdwarf-search-2026-11", "tess-kmdwarf-search-v2"):
            (out / d).mkdir()
            (out / d / "viewer.html").write_text(redirect)
        (out / ".nojekyll").write_text("")
    total = sum(f.stat().st_size for f in (page_dir if not website else Path(website) / "public" / "exoplanet-discovery").rglob("*") if f.is_file())
    print(f"built {'website pages in ' + str(page_dir) if website else out}: {s['n_signals']} signals, "
          f"{len(signals)} plot files, {total / 1e6:.1f} MB", file=sys.stderr)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", default=str(ROOT / "_site"))
    ap.add_argument("--website", help="path to a checkout of the personal website; writes its standalone pages instead")
    a = ap.parse_args()
    build(a.out, a.website)


if __name__ == "__main__":
    main()
