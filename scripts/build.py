"""Build the QUBT revision from frozen public data. Python 3.9+, no network."""
import argparse
import csv
import hashlib
import io
import json
from collections import defaultdict
from datetime import date
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEC = "https://www.sec.gov/Archives/edgar/data/1758009/"


def read_csv(name):
    with (ROOT / name).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def reconcile(old, sales, ledger):
    """Join on filing date + earliest sale date + sold shares. Verify names separately."""
    groups = defaultdict(list)
    for sale in sales:
        groups[sale["accession"]].append(sale)
    forms = defaultdict(list)
    for row in ledger:
        forms[row["accession"]].append(row)
    used = set()
    result = []
    for index, t in enumerate(old, 1):
        total = -int(t["shares"])
        hits = [a for a, rows in groups.items()
                if {r["filingDate"] for r in rows} == {t["filing_date"]}
                and min(r["date"] for r in rows) == t["trade_date"]
                and sum(r["shares"] for r in rows) == total]
        require(len(hits) == 1 and hits[0] not in used, f"Ambiguous or missing legacy row {index}")
        accession = hits[0]
        used.add(accession)
        rows = forms[accession]
        require(all(r["reporting_person"] == t["insider_name"] for r in rows), accession + " person")
        require([int(r["row"]) for r in rows] == list(range(1, len(rows)+1)), accession + " row order")
        found = []
        items = []
        for r in rows:
            require(r["date"] <= t["filing_date"] and date.fromisoformat(r["date"]), accession + " date")
            require((r["code"], r["side"]) in [("S", "D"), ("M", "A"), ("A", "A")], accession + " code")
            require(r["basis"] in ("D", "I") and int(r["shares"]) > 0 and int(r["balance"]) >= 0, accession + " amount")
            if r["code"] == "S":
                found.append((r["date"], int(r["row"])-1, int(r["shares"])))
            items.append(dict(date=r["date"], code=r["code"], basis=r["basis"], balance=int(r["balance"]),
                              delta=int(r["shares"]) * (-1 if r["side"] == "D" else 1)))
        expected = [(r["date"], r["transactionIndex"], r["shares"]) for r in groups[accession]]
        require(sorted(found) == sorted(expected), accession + " sale rows")
        url = SEC + accession.replace("-", "") + "/xslF345X05/ownership.xml"
        result.append(dict(legacy_row=index, name=t["insider_name"], sale_date=t["trade_date"],
                           filed=t["filing_date"], accession=accession, sold=total, sale_rows=len(found),
                           net=sum(r["delta"] for r in items), url=url, items=items))
    require(used == set(groups) == set(forms), "Orphan filing")
    return result


def research():
    snapshot = (ROOT / "data/case-003.json").read_bytes()
    require(hashlib.sha256(snapshot).hexdigest() == "659af897b5374c092af27a1d165476acfdcf3d63db010c946e255448861dc265",
            "Uncle Watch snapshot changed")
    case = json.loads(snapshot)
    forms = reconcile(read_csv("QUBT transactions.csv"), case["sales"], read_csv("data/table-i.csv"))
    old_events = {r["headline"]: r["event_date"] for r in read_csv("QUBT events.csv")}
    deals = read_csv("data/deals.csv")
    filings = {f["accessionNumber"].replace("-", ""): f["filingDate"] for f in case["filings"]}
    for d in deals:
        for col in ["old_announcement", "old_close"]:
            d[col] = old_events[d[col]] if d[col] else None
        require(d["close"] <= d["completion_release"] <= d["completion_8k"], "Deal dates")
        require(bool(d["agreement_announced"]) == bool(d["agreement_release"]), "Agreement release")
        for col in ["release_url", "filing_url", "completion_report"]:
            require(d[col].startswith(SEC) and filings[d[col].split("/")[-2]] == d["completion_8k"], "8-K date")
    notes = {(r["quarter"], r["id"]): r for r in read_csv("data/contributions.csv")}
    reports = read_csv("data/reports.csv")
    # A dated completion announcement need not state the closing date itself.
    for d in deals:
        if d["close_source"] == "8-K":
            d["date_public"] = d["completion_8k"]
            d["date_url"] = d["completion_report"]
        else:
            q = next(r for r in reports if r["quarter"] == d["close_source"])
            d["date_public"] = q["filed"]
            d["date_url"] = q["report_url"]
        require(d["date_public"] >= d["completion_release"], "Close evidence before release")
    previous = {}
    for q in reports:
        require(q["period_end"] < q["filed"], "Period vs filing date")
        q["notes"] = {}
        for d in deals:
            if d["close"] > q["period_end"]:
                continue
            k = d["id"]
            r = notes.pop((q["quarter"], k))
            rev = Decimal(r["from_close_revenue_m"])
            # An increment is only as precise as the less precise of its two inputs.
            delta = rev - previous.get(k, 0)
            q["notes"][k] = dict(revenue=str(rev), operating=r["from_close_operating_result_m"],
                                 increment=str(delta.quantize(Decimal("0.1"))) if k in previous else str(rev))
            previous[k] = rev
        q["share"] = str(round(100 * Decimal(q["quarter_acquisitions_m"]) / Decimal(q["quarter_revenue_m"])))
    require(not notes, "Unmatched contribution")
    return dict(forms=forms, deals=deals, reports=reports,
                totals=dict(sold=sum(r["sold"] for r in forms), sale_rows=len(case["sales"]),
                            lines=sum(len(r["items"]) for r in forms)))


def products():
    payload = research()
    text = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    template = (ROOT / "scripts/timeline.in.html").read_text(encoding="utf-8")
    require(template.count("/* EMBED */") == 1, "Template needs a single data slot")
    require(template.count("/* REPLAY */") == 1, "Template needs a single replay slot")
    template = template.replace("/* REPLAY */", (ROOT / "scripts/replay.js").read_text(encoding="utf-8"))
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=[k for k in payload["forms"][0] if k != "items"],
                            lineterminator="\n", extrasaction="ignore")
    writer.writeheader()
    writer.writerows(payload["forms"])
    return {"docs/timeline.html": template.replace("/* EMBED */", text),
            "data/reconciliation.csv": out.getvalue()}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--check", action="store_true", help="compare outputs without writing")
    args = p.parse_args()
    for name, content in products().items():
        target = ROOT / name
        if args.check:
            require(content.encode() == target.read_bytes(), "Stale output: " + name)
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content.encode())
        print(("Checked " if args.check else "Built ") + name)
