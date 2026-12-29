"""Run with python3 -B -m unittest discover -s scripts."""
import json
import re
import unittest
from copy import deepcopy
from datetime import date
from decimal import Decimal
from build import ROOT, SEC, products, read_csv, reconcile, research


class TimelineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = research()
        cls.forms = cls.data["forms"]
        cls.old = read_csv("QUBT transactions.csv")
        cls.raw = read_csv("data/table-i.csv")
        cls.snapshot = json.loads((ROOT / "data/case-003.json").read_bytes())["sales"]

    def test_one_to_one(self):
        self.assertEqual(len(self.forms), 12)
        self.assertEqual(len({r["accession"] for r in self.forms}), 12)
        self.assertEqual(self.data["totals"], {"sold": 2495615, "sale_rows": 20, "lines": 31})
        self.assertEqual(sorted(f["sale_rows"] for f in self.forms), [1]*8 + [2, 2, 3, 5])
        self.assertEqual(sorted(f["net"] for f in self.forms if f["net"] >= 0),
                         [0, 0, 0, 10690, 304712, 321738])

    def test_ambiguous_group_or_row_mismatch_fails(self):
        with self.assertRaises(ValueError):
            reconcile(self.old, self.snapshot + [dict(self.snapshot[0], accession="duplicate")], self.raw)
        with self.assertRaises(ValueError):
            reconcile(self.old + self.old[:1], self.snapshot, self.raw)
        for key, value in [("shares", "200001"), ("row", "2"), ("reporting_person", "Another person")]:
            raw = deepcopy(self.raw)
            raw[0][key] = value
            with self.assertRaises(ValueError):
                reconcile(self.old, self.snapshot, raw)

    def test_roberts(self):
        f = self.forms[-1]
        self.assertEqual([i["delta"] for i in f["items"]], [400000, -68902, -9360])
        self.assertEqual((f["sold"], f["net"]), (78262, 321738))
        self.assertEqual((f["sale_date"], f["filed"]), ("2026-03-10", "2026-03-11"))
        balance = 801300
        for row in f["items"]:
            balance += row["delta"]
            self.assertEqual(row["balance"], balance)
        self.assertEqual(balance, 1123038)
        strike = Decimal("6.85") * f["items"][0]["delta"]
        upper = Decimal("7.8550") * f["sold"]
        self.assertEqual(strike, Decimal("2740000"))
        self.assertEqual(upper, Decimal("614748.01"))
        self.assertLess(upper, strike)
        self.assertIn(f"${upper:,.2f}", products()["docs/timeline.html"])

    def test_corrections(self):
        lsi, nu, nh = self.data["deals"]
        self.assertEqual((lsi["old_announcement"], lsi["agreement_announced"]), ("2025-12-17", "2025-12-15"))
        self.assertEqual((lsi["old_close"], lsi["close"]), ("2026-02-01", "2026-02-02"))
        self.assertEqual((nu["old_close"], nu["close"]), ("2026-03-31", "2026-03-04"))
        self.assertEqual(nh["close"], "2026-06-22")
        sale = date.fromisoformat(self.forms[-1]["sale_date"])
        self.assertEqual([(sale - date.fromisoformat(nu[key])).days
                          for key in ["old_close", "close", "completion_release"]], [-21, 6, 5])

    def test_public_dates_use_document_dates(self):
        lsi, nu, nh = self.data["deals"]
        self.assertEqual([d["date_public"] for d in (lsi, nu, nh)],
                         ["2026-02-03", "2026-05-11", "2026-06-23"])
        self.assertEqual(nu["date_url"], self.data["reports"][0]["report_url"])
        self.assertEqual(nu["completion_release"], "2026-03-05")
        self.assertEqual(lsi["completion_release"], "2026-02-02")
        for d in (lsi, nh):
            self.assertEqual(d["date_url"], d["completion_report"])
        self.assertTrue(lsi["agreement_release"].startswith(SEC))

    def test_periods_and_units(self):
        reports = self.data["reports"]
        self.assertEqual([q["filed"] for q in reports], ["2026-05-11", "2026-08-10", "2026-11-09"])
        self.assertEqual([q["share"] for q in reports], ["95", "91", "93"])
        self.assertNotIn("NHanced", reports[0]["notes"])
        self.assertEqual(reports[0]["notes"]["NuCrypt"]["revenue"], "0.018")
        self.assertEqual([n["increment"] for n in reports[-1]["notes"].values()], ["4.7", "0.3", "3.8"])
        for q in reports:
            notes = q["notes"].values()
            self.assertTrue(all(Decimal(n["operating"]) < 0 for n in notes))
            self.assertAlmostEqual(sum(Decimal(n["revenue"]) for n in notes),
                                   Decimal(q["ytd_acquisitions_m"]), delta=Decimal("0.05"))
            self.assertAlmostEqual(sum(Decimal(n["increment"]) for n in notes),
                                   Decimal(q["quarter_acquisitions_m"]), delta=Decimal("0.05"))
            self.assertTrue(q["report_url"].startswith(SEC))

    def test_rebuild_and_offline(self):
        outputs = products()
        for name, content in outputs.items():
            self.assertEqual((ROOT / name).read_bytes(), content.encode())
        html = outputs["docs/timeline.html"]
        payload = re.search(r'id="payload">(.*?)</script>', html)[1]
        self.assertEqual(json.loads(payload), self.data)
        self.assertNotRegex(html, r'<(?:link|iframe|img)\b|<script[^>]+\bsrc=|@import|\bfetch\(|url\(http')
        self.assertIn('lang="en"', html)
        self.assertIn('zh-Hans', html)
